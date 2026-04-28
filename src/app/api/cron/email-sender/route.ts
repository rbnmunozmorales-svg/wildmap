import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { fetchDueNodes } from '@/features/email/services/scheduler'
import { sendNodeToLead } from '@/features/email/services/emailSender'

/**
 * Cron job — corre cada 5 minutos vía Vercel Cron (configurar en
 * vercel.json):
 *   {
 *     "crons": [
 *       { "path": "/api/cron/email-sender", "schedule": "*\/5 * * * *" }
 *     ]
 *   }
 *
 * Modelo de envío por **fecha absoluta**:
 *   · Cada nodo `send` tiene `scheduled_at = launch.event_date + day_offset
 *     @ hour:minute UTC`. Es la misma fecha para todos los leads.
 *   · El cron busca nodos con `scheduled_at <= now` y `status = pending` y
 *     los envía a TODOS los leads del lanzamiento que cumplan:
 *       (a) NO tengan ya una fila en email_metrics para ese node.
 *       (b) `lead.created_at <= node.scheduled_at` (se registraron antes
 *           de la fecha de envío programada).
 *   · Para los leads cuyo `created_at > scheduled_at` (entraron tarde),
 *     se inserta una fila en email_metrics con `skipped = true` para
 *     tener registro de que se omitió y no volver a evaluar ese par.
 *
 * Endpoint protegido con header `x-cron-secret` (CRON_SECRET en env).
 */
export async function GET(req: Request) {
  const expected = process.env.CRON_SECRET
  if (expected) {
    const got = req.headers.get('x-cron-secret') ?? ''
    if (got !== expected) {
      return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 })
    }
  }

  try {
    const dueNodes = await fetchDueNodes()
    if (dueNodes.length === 0) {
      return NextResponse.json({ ok: true, processed: 0 })
    }

    const supabase = await createClient()
    const stats = { sent: 0, skipped: 0, alreadyDone: 0, errors: 0, paused: 0 }

    for (const node of dueNodes) {
      // 1. Verificar que el flow está active
      const { data: flow } = await supabase
        .from('email_flows')
        .select('launch_id, status')
        .eq('id', node.flow_id)
        .maybeSingle()
      if (!flow || flow.status !== 'active') {
        stats.paused++
        continue
      }

      // 2. Necesitamos scheduled_at del nodo para comparar con lead.created_at.
      //    Si por algún motivo viene null, salta (no se puede decidir).
      if (!node.scheduled_at) {
        continue
      }
      const scheduledMs = new Date(node.scheduled_at).getTime()

      // 3. Cargar leads del launch
      const { data: leads } = await supabase
        .from('leads')
        .select('id, email, created_at')
        .eq('launch_id', flow.launch_id)
      if (!leads || leads.length === 0) {
        // Sin leads: marca el nodo como sent para no volver a procesarlo
        await supabase.from('email_nodes').update({ status: 'sent' }).eq('id', node.id)
        continue
      }

      // 4. Filtrar leads que ya tienen métric para este node (sent, opened
      //    o skipped). No volvemos a tocarlos.
      const leadIds = leads.map((l) => l.id)
      const { data: existing } = await supabase
        .from('email_metrics')
        .select('lead_id')
        .eq('node_id', node.id)
        .in('lead_id', leadIds)
      const alreadyHandled = new Set((existing ?? []).map((r) => r.lead_id))

      // 5. Particionar pendientes en "to send" vs "to skip" según created_at
      const toSend: typeof leads = []
      const toSkip: typeof leads = []
      for (const lead of leads) {
        if (alreadyHandled.has(lead.id)) {
          stats.alreadyDone++
          continue
        }
        const leadMs = new Date(lead.created_at as string).getTime()
        if (leadMs <= scheduledMs) {
          toSend.push(lead)
        } else {
          toSkip.push(lead)
        }
      }

      // 6. Marcar skipped en bulk (no envía email)
      if (toSkip.length > 0) {
        const skipRows = toSkip.map((l) => ({
          node_id: node.id,
          lead_id: l.id,
          skipped: true,
          sent_at: null,
        }))
        const { error: skipErr } = await supabase
          .from('email_metrics')
          .upsert(skipRows, { onConflict: 'node_id,lead_id' })
        if (skipErr) {
          console.error('[cron] skip upsert error', skipErr)
        } else {
          stats.skipped += toSkip.length
        }
      }

      // 7. Enviar a los que sí cualifican
      for (const lead of toSend) {
        const r = await sendNodeToLead(node.id, lead.id)
        if (r.success) stats.sent++
        else stats.errors++
      }

      // 8. Marcar el nodo como 'sent' (ya no se vuelve a procesar). Cualquier
      //    lead que entre DESPUÉS de este punto será saltado por la lógica
      //    de la propia inscripción (ver captureLead → no aplica aún) o por
      //    la próxima ejecución del cron si volviese a estar pending.
      await supabase
        .from('email_nodes')
        .update({ status: 'sent' })
        .eq('id', node.id)
    }

    return NextResponse.json({ ok: true, dueNodes: dueNodes.length, ...stats })
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : String(e) },
      { status: 500 }
    )
  }
}
