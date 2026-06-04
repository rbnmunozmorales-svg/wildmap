/**
 * Límites por plan de suscripción.
 *
 * Alineado con los tiers públicos (€97 / €147 / ad-hoc). Estos límites
 * se aplican aquí para tener un único sitio donde cambiarlos cuando
 * ajustes la política comercial.
 */

export type PlanId = 'starter' | 'professional'

export interface PlanDefinition {
  id: PlanId
  label: string
  priceMonthly: number | null
  maxActiveLaunches: number // 999 = ilimitado
  features: readonly string[]
}

export const PLAN_LIMITS: Record<PlanId, PlanDefinition> = {
  starter: {
    id: 'starter',
    label: 'Starter',
    priceMonthly: 97,
    maxActiveLaunches: 1,
    features: [
      '1 lanzamiento activo a la vez',
      'Oferta + Avatar + Landing con IA',
      'CRM básico',
      'Email marketing (23 emails)',
    ],
  },
  professional: {
    id: 'professional',
    label: 'Professional',
    priceMonthly: 147,
    maxActiveLaunches: 3,
    features: [
      'Hasta 3 lanzamientos simultáneos',
      'Todo lo de Starter, y además:',
      'WhatsApp con warmup + encuestas',
      'Slides del evento + Sales Page',
      'Captación en redes con IA',
      'Métricas avanzadas + A/B tests',
      'Soporte prioritario',
    ],
  },
}

/**
 * Devuelve el `PlanDefinition` correspondiente al id que viene en
 * `profiles.plan`. Acepta también los nombres legacy (`pro`,
 * `corporate`) por si una fila aún no migró — los mapea a
 * `professional` en vez de caer a `starter` (que era el bug que
 * dejaba a usuarios pagados sin acceso).
 */
export function getPlan(id: string | null | undefined): PlanDefinition {
  if (!id) return PLAN_LIMITS.starter
  if (id === 'starter') return PLAN_LIMITS.starter
  if (id === 'professional' || id === 'pro' || id === 'corporate') {
    return PLAN_LIMITS.professional
  }
  return PLAN_LIMITS.starter
}

export function planPriceLabel(plan: PlanDefinition): string {
  if (plan.priceMonthly === null) return 'ad-hoc'
  return `€${plan.priceMonthly}/mes`
}
