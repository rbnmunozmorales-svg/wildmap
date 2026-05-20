'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getPolar } from './polarClient'
import {
  POLAR_PRODUCT_IDS,
  PLAN_LABELS,
  getSiteUrl,
} from '@/features/billing/config'
import type { CancelReason, Plan, Profile } from '@/types/database'

export interface CheckoutResult {
  success: boolean
  checkoutUrl?: string
  error?: string
}

export interface CancelResult {
  success: boolean
  error?: string
}

/**
 * Crea una sesión de checkout en Polar para el plan elegido.
 *
 * - Requiere usuario autenticado (lee `auth.uid()` vía Supabase)
 * - Si el usuario ya tiene `polar_customer_id`, lo reutiliza
 * - Si no, pasa `externalCustomerId = user.id` para que Polar cree el
 *   customer y luego lo recuperemos desde el webhook
 * - `successUrl` lleva al usuario a `/dashboard` con un flag
 * - El trial de 30 días lo configura el PRODUCTO en Polar, no aquí
 *
 * Devuelve la URL de checkout — el cliente hace `window.location.href = url`.
 */
export async function createCheckoutSession(
  plan: Plan
): Promise<CheckoutResult> {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return { success: false, error: 'No autenticado' }

    const productId = POLAR_PRODUCT_IDS[plan]
    if (!productId) {
      return {
        success: false,
        error: `No hay producto Polar configurado para el plan ${plan}`,
      }
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('email, polar_customer_id, full_name')
      .eq('id', user.id)
      .maybeSingle()

    const polar = getPolar()
    const siteUrl = getSiteUrl()

    const checkout = await polar.checkouts.create({
      products: [productId],
      successUrl: `${siteUrl}/dashboard?welcome=1&checkout_id={CHECKOUT_ID}`,
      externalCustomerId: user.id,
      customerEmail: profile?.email ?? user.email ?? undefined,
      customerName: profile?.full_name ?? undefined,
      allowDiscountCodes: true,
      metadata: {
        user_id: user.id,
        plan,
      },
    })

    return { success: true, checkoutUrl: checkout.url }
  } catch (e) {
    console.error('[polarService.createCheckoutSession]', e)
    return {
      success: false,
      error: e instanceof Error ? e.message : 'Error creando checkout',
    }
  }
}

/**
 * Cancela la suscripción al final del periodo actual. NO cancela de
 * inmediato — el usuario sigue teniendo acceso hasta `current_period_end`.
 *
 * Persiste el motivo y el feedback opcional en `profiles` antes de
 * llamar a Polar, así no perdemos esa información si la API falla.
 */
export async function cancelSubscription(
  reason: CancelReason,
  feedback?: string
): Promise<CancelResult> {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return { success: false, error: 'No autenticado' }

    const { data: profile } = await supabase
      .from('profiles')
      .select('polar_subscription_id')
      .eq('id', user.id)
      .maybeSingle()

    if (!profile?.polar_subscription_id) {
      return {
        success: false,
        error: 'No tienes una suscripción activa que cancelar',
      }
    }

    // Guardamos el motivo ANTES de llamar a Polar para no perderlo si
    // hay error de red. Lo guardamos también en `cancel_feedback` que
    // es opcional (textarea).
    await supabase
      .from('profiles')
      .update({
        cancel_reason: reason,
        cancel_feedback: feedback ?? null,
      })
      .eq('id', user.id)

    // Cancelar al final del periodo (no inmediato)
    const polar = getPolar()
    await polar.subscriptions.update({
      id: profile.polar_subscription_id,
      subscriptionUpdate: {
        cancelAtPeriodEnd: true,
      },
    })

    // Reflejamos en la BD local — el webhook también lo hará, pero así
    // la UI se actualiza al instante sin esperar al webhook
    await supabase
      .from('profiles')
      .update({
        cancel_at_period_end: true,
        cancelled_at: new Date().toISOString(),
      })
      .eq('id', user.id)

    revalidatePath('/cuenta/suscripcion')
    return { success: true }
  } catch (e) {
    console.error('[polarService.cancelSubscription]', e)
    return {
      success: false,
      error: e instanceof Error ? e.message : 'Error cancelando suscripción',
    }
  }
}

/**
 * Re-activa una cancelación pendiente (el usuario se arrepiente antes
 * del fin del periodo). Solo funciona si `cancel_at_period_end = true`
 * y aún no ha pasado `current_period_end`.
 */
export async function uncancelSubscription(): Promise<CancelResult> {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return { success: false, error: 'No autenticado' }

    const { data: profile } = await supabase
      .from('profiles')
      .select('polar_subscription_id')
      .eq('id', user.id)
      .maybeSingle()

    if (!profile?.polar_subscription_id) {
      return { success: false, error: 'No hay suscripción' }
    }

    const polar = getPolar()
    await polar.subscriptions.update({
      id: profile.polar_subscription_id,
      subscriptionUpdate: {
        cancelAtPeriodEnd: false,
      },
    })

    await supabase
      .from('profiles')
      .update({
        cancel_at_period_end: false,
        cancelled_at: null,
        cancel_reason: null,
        cancel_feedback: null,
      })
      .eq('id', user.id)

    revalidatePath('/cuenta/suscripcion')
    return { success: true }
  } catch (e) {
    console.error('[polarService.uncancelSubscription]', e)
    return {
      success: false,
      error: e instanceof Error ? e.message : 'Error reactivando suscripción',
    }
  }
}

/**
 * Devuelve el estado de suscripción del usuario actual. Lee de la
 * cache local (`profiles`) — la cache se mantiene fresca vía webhook.
 */
export async function getCurrentSubscription(): Promise<{
  profile: Profile | null
  planLabel: string
}> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { profile: null, planLabel: '' }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle<Profile>()

  return {
    profile: profile ?? null,
    planLabel: profile ? PLAN_LABELS[profile.plan] : '',
  }
}

/**
 * Genera la URL del Customer Portal de Polar — el usuario gestiona
 * tarjetas, facturas y descarga de invoices desde ahí.
 */
export async function getCustomerPortalUrl(): Promise<{
  success: boolean
  url?: string
  error?: string
}> {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return { success: false, error: 'No autenticado' }

    const { data: profile } = await supabase
      .from('profiles')
      .select('polar_customer_id')
      .eq('id', user.id)
      .maybeSingle()

    if (!profile?.polar_customer_id) {
      return { success: false, error: 'No hay cuenta de pago todavía' }
    }

    const polar = getPolar()
    const session = await polar.customerSessions.create({
      customerId: profile.polar_customer_id,
    })

    return { success: true, url: session.customerPortalUrl }
  } catch (e) {
    console.error('[polarService.getCustomerPortalUrl]', e)
    return {
      success: false,
      error: e instanceof Error ? e.message : 'Error abriendo portal',
    }
  }
}
