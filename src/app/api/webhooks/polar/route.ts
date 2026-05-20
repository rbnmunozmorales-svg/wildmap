/**
 * Webhook receiver de Polar.sh
 *
 * Polar firma cada evento con un secret HMAC (Standard Webhooks). Aquí
 * validamos la firma, despachamos por tipo de evento y actualizamos
 * la cache local en `profiles`.
 *
 * Eventos que escuchamos:
 *   - subscription.created   → trial activo, set polar_subscription_id
 *   - subscription.active    → trial → paid, set plan + status active
 *   - subscription.updated   → cambios genéricos (renovaciones, etc.)
 *   - subscription.canceled  → marcada para cancelar al fin de periodo
 *   - subscription.revoked   → cancelada YA (sin acceso)
 *   - subscription.uncanceled → usuario se arrepintió antes del fin
 *   - subscription.past_due  → fallo de cobro
 *   - customer.created       → mapear external_id → polar_customer_id
 *
 * Importante: Polar reintenta hasta 3 veces si devolvemos != 2xx, así
 * que siempre respondemos 200 una vez procesado el evento.
 *
 * Refs:
 *   https://docs.polar.sh/integrate/webhooks
 *   https://docs.polar.sh/api-reference/webhooks/subscription.active
 */

import { NextResponse, type NextRequest } from 'next/server'
import { validateEvent, WebhookVerificationError } from '@polar-sh/sdk/webhooks'
import { createClient } from '@supabase/supabase-js'
import { PLAN_BY_PRODUCT_ID } from '@/features/billing/config'
import type { Plan, SubscriptionStatus } from '@/types/database'

// Cliente service-role: el webhook NO viene con sesión de usuario,
// así que necesitamos un cliente sin RLS para actualizar profiles.
function getServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    throw new Error(
      'Falta NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY para el webhook de Polar'
    )
  }
  return createClient(url, key, { auth: { persistSession: false } })
}

interface SubscriptionData {
  id: string
  status?: string
  customer_id?: string
  product_id?: string
  current_period_end?: string | null
  cancel_at_period_end?: boolean
  ended_at?: string | null
  trial_ends_at?: string | null
  metadata?: Record<string, unknown>
}

interface CustomerData {
  id: string
  external_id?: string | null
  email?: string
}

function pickPlanFromProductId(productId?: string): Plan | null {
  if (!productId) return null
  return PLAN_BY_PRODUCT_ID[productId] ?? null
}

function normalizeStatus(s?: string): SubscriptionStatus | null {
  if (!s) return null
  const allowed: SubscriptionStatus[] = [
    'trialing',
    'active',
    'past_due',
    'canceled',
    'unpaid',
    'incomplete',
  ]
  return (allowed as string[]).includes(s) ? (s as SubscriptionStatus) : null
}

export async function POST(req: NextRequest) {
  const secret = process.env.POLAR_WEBHOOK_SECRET
  if (!secret) {
    console.error('[polar webhook] POLAR_WEBHOOK_SECRET no configurada')
    return NextResponse.json({ error: 'misconfigured' }, { status: 500 })
  }

  // validateEvent espera el body crudo (string) — NO uses req.json()
  const rawBody = await req.text()
  const headers: Record<string, string> = {}
  req.headers.forEach((v, k) => {
    headers[k] = v
  })

  let event
  try {
    event = validateEvent(rawBody, headers, secret)
  } catch (e) {
    if (e instanceof WebhookVerificationError) {
      console.warn('[polar webhook] firma inválida')
      return NextResponse.json({ error: 'invalid_signature' }, { status: 403 })
    }
    console.error('[polar webhook] error validando', e)
    return NextResponse.json({ error: 'invalid' }, { status: 400 })
  }

  try {
    const supabase = getServiceClient()
    const type = event.type
    // El payload llega tipado fuerte por el SDK, pero los nombres de
    // campo difieren entre eventos. Lo tratamos como unknown y casteamos.
    const data = (event as unknown as { data: unknown }).data as
      | SubscriptionData
      | CustomerData

    if (type.startsWith('subscription.')) {
      const sub = data as SubscriptionData
      const userId =
        (sub.metadata?.user_id as string | undefined) ?? null
      const plan = pickPlanFromProductId(sub.product_id)
      const status = normalizeStatus(sub.status)

      // ¿Por qué columnas matcheamos? Preferimos user_id (metadata) →
      // luego subscription_id → luego customer_id. Si nada matchea,
      // logueamos y devolvemos 200 para que Polar no reintente.
      let match: { column: string; value: string } | null = null
      if (userId) match = { column: 'id', value: userId }
      else if (sub.id)
        match = { column: 'polar_subscription_id', value: sub.id }
      else if (sub.customer_id)
        match = { column: 'polar_customer_id', value: sub.customer_id }

      if (!match) {
        console.warn('[polar webhook] subscription event sin match', sub.id)
        return NextResponse.json({ received: true })
      }

      const update: Record<string, unknown> = {
        polar_subscription_id: sub.id,
        polar_customer_id: sub.customer_id ?? null,
        subscription_status: status,
        current_period_end: sub.current_period_end ?? null,
        cancel_at_period_end: sub.cancel_at_period_end ?? false,
        trial_ends_at: sub.trial_ends_at ?? null,
      }

      if (plan && (type === 'subscription.active' || type === 'subscription.created')) {
        update.plan = plan
      }

      if (type === 'subscription.canceled') {
        update.cancelled_at = new Date().toISOString()
      }

      if (type === 'subscription.uncanceled') {
        update.cancelled_at = null
        update.cancel_reason = null
        update.cancel_feedback = null
      }

      if (type === 'subscription.revoked') {
        update.subscription_status = 'canceled'
        update.cancelled_at = sub.ended_at ?? new Date().toISOString()
        // Volvemos al plan starter al revocar (perdió acceso al pago)
        update.plan = 'starter'
      }

      const { error } = await supabase
        .from('profiles')
        .update(update)
        .eq(match.column, match.value)

      if (error) {
        console.error('[polar webhook] update profile error', error, {
          type,
          match,
        })
      }

      return NextResponse.json({ received: true })
    }

    if (type === 'customer.created' || type === 'customer.updated') {
      const cust = data as CustomerData
      if (cust.external_id) {
        await supabase
          .from('profiles')
          .update({ polar_customer_id: cust.id })
          .eq('id', cust.external_id)
      }
      return NextResponse.json({ received: true })
    }

    // Eventos no manejados — los reconocemos pero no hacemos nada
    return NextResponse.json({ received: true, ignored: type })
  } catch (e) {
    console.error('[polar webhook] handler error', e)
    // Devolvemos 200 igualmente para no entrar en bucle de retries —
    // el log ya queda registrado y podemos investigar.
    return NextResponse.json({ received: true, error: 'handler_error' })
  }
}
