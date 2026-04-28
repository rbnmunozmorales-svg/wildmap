'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import type {
  EmailFlow,
  EmailNode,
  FlowMetrics,
  FlowStatus,
  FlowWithNodes,
} from '../types'
import { PHASE_LABELS, PHASE_ORDER } from '../types'
import { SEED_FLOWS } from './seedData'

// ─── Listado ────────────────────────────────────────────────────────────────

/**
 * Devuelve los 4 flujos del lanzamiento activo. Auto-bootstrap completo:
 *   1. Si los 4 flows no existen, los crea (RPC ensure_default_email_flows).
 *   2. Si NO hay ningún email node todavía, semilla los 23 emails default
 *      (seedEmailFlows). Igual que ActiveCampaign / Systeme.io: el usuario
 *      entra y ya tiene su flujo listo para editar, sin pulsar nada.
 *
 * Mantiene el orden estándar pre_event → event → cart_open → close.
 */
export async function listFlowsForActiveLaunch(): Promise<EmailFlow[]> {
  const launch = await getActiveLaunchServer()
  if (!launch) return []
  const supabase = await createClient()

  // 1. Asegurar que existen los 4 flows
  await supabase.rpc('ensure_default_email_flows_for_launch', {
    p_launch_id: launch.id,
  })

  // 2. Si total de nodos = 0 → seed de los 23 emails
  const { count: totalNodes } = await supabase
    .from('email_nodes')
    .select('id, email_flows!inner(launch_id)', { count: 'exact', head: true })
    .eq('email_flows.launch_id', launch.id)
  if ((totalNodes ?? 0) === 0) {
    await seedEmailFlows(launch.id)
  }

  const { data, error } = await supabase
    .from('email_flows')
    .select('*')
    .eq('launch_id', launch.id)
  if (error) throw error

  const order = new Map(PHASE_ORDER.map((p, i) => [p, i]))
  return (data ?? []).slice().sort(
    (a, b) => (order.get(a.phase) ?? 99) - (order.get(b.phase) ?? 99)
  ) as EmailFlow[]
}

// ─── Seed de los 23 emails predefinidos ─────────────────────────────────────

/**
 * Pre-pobla los 4 flujos con sus 23 emails (subjects + previews exactos
 * del spec aprobado). Calcula además inmediatamente la `scheduled_at`
 * absoluta de cada nodo wait+send a partir de `launch.event_date + offset`.
 *
 * Se llama:
 *   · automáticamente desde `listFlowsForActiveLaunch` cuando los flujos
 *     existen pero no tienen nodos.
 *   · desde `generarFlujoCompleto` al pulsar "✦ IA" si está vacío, antes
 *     de regenerar con IA.
 *
 * Idempotente: si ya hay nodos en cualquier flow, NO duplica.
 */
export async function seedEmailFlows(
  launchId: string
): Promise<{ success: boolean; insertedSendCount: number; error?: string }> {
  try {
    const supabase = await createClient()

    // 0. Cargar event_date para calcular scheduled_at absoluto
    const { data: launch } = await supabase
      .from('launches')
      .select('event_date')
      .eq('id', launchId)
      .maybeSingle()
    const eventDateMs = launch?.event_date
      ? new Date(launch.event_date as string).getTime()
      : null

    // 1. Asegurar flows
    await supabase.rpc('ensure_default_email_flows_for_launch', {
      p_launch_id: launchId,
    })

    // 2. Cargar mapping phase → flow_id
    const { data: flows } = await supabase
      .from('email_flows')
      .select('id, phase')
      .eq('launch_id', launchId)
    if (!flows || flows.length === 0) {
      return { success: false, insertedSendCount: 0, error: 'Sin flows tras RPC' }
    }
    const flowByPhase = new Map(
      flows.map((f) => [f.phase as string, f.id as string])
    )

    let insertedSendCount = 0
    for (const seed of SEED_FLOWS) {
      const flowId = flowByPhase.get(seed.phase)
      if (!flowId) continue

      // Si este flow ya tiene nodos, lo saltamos (idempotente)
      const { count: existing } = await supabase
        .from('email_nodes')
        .select('id', { count: 'exact', head: true })
        .eq('flow_id', flowId)
      if ((existing ?? 0) > 0) continue

      // Trigger en position 0
      await supabase.from('email_nodes').insert({
        flow_id: flowId,
        position: 0,
        type: 'trigger',
        trigger_kind: 'lead_registered',
        status: 'pending',
      })

      // wait + send pares, position 1, 2, 3, 4, …
      let pos = 1
      const fromName = process.env.RESEND_FROM_NAME ?? null
      const fromEmail = process.env.RESEND_FROM_EMAIL ?? null
      for (const pair of seed.pairs) {
        // Calcular scheduled_at absoluto: event_date + day_offset @ hour:minute UTC
        const scheduledAt = computeAbsoluteISO(
          eventDateMs,
          pair.wait.day_offset,
          pair.wait.hour,
          pair.wait.minute
        )

        await supabase.from('email_nodes').insert({
          flow_id: flowId,
          position: pos++,
          type: 'wait',
          day_offset: pair.wait.day_offset,
          hour: pair.wait.hour,
          minute: pair.wait.minute,
          scheduled_at: scheduledAt,
          status: 'pending',
        })
        await supabase.from('email_nodes').insert({
          flow_id: flowId,
          position: pos++,
          type: 'send',
          subject: pair.send.subject,
          preview_text: pair.send.preview_text,
          body_html: pair.send.body_html,
          from_name: fromName,
          from_email: fromEmail,
          scheduled_at: scheduledAt,
          status: 'pending',
        })
        insertedSendCount++
      }
    }

    revalidatePath('/email')
    return { success: true, insertedSendCount }
  } catch (e) {
    return {
      success: false,
      insertedSendCount: 0,
      error: e instanceof Error ? e.message : 'Error en seedEmailFlows',
    }
  }
}

