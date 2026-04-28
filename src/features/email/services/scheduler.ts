'use server'

import { createClient } from '@/lib/supabase/server'
import type { EmailNode } from '../types'

/**
 * Calcula la fecha programada de un nodo `send` a partir del nodo `wait` que
 * lo precede y el `event_date` del lanzamiento. Devuelve un ISO string.
 */
export async function computeScheduledAtForNode(
  flowId: string,
  position: number
): Promise<string | null> {
  const supabase = await createClient()

  // 1. Buscar el wait inmediatamente anterior con menor o igual position
  const { data: nodes } = await supabase
    .from('email_nodes')
    .select('id, position, type, day_offset, hour, minute, flow_id')
    .eq('flow_id', flowId)
    .lte('position', position)
    .order('position', { ascending: false })
  if (!nodes || nodes.length === 0) return null

  // El propio nodo si es wait, si no el wait anterior
  const wait = nodes.find((n) => n.type === 'wait')
  if (!wait || wait.day_offset == null) return null

  // 2. Buscar event_date del launch del flow
  const { data: flow } = await supabase
    .from('email_flows')
    .select('launch_id')
    .eq('id', flowId)
    .maybeSingle()
  if (!flow) return null

  const { data: launch } = await supabase
    .from('launches')
    .select('event_date')
    .eq('id', flow.launch_id)
    .maybeSingle()
  if (!launch?.event_date) return null

  const event = new Date(launch.event_date as string)
  // Aplicar offset
  event.setUTCDate(event.getUTCDate() + (wait.day_offset ?? 0))
  event.setUTCHours(wait.hour ?? 10, wait.minute ?? 0, 0, 0)
  return event.toISOString()
}

/**
 * Recompila scheduled_at absoluto de TODOS los nodos (waits y sends) de un
 * flow desde launch.event_date + offset. Útil tras:
 *   · cambiar event_date del lanzamiento
 *   · editar el offset/hora de un wait
 *   · regenerar con IA
 *
 * Cada par wait+send comparte la misma scheduled_at: la fecha del wait que
 * los precede.
 */
export async function recompileFlowSchedule(flowId: string): Promise<void> {
  const supabase = await createClient()
  const { data: flow } = await supabase
    .from('email_flows')
    .select('launch_id')
    .eq('id', flowId)
    .maybeSingle()
  if (!flow) return
  const { data: launch } = await supabase
    .from('launches')
    .select('event_date')
    .eq('id', flow.launch_id)
    .maybeSingle()
  if (!launch?.event_date) return
  const eventBase = new Date(launch.event_date as string).getTime()

  const { data: nodes } = await supabase
    .from('email_nodes')
    .select('id, position, type, day_offset, hour, minute')
    .eq('flow_id', flowId)
    .order('position', { ascending: true })
  if (!nodes) return

  let lastWaitISO: string | null = null
  for (const n of nodes as Array<{
    id: string
    position: number
    type: string
    day_offset: number | null
    hour: number | null
    minute: number | null
  }>) {
    if (n.type === 'wait') {
      if (n.day_offset != null) {
        const d = new Date(eventBase)
        d.setUTCDate(d.getUTCDate() + n.day_offset)
        d.setUTCHours(n.hour ?? 10, n.minute ?? 0, 0, 0)
        lastWaitISO = d.toISOString()
        await supabase
          .from('email_nodes')
          .update({ scheduled_at: lastWaitISO })
          .eq('id', n.id)
      }
      continue
    }
    if (n.type === 'send' && lastWaitISO) {
      await supabase
        .from('email_nodes')
        .update({ scheduled_at: lastWaitISO })
        .eq('id', n.id)
    }
  }
}

/**
 * Devuelve los nodos send con `status = pending` y `scheduled_at <= now`.
 * Lo consume el cron job en /api/cron/email-sender.
 */
export async function fetchDueNodes(): Promise<EmailNode[]> {
  const supabase = await createClient()
  const nowIso = new Date().toISOString()
  const { data, error } = await supabase
    .from('email_nodes')
    .select('*')
    .eq('type', 'send')
    .eq('status', 'pending')
    .lte('scheduled_at', nowIso)
    .limit(100)
  if (error) throw error
  return (data ?? []) as EmailNode[]
}
