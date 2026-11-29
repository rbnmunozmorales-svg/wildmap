// Wrapper de alto nivel: combina la plantilla del email con el cliente
// Resend. Lo invoca el webhook /api/auth/send-email cuando Supabase nos
// avisa de un nuevo signup.

import fs from 'node:fs'
import path from 'node:path'
import { buildConfirmAccountEmail } from '../templates/confirmAccount'
import { sendResendEmail, type ResendSendResult } from './resendClient'

/** From oficial de Emprendimiento Salvaje. Requiere dominio verificado en Resend. */
const FROM = 'Emprendimiento Salvaje <rubenm@emprendimientosalvaje.com>'

function readKey(name: string): string | null {
  const env = process.env[name]?.trim()
  if (env) return env
  // Fallback a .env.local local (solo en dev — en producción siempre llega
  // por env del runtime).
  try {
    const file = path.join(process.cwd(), '.env.local')
    const content = fs.readFileSync(file, 'utf8')
    const m = content.match(new RegExp('^' + name + '\\s*=\\s*(.+)$', 'm'))
    if (m) return m[1].trim().replace(/^["']|["']$/g, '')
  } catch {}
  return null
}

export interface SendConfirmationEmailInput {
  recipientEmail: string
  /** URL absoluta de confirmación con token de Supabase. */
  confirmationUrl: string
}

export async function sendConfirmationEmail(
  input: SendConfirmationEmailInput
): Promise<ResendSendResult> {
  const apiKey = readKey('RESEND_API_KEY')
  if (!apiKey) {
    return {
      ok: false,
      error:
        'RESEND_API_KEY no configurada — no se puede enviar el email de confirmación',
    }
  }

  const { subject, html, text } = buildConfirmAccountEmail({
    confirmationUrl: input.confirmationUrl,
  })

  return sendResendEmail(apiKey, {
    from: FROM,
    to: input.recipientEmail,
    subject,
    html,
    text,
    tags: [{ name: 'category', value: 'auth_confirmation' }],
  })
}