/**
 * event_date base + offset → ISO string de la fecha+hora absoluta.
 * Devuelve null si no hay event_date — el cron ignora nodos sin fecha
 * programada.
 */
function computeAbsoluteISO(
  eventDateMs: number | null,
  dayOffset: number,
  hour: number,
  minute: number
): string | null {
  if (eventDateMs == null) return null
  const d = new Date(eventDateMs)
  d.setUTCDate(d.getUTCDate() + dayOffset)
  d.setUTCHours(hour, minute, 0, 0)
  return d.toISOString()
}

export async function getFlowById(flowId: string): Promise<FlowWithNodes | null> {
  const supabase = await createClient()
  const { data: flow, error: flowErr } = await supabase
    .from('email_flows')
    .select('*')
    .eq('id', flowId)
    .maybeSingle()
  if (flowErr) throw flowErr
  if (!flow) return null

  const { data: nodes, error: nodesErr } = await supabase
    .from('email_nodes')
    .select('*')
    .eq('flow_id', flowId)
    .order('position', { ascending: true })
  if (nodesErr) throw nodesErr

  return { flow: flow as EmailFlow, nodes: (nodes ?? []) as EmailNode[] }
}

// ─── Toggle status ──────────────────────────────────────────────────────────

export async function toggleFlowStatus(
  flowId: string,
  status: FlowStatus
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient()
    const { error } = await supabase
      .from('email_flows')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', flowId)
    if (error) throw error
    revalidatePath('/email')
    return { success: true }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Error' }
  }
}

// ─── Métricas agregadas por flow ───────────────────────────────────────────

export async function getMetricsForFlows(
  flowIds: string[]
): Promise<Map<string, FlowMetrics>> {
  const out = new Map<string, FlowMetrics>()
  if (flowIds.length === 0) return out

  const supabase = await createClient()
  // Para cada flow contamos sent / opened / clicked agregando metrics x nodos.
  // Es una sola query con joins.
  const { data, error } = await supabase
    .from('email_metrics')
    .select('node_id, sent_at, opened_at, clicked_at, email_nodes!inner(flow_id)')
    .in('email_nodes.flow_id', flowIds)
  if (error || !data) {
    // Si no hay datos aún (tabla vacía o error), devolvemos ceros
    for (const id of flowIds) {
      out.set(id, {
        flow_id: id,
        total_sent: 0,
        total_opened: 0,
        total_clicked: 0,
        open_rate: 0,
        click_rate: 0,
      })
    }
    return out
  }

  const counters = new Map<string, { sent: number; opened: number; clicked: number }>()
  for (const id of flowIds) counters.set(id, { sent: 0, opened: 0, clicked: 0 })

  for (const row of data as Array<{
    sent_at: string | null
    opened_at: string | null
    clicked_at: string | null
    email_nodes: { flow_id: string } | { flow_id: string }[]
  }>) {
    const nodeRel = row.email_nodes
    const flowId = Array.isArray(nodeRel) ? nodeRel[0]?.flow_id : nodeRel?.flow_id
    if (!flowId) continue
    const c = counters.get(flowId)
    if (!c) continue
    if (row.sent_at) c.sent++
    if (row.opened_at) c.opened++
    if (row.clicked_at) c.clicked++
  }

  for (const [id, c] of counters.entries()) {
    out.set(id, {
      flow_id: id,
      total_sent: c.sent,
      total_opened: c.opened,
      total_clicked: c.clicked,
      open_rate: c.sent > 0 ? Math.round((c.opened / c.sent) * 1000) / 10 : 0,
      click_rate: c.sent > 0 ? Math.round((c.clicked / c.sent) * 1000) / 10 : 0,
    })
  }
  return out
}

