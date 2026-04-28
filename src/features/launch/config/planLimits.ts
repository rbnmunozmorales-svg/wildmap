/**
 * Límites por plan de suscripción.
 *
 * Alineado con los tiers públicos (€97 / €147 / ad-hoc). Estos límites
 * se aplican aquí para tener un único sitio donde cambiarlos cuando
 * ajustes la política comercial.
 */

export type PlanId = 'starter' | 'pro' | 'corporate'

export interface PlanDefinition {
  id: PlanId
  label: string
  priceMonthly: number | null // null = ad-hoc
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
  pro: {
    id: 'pro',
    label: 'Professional',
    priceMonthly: 147,
    maxActiveLaunches: 3,
    features: [
      'Hasta 3 lanzamientos simultáneos',
      'Todo lo de Starter +',
      'WhatsApp con warmup + encuestas',
      'Slides del evento + Sales Page',
      'Pagos integrados con Polar',
    ],
  },
  corporate: {
    id: 'corporate',
    label: 'Corporate',
    priceMonthly: null,
    maxActiveLaunches: 999,
    features: [
      'Lanzamientos ilimitados',
      'Mentoría 1:1 + IA con PDFs propios',
      'Onboarding asistido + SLA',
      'Acceso a API + integraciones custom',
    ],
  },
}

export function getPlan(id: string | null | undefined): PlanDefinition {
  if (id && (id === 'starter' || id === 'pro' || id === 'corporate')) {
    return PLAN_LIMITS[id]
  }
  return PLAN_LIMITS.starter
}

export function planPriceLabel(plan: PlanDefinition): string {
  if (plan.priceMonthly === null) return 'ad-hoc'
  return `€${plan.priceMonthly}/mes`
}
