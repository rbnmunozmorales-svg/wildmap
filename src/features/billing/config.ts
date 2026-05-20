/**
 * Configuración central de billing.
 *
 * Mapea los IDs de productos en Polar a los planes internos. Si algún
 * día cambian los IDs (rotación de producto, sandbox, etc.) solo se
 * toca este fichero.
 */

import type { Plan } from '@/types/database'

export const POLAR_PRODUCT_IDS: Record<Plan, string> = {
  starter: process.env.POLAR_PRODUCT_ID_STARTER ?? '',
  professional: process.env.POLAR_PRODUCT_ID_PROFESSIONAL ?? '',
}

export const PLAN_BY_PRODUCT_ID: Record<string, Plan> = Object.entries(
  POLAR_PRODUCT_IDS
).reduce(
  (acc, [plan, productId]) => {
    if (productId) acc[productId] = plan as Plan
    return acc
  },
  {} as Record<string, Plan>
)

export const PLAN_PRICES: Record<Plan, { monthly: number; label: string }> = {
  starter: { monthly: 97, label: '97€/mes' },
  professional: { monthly: 147, label: '147€/mes' },
}

export const PLAN_LABELS: Record<Plan, string> = {
  starter: 'Starter',
  professional: 'Professional',
}

/**
 * URL base del sitio en producción. En local fallback a localhost:3000.
 * Se usa para construir las success/cancel URLs del checkout y los
 * redirects post-cancelación.
 */
export function getSiteUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.NODE_ENV === 'production'
      ? 'https://wildslaunch.com'
      : 'http://localhost:3000')
  )
}
