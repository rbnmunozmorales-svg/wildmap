'use server'

import { createClient } from '@/lib/supabase/server'
import { getEmailSenderConfigByLaunch } from './senderConfig'

const RESEND_API = 'https://api.resend.com'

interface SendInput {
  to: string
  subject: string
  html: string
  fromName?: string
  fromEmail?: string
  replyTo?: string
  /** Resend API key explícito (del sender config del launch). Si no se pasa, usa RESEND_API_KEY de env. */
  apiKey?: string
  /** Si se repite con la misma clave en 24 h, Resend no lo manda dos veces. */
  idempotencyKey?: string
  /** Para tracking en webhooks: anota node_id y lead_id en X- headers. */
  metadata?: { nodeId?: string; leadId?: string }
}

interface SendResult {
  success: boolean
  messageId?: string
  error?: string
}

/**
 * Envío individual vía Resend REST API. No usa el SDK para no añadir
 * dependencia — la API es minimal y estable.
 */
export async function sendViaResend(input: SendInput): Promise<SendResult> {
  const apiKey = input.apiKey ?? process.env.RESEND_API_KEY
  if (!apiKey) {
    return { success: false, error: 'RESEND_API_KEY no configurada' }
  }
  const fromEmail =
    input.fromEmail ?? process.env.RESEND_FROM_EMAIL ?? 'rubenm@emprendimientosalvaje.com'
  const fromName = input.fromName ?? 'Emprendimiento Salvaje'

  try {
    const resp = await fetch(`${RESEND_API}/emails`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        ...(input.idempotencyKey ? { 'Idempotency-Key': input.idempotencyKey } : {}),
      },
      body: JSON.stringify({
        from: `${fromName} <${fromEmail}>`,
        to: input.to,
        subject: input.subject,
        html: input.html,
        ...(input.replyTo ? { reply_to: input.replyTo } : {}),
        tags: input.metadata
          ? [
              ...(input.metadata.nodeId ? [{ name: 'node_id', value: input.metadata.nodeId }] : []),
              ...(input.metadata.leadId ? [{ name: 'lead_id', value: input.metadata.leadId }] : []),
            ]
          : undefined,
      }),
    })
    const json = (await resp.json().catch(() => ({}))) as {
      id?: string
      message?: string
      name?: string
    }
    if (!resp.ok) {
      return { success: false, error: json.message ?? `Resend HTTP ${resp.status}` }
    }
    return { success: true, messageId: json.id }
  } catch (e) {
    return {
      success: false,
      error: e instanceof Error ? e.message : 'Error de red al llamar a Resend',
    }
  }
}

/**
 * Sustituye {{variables}} en el HTML / subject por los valores reales del
 * lead + lanzamiento. Variables soportadas declaradas en types.EMAIL_VARIABLES.
 */
export async function renderTemplate(
  template: string,
  vars: Record<string, string | number | null | undefined>
): Promise<string> {
  return template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key) => {
    const v = vars[key]
    if (v === null || v === undefined) return ''
    return String(v)
  })
}

/**
 * Envía un nodo send a un lead concreto: renderiza variables, llama a Resend
 * y registra una fila en email_metrics con sent_at + resend_message_id.
 */
export async function sendNodeToLead(nodeId: string, leadId: string): Promise<SendResult> {
  const supabase = await createClient()

  const [{ data: node }, { data: lead }] = await Promise.all([
    supabase.from('email_nodes').select('*').eq('id', nodeId).maybeSingle(),
    supabase.from('leads').select('*').eq('id', leadId).maybeSingle(),
  ])
  if (!node || node.type !== 'send') return { success: false, error: 'Nodo no encontrado' }
  if (!lead) return { success: false, error: 'Lead no encontrado' }

  // Datos del launch para resolver variables + obtener sender config
  const [{ data: launch }, senderConfig] = await Promise.all([
    supabase
      .from('launches')
      .select('event_name, event_date, price_final')
      .eq('id', lead.launch_id)
      .maybeSingle(),
    getEmailSenderConfigByLaunch(lead.launch_id as string),
  ])

  // Sender: config del launch > node fields > env vars
  const resolvedApiKey =
    senderConfig?.provider === 'resend' && senderConfig.resend_api_key
      ? senderConfig.resend_api_key
      : undefined // undefined → sendViaResend usa env var
  const resolvedFromName =
    senderConfig?.sender_name ?? node.from_name ?? undefined
  const resolvedFromEmail =
    senderConfig?.sender_email ?? node.from_email ?? undefined
  const resolvedReplyTo = senderConfig?.reply_to ?? undefined

  const vars: Record<string, string | number | null | undefined> = {
    nombre_lead: lead.full_name,
    nombre_evento: launch?.event_name ?? '',
    fecha_evento: launch?.event_date
      ? new Date(launch.event_date).toLocaleDateString('es-ES', {
          day: '2-digit',
          month: 'long',
          year: 'numeric',
        })
      : '',
    hora_evento: launch?.event_date
      ? new Date(launch.event_date).toLocaleTimeString('es-ES', {
          hour: '2-digit',
          minute: '2-digit',
        })
      : '',
    precio: launch?.price_final ?? '',
    plazas_disponibles: '',
    enlace_inscripcion: '',
    enlace_checkout: '',
    enlace_grabacion: '',
    nombre_regalo: '',
  }

  const subject = await renderTemplate(node.subject ?? '', vars)
  const html = await renderTemplate(node.body_html ?? '', vars)

  const result = await sendViaResend({
    to: lead.email,
    subject,
    html,
    fromName: resolvedFromName,
    fromEmail: resolvedFromEmail,
    replyTo: resolvedReplyTo,
    apiKey: resolvedApiKey,
    metadata: { nodeId, leadId },
  })

  if (result.success) {
    await supabase.from('email_metrics').upsert(
      {
        node_id: nodeId,
        lead_id: leadId,
        resend_message_id: result.messageId ?? null,
        sent_at: new Date().toISOString(),
        skipped: false,
      },
      { onConflict: 'node_id,lead_id' }
    )
  }
  return result
}
