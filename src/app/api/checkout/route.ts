/**
 * GET /api/checkout?plan=starter|professional
 *
 * Inicia el checkout de Polar para el plan elegido:
 *   1. Si el usuario no está autenticado → redirect a /signup?plan=...
 *   2. Si lo está → crea sesión de checkout en Polar y redirige a su URL
 *
 * Pensado para usarse desde los CTAs del landing y dashboard.
 */

import { NextResponse, type NextRequest } from 'next/server'
import { createCheckoutSession } from '@/features/billing/services/polarService'
import type { Plan } from '@/types/database'
import { createClient } from '@/lib/supabase/server'
import { getSiteUrl } from '@/features/billing/config'

const VALID_PLANS: Plan[] = ['starter', 'professional']

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const plan = (searchParams.get('plan') ?? 'starter') as Plan

  if (!VALID_PLANS.includes(plan)) {
    return NextResponse.json({ error: 'invalid_plan' }, { status: 400 })
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    // No logueado → mandamos a signup con plan en query, después
    // de crear cuenta el usuario vuelve aquí.
    return NextResponse.redirect(
      new URL(`/signup?plan=${plan}&next=/api/checkout?plan=${plan}`, req.url)
    )
  }

  const result = await createCheckoutSession(plan)
  if (!result.success || !result.checkoutUrl) {
    return NextResponse.redirect(
      new URL(
        `/dashboard?checkout_error=${encodeURIComponent(result.error ?? 'unknown')}`,
        getSiteUrl()
      )
    )
  }

  return NextResponse.redirect(result.checkoutUrl)
}
