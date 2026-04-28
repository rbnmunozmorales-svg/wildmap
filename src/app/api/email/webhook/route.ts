import { NextResponse } from 'next/server'
import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { getSupabaseAnonKey, getSupabaseUrl } from '@/lib/supabase/env'

type CookieToSet = { name: string; value: string; options?: CookieOptions }

/**
 * Webhook de Resend para recibir eventos:
 *   - email.delivered → delivered_at
 *   - email.opened    → opened_at
 *   - email.clicked   → clicked_at
 *   - email.bounced   → bounced_at
 *   - email.complained → complained_at
 *
 * Configurar en Resend Dashboard → Webhooks apuntando a:
 *   https://<dominio>/api/email/webhook
 *
 * Resend pasa el messageId en `data.email_id`. Lo asociamos a la fila de
 * email_metrics que creó emailSender al enviar.
 */
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as ResendWebhookEvent

    // Cliente con anon key. Las metrics tienen RLS por owner; necesitamos
    // service-role. Usamos el RPC SECURITY DEFINER (más seguro) o anon
    // con grant especial. Por simplicidad y para no exponer service role,
    // creamos un RPC dedicado.
    const supabase = createServerClient(getSupabaseUrl(), getSupabaseAnonKey(), {
      cookies: {
        getAll() {
          return []
        },
        setAll(_c: CookieToSet[]) {},
      },
    })

    const messageId = body.data?.email_id ?? body.data?.id
    if (!messageId) {
      return NextResponse.json({ ok: false, error: 'no message id' }, { status: 400 })
    }

    const eventType = body.type
    const fieldByEvent: Record<string, string | undefined> = {
      'email.delivered': 'delivered_at',
      'email.opened': 'opened_at',
      'email.clicked': 'clicked_at',
      'email.bounced': 'bounced_at',
      'email.complained': 'complained_at',
    }
    const field = fieldByEvent[eventType]
    if (!field) {
      return NextResponse.json({ ok: true, ignored: eventType })
    }

    const { error } = await supabase.rpc('record_email_event', {
      p_message_id: messageId,
      p_field: field,
      p_at: body.created_at ?? new Date().toISOString(),
    })
    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
    return NextResponse.json({ ok: true })
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : String(e) },
      { status: 500 }
    )
  }
}

interface ResendWebhookEvent {
  type: string
  created_at?: string
  data?: {
    email_id?: string
    id?: string
    [k: string]: unknown
  }
}
