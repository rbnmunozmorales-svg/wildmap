// Webhook que Supabase llama en lugar de enviar emails de auth nativos.
// Doc: https://supabase.com/docs/guides/auth/auth-hooks/send-email-hook
//
// Configuración (en Supabase Dashboard → Authentication → Hooks):
//   - URL: https://wildslaunch.com/api/auth/send-email
//   - HTTPS Hook secret: usado en SUPABASE_AUTH_HOOK_SECRET
//
// Formato Standard Webhooks:
//   Headers:
//     webhook-id        ID único del evento
//     webhook-timestamp Unix seconds
//     webhook-signature "v1,base64sig v1a,base64sig"
//   Body (JSON):
//     {
//       user: { id, email, ... },
//       email_data: {
//         token, token_hash, redirect_to, email_action_type,
//         site_url, token_new, token_hash_new
//       }
//     }
//
// Validación HMAC: SHA-256(secret_bytes, "${id}.${timestamp}.${body}")

import { NextResponse, type NextRequest } from 'next/server'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { sendConfirmationEmail } from '@/features/email/services/sendConfirmationEmail'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

interface SupabaseEmailHookPayload {
  user: {
    id: string
    email?: string
    new_email?: string
  }
  email_data: {
    token: string
    token_hash: string
    redirect_to: string
    email_action_type:
      | 'signup'
      | 'recovery'
      | 'invite'
      | 'magiclink'
      | 'email_change_current'
      | 'email_change_new'
      | 'reauthentication'
    site_url: string
    token_new?: string
    token_hash_new?: string
  }
}

function readKey(name: string): string | null {
  const env = process.env[name]?.trim()
  if (env) return env
  try {
    const file = path.join(process.cwd(), '.env.local')
    const content = fs.readFileSync(file, 'utf8')
    const m = content.match(new RegExp('^' + name + '\\s*=\\s*(.+)$', 'm'))
    if (m) return m[1].trim().replace(/^["']|["']$/g, '')
  } catch {}
  return null
}

/**
 * Verifica la firma estándar de webhooks de Supabase.
 *
 * El secret guardado en Supabase tiene formato `v1,whsec_xxxx` o
 * `whsec_xxxx`. La parte tras `whsec_` es base64 de los bytes que
 * constituyen la clave HMAC.
 *
 * `webhook-signature` puede contener múltiples firmas separadas por
 * espacio (e.g. "v1,sigA v1a,sigB"). Aceptamos si AL MENOS una matchea.
 */
function verifyStandardWebhook(
  secret: string,
  webhookId: string,
  webhookTimestamp: string,
  rawBody: string,
  webhookSignature: string
): boolean {
  if (!secret || !webhookId || !webhookTimestamp || !webhookSignature) return false

  // Anti-replay: rechaza si el timestamp tiene > 5 min de antigüedad
  const tsNum = parseInt(webhookTimestamp, 10)
  if (!Number.isFinite(tsNum)) return false
  const nowSec = Math.floor(Date.now() / 1000)
  const drift = Math.abs(nowSec - tsNum)
  if (drift > 300) {
    console.warn(`[auth/send-email] timestamp drift ${drift}s — rechazado`)
    return false
  }

  // El secret puede venir como "whsec_BASE64" o solo BASE64
  const secretClean = secret.startsWith('whsec_') ? secret.slice('whsec_'.length) : secret
  let secretBytes: Buffer
  try {
    secretBytes = Buffer.from(secretClean, 'base64')
  } catch {
    return false
  }

  const signedPayload = `${webhookId}.${webhookTimestamp}.${rawBody}`
  const expected = crypto
    .createHmac('sha256', secretBytes)
    .update(signedPayload)
    .digest('base64')

  // El header puede traer varias firmas; comparamos contra TODAS
  const provided = webhookSignature.split(' ')
  for (const sig of provided) {
    const [, value] = sig.split(',')
    if (!value) continue
    try {
      const ok = crypto.timingSafeEqual(
        Buffer.from(value, 'base64'),
        Buffer.from(expected, 'base64')
      )
      if (ok) return true
    } catch {
      continue
    }
  }
  return false
}

export async function POST(req: NextRequest) {
  // Leemos el body como texto antes de parsearlo (necesario para HMAC)
  const rawBody = await req.text()

  const webhookId = req.headers.get('webhook-id') ?? ''
  const webhookTimestamp = req.headers.get('webhook-timestamp') ?? ''
  const webhookSignature = req.headers.get('webhook-signature') ?? ''

  const secret = readKey('SUPABASE_AUTH_HOOK_SECRET')
  if (!secret) {
    console.error('[auth/send-email] SUPABASE_AUTH_HOOK_SECRET no configurado')
    return NextResponse.json(
      { error: 'webhook secret missing' },
      { status: 500 }
    )
  }

  if (!verifyStandardWebhook(secret, webhookId, webhookTimestamp, rawBody, webhookSignature)) {
    console.warn('[auth/send-email] firma inválida — request rechazada')
    return NextResponse.json({ error: 'invalid signature' }, { status: 401 })
  }

  // Parsear el JSON ya validado
  let payload: SupabaseEmailHookPayload
  try {
    payload = JSON.parse(rawBody) as SupabaseEmailHookPayload
  } catch {
    return NextResponse.json({ error: 'invalid JSON' }, { status: 400 })
  }

  const { user, email_data } = payload
  const recipient = user?.email ?? user?.new_email
  if (!recipient || !email_data?.token_hash) {
    return NextResponse.json({ error: 'missing user/email_data' }, { status: 400 })
  }

  // Construir el link de confirmación que apunta al endpoint /verify de
  // Supabase. Esto sigue siendo el flujo OFICIAL — Supabase valida el
  // token y redirige a `redirect_to`. El user no tiene que cambiar
  // nada de la lógica de auth.
  const verifyUrl = new URL(`${email_data.site_url}/auth/v1/verify`)
  verifyUrl.searchParams.set('token', email_data.token_hash)
  verifyUrl.searchParams.set('type', email_data.email_action_type)
  verifyUrl.searchParams.set('redirect_to', email_data.redirect_to)
  const confirmationUrl = verifyUrl.toString()

  // Solo manejamos `signup` por ahora — para `recovery`, `magiclink`,
  // `email_change_*` y `reauthentication` añadiremos plantillas
  // específicas más adelante. Mientras tanto devolvemos 200 sin enviar
  // (Supabase NO reenvía con su template propio si el hook devuelve 200,
  // así que estos flujos no enviarían email — pero no se usan en MVP).
  if (email_data.email_action_type !== 'signup') {
    console.log(
      `[auth/send-email] ${email_data.email_action_type} ignorado (sin plantilla aún)`
    )
    return NextResponse.json({ ok: true, ignored: email_data.email_action_type })
  }

  const result = await sendConfirmationEmail({
    recipientEmail: recipient,
    confirmationUrl,
  })

  if (!result.ok) {
    console.error(
      `[auth/send-email] Resend falló para ${recipient}: ${result.error}`
    )
    return NextResponse.json(
      { error: result.error ?? 'send failed' },
      { status: 500 }
    )
  }

  console.log(`[auth/send-email] ✓ enviado a ${recipient} (resend id: ${result.id})`)
  return NextResponse.json({ ok: true, id: result.id })
}