// ─── Conteo de nodos send por flow (para tarjeta) ───────────────────────────

export async function getNodeCountsByFlow(
  flowIds: string[]
): Promise<Map<string, number>> {
  const out = new Map<string, number>()
  if (flowIds.length === 0) return out
  const supabase = await createClient()
  const { data } = await supabase
    .from('email_nodes')
    .select('flow_id')
    .in('flow_id', flowIds)
    .eq('type', 'send')
  for (const id of flowIds) out.set(id, 0)
  for (const row of (data ?? []) as Array<{ flow_id: string }>) {
    out.set(row.flow_id, (out.get(row.flow_id) ?? 0) + 1)
  }
  return out
}

// ─── Mutaciones de nodos (para insertar / actualizar / mover / eliminar) ────

const updateNodeSchema = z.object({
  id: z.string().uuid(),
  subject: z.string().nullable().optional(),
  preview_text: z.string().nullable().optional(),
  body_html: z.string().nullable().optional(),
  from_name: z.string().nullable().optional(),
  from_email: z.string().nullable().optional(),
  day_offset: z.number().int().nullable().optional(),
  hour: z.number().int().min(0).max(23).nullable().optional(),
  minute: z.number().int().min(0).max(59).nullable().optional(),
  trigger_kind: z.enum(['lead_registered', 'tag_assigned']).nullable().optional(),
  trigger_tag: z.string().nullable().optional(),
})

export async function updateNode(
  input: z.infer<typeof updateNodeSchema>
): Promise<{ success: boolean; error?: string }> {
  try {
    const parsed = updateNodeSchema.parse(input)
    const supabase = await createClient()
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() }
    for (const [k, v] of Object.entries(parsed)) {
      if (k === 'id') continue
      patch[k] = v
    }
    const { error } = await supabase
      .from('email_nodes')
      .update(patch)
      .eq('id', parsed.id)
    if (error) throw error
    revalidatePath('/email')
    return { success: true }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Error' }
  }
}

const insertNodeSchema = z.object({
  flow_id: z.string().uuid(),
  type: z.enum(['wait', 'send']),
  /** Posición donde insertar (los nodos siguientes se desplazan +1). */
  at_position: z.number().int(),
  // Defaults para wait
  day_offset: z.number().int().optional(),
  hour: z.number().int().min(0).max(23).optional(),
  minute: z.number().int().min(0).max(59).optional(),
  // Defaults para send
  subject: z.string().optional(),
  preview_text: z.string().optional(),
  body_html: z.string().optional(),
})

export async function insertNodeAt(
  input: z.infer<typeof insertNodeSchema>
): Promise<{ success: boolean; node?: EmailNode; error?: string }> {
  try {
    const parsed = insertNodeSchema.parse(input)
    const supabase = await createClient()

    // 1) Cargar nodos actuales del flujo
    const { data: existing, error: e1 } = await supabase
      .from('email_nodes')
      .select('id, position')
      .eq('flow_id', parsed.flow_id)
      .order('position', { ascending: true })
    if (e1) throw e1

    // 2) Desplazar +1 los que tengan position >= at_position
    //    Hacemos en orden descendente para evitar conflicts con UNIQUE.
    const toShift = (existing ?? []).filter((n) => n.position >= parsed.at_position)
    for (const n of toShift.slice().reverse()) {
      const { error } = await supabase
        .from('email_nodes')
        .update({ position: n.position + 1 })
        .eq('id', n.id)
      if (error) throw error
    }

    // 3) Insertar el nuevo
    const insertRow: Record<string, unknown> = {
      flow_id: parsed.flow_id,
      position: parsed.at_position,
      type: parsed.type,
      status: 'pending',
    }
    if (parsed.type === 'wait') {
      insertRow.day_offset = parsed.day_offset ?? 0
      insertRow.hour = parsed.hour ?? 10
      insertRow.minute = parsed.minute ?? 0
    } else {
      insertRow.subject = parsed.subject ?? 'Nuevo email'
      insertRow.preview_text = parsed.preview_text ?? ''
      insertRow.body_html = parsed.body_html ?? '<p>Escribe aquí…</p>'
    }
    const { data: created, error } = await supabase
      .from('email_nodes')
      .insert(insertRow)
      .select()
      .single()
    if (error) throw error
    revalidatePath('/email')
    return { success: true, node: created as EmailNode }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Error' }
  }
}

