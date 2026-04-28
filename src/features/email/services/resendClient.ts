// Cliente de Resend usando fetch directo (sin SDK) — consistente con el
// patrón del resto del stack (OpenRouter, Supabase Management, etc.).

const RESEND_API = 'https://api.resend.com/emails'

export interface ResendSendInput {
  /** Formato: "Nombre <email@dominio>" o solo "email@dominio". */
  from: string
  /** Email del destinatario. */
  to: string | string[]
  subject: string
  html: string
  /** Fallback de texto plano. Recomendado para mejor entregabilidad. */
  text?: string
  /** Reply-To si quieres que las respuestas vayan a otro buzón. */
  replyTo?: string | string[]
  /** Tag para tracking en el dashboard de Resend (opcional). */
  tags?: Array<{ name: string; value: string }>
}

export interface ResendSendResult {
  ok: boolean
  /** ID de Resend (lo necesitas para tracking de bounces/opens). */
  id?: string
  error?: string
  /** Status HTTP devuelto por Resend (útil para diagnóstico). */
  status?: number
}

/**
 * Envía un email vía Resend API.
 *
 * `apiKey` se pasa explícito en lugar de leerlo de env aquí para que el
 * caller (server action) decida la fuente. Esto facilita los tests y
 * mantiene el módulo agnóstico al runtime.
 *
 * Nunca tira excepciones. En error devuelve `{ ok: false, error, status }`.
 */
export async function sendResendEmail(
  apiKey: string,
  input: ResendSendInput
): Promise<ResendSendResult> {
  if (!apiKey) {
    return { ok: false, error: 'RESEND_API_KEY no configurada' }
  }

  try {
    const body: Record<string, unknown> = {
      from: input.from,
      to: Array.isArray(input.to) ? input.to : [input.to],
      subject: input.subject,
      html: input.html,
    }
    if (input.text) body.text = input.text
    if (input.replyTo) body.reply_to = input.replyTo
    if (input.tags && input.tags.length > 0) body.tags = input.tags

    const resp = await fetch(RESEND_API, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })

    if (!resp.ok) {
      const txt = await resp.text().catch(() => '')
      let message = `Resend HTTP ${resp.status}`
      try {
        const j = JSON.parse(txt) as { message?: string; name?: string }
        if (j.message) message = j.message
        if (j.name) message = `${j.name}: ${message}`
      } catch {
        if (txt) message = `${message}: ${txt.slice(0, 200)}`
      }
      console.error(`[resend] ${message}`)
      return { ok: false, error: message, status: resp.status }
    }

    const data = (await resp.json()) as { id?: string }
    return { ok: true, id: data.id, status: resp.status }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    console.error('[resend] excepción', msg)
    return { ok: false, error: msg }
  }
}