export async function deleteNode(
  nodeId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient()

    // Cargar el nodo para conocer flow_id+position y luego compactar
    const { data: node, error: gErr } = await supabase
      .from('email_nodes')
      .select('id, flow_id, position')
      .eq('id', nodeId)
      .maybeSingle()
    if (gErr) throw gErr
    if (!node) return { success: true }

    const { error: dErr } = await supabase
      .from('email_nodes')
      .delete()
      .eq('id', nodeId)
    if (dErr) throw dErr

    // Compactar: position -= 1 para los > position eliminado
    const { data: rest } = await supabase
      .from('email_nodes')
      .select('id, position')
      .eq('flow_id', node.flow_id)
      .gt('position', node.position)
      .order('position', { ascending: true })
    for (const r of rest ?? []) {
      await supabase
        .from('email_nodes')
        .update({ position: r.position - 1 })
        .eq('id', r.id)
    }
    revalidatePath('/email')
    return { success: true }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Error' }
  }
}

// ─── Mover arriba/abajo (swap con vecino) ──────────────────────────────────

export async function moveNode(
  nodeId: string,
  delta: -1 | 1
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient()
    const { data: node, error: gErr } = await supabase
      .from('email_nodes')
      .select('id, flow_id, position, type')
      .eq('id', nodeId)
      .maybeSingle()
    if (gErr) throw gErr
    if (!node) return { success: false, error: 'Nodo no encontrado' }
    // Trigger no se mueve
    if (node.type === 'trigger') return { success: false, error: 'No se puede mover el trigger' }

    const targetPos = node.position + delta
    if (targetPos < 1) return { success: false, error: 'Ya está en el tope' }

    const { data: neighbor } = await supabase
      .from('email_nodes')
      .select('id, position, type')
      .eq('flow_id', node.flow_id)
      .eq('position', targetPos)
      .maybeSingle()
    if (!neighbor || neighbor.type === 'trigger') {
      return { success: false, error: 'No se puede mover ahí' }
    }

    // Swap: usar position temporal -1 para evitar choque con UNIQUE
    await supabase.from('email_nodes').update({ position: -1 }).eq('id', node.id)
    await supabase.from('email_nodes').update({ position: node.position }).eq('id', neighbor.id)
    await supabase.from('email_nodes').update({ position: targetPos }).eq('id', node.id)
    revalidatePath('/email')
    return { success: true }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Error' }
  }
}

// ─── Duplicar nodo ──────────────────────────────────────────────────────────

export async function duplicateNode(
  nodeId: string
): Promise<{ success: boolean; node?: EmailNode; error?: string }> {
  try {
    const supabase = await createClient()
    const { data: node, error: gErr } = await supabase
      .from('email_nodes')
      .select('*')
      .eq('id', nodeId)
      .maybeSingle()
    if (gErr) throw gErr
    if (!node) return { success: false, error: 'Nodo no encontrado' }

    return await insertNodeAt({
      flow_id: node.flow_id,
      type: node.type === 'send' ? 'send' : 'wait',
      at_position: node.position + 1,
      day_offset: node.day_offset ?? undefined,
      hour: node.hour ?? undefined,
      minute: node.minute ?? undefined,
      subject: node.subject ?? undefined,
      preview_text: node.preview_text ?? undefined,
      body_html: node.body_html ?? undefined,
    })
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Error' }
  }
}

// (PHASE_LABELS / PHASE_ORDER se importan directo desde '../types' — los
//  archivos 'use server' no pueden re-exportar constantes no-async.)
