import { redirect } from 'next/navigation'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { CaptacionV2Client } from '@/features/captacion/components/CaptacionV2Client'
import { loadOrGenerateCaptacionV2 } from '@/features/captacion/services/captacionV2Service'

/**
 * /mi-lanzamiento/captacion — V2 (jun 2026)
 *
 * Estrategia de captación con 4 agentes especializados:
 *   - hook-master       (banco de 10 hooks variados)
 *   - reel-architect    (5 reels con guion completo)
 *   - post-ads-architect (3 anuncios Meta A/B)
 *   - content-calendar-strategist (calendario PLF 7/10/14/21 días)
 *
 * En la primera visita bloquea ~20-40s mientras los 4 agentes corren
 * en paralelo. En visitas siguientes es instantáneo (lee de
 * captacion_v2). Cada bloque tiene su botón de regenerar.
 */
export const dynamic = 'force-dynamic'
export const maxDuration = 60

export default async function CaptacionPage() {
  const launch = await getActiveLaunchServer()
  if (!launch) redirect('/onboarding')

  const res = await loadOrGenerateCaptacionV2(launch.id)

  if (!res.success || !res.content) {
    return (
      <div className="mx-auto max-w-2xl py-12 text-center">
        <h1 className="font-display text-2xl font-bold text-salvaje-deep">
          No pudimos generar la captación
        </h1>
        <p className="mt-3 text-[13px] leading-[1.6] text-neutral-600">
          {res.error ?? 'Error desconocido.'} Vuelve a Mi Lanzamiento →
          Oferta y confirma que el avatar y el resultado prometido están
          rellenos.
        </p>
        <a
          href="/mi-lanzamiento/oferta"
          className="mt-5 inline-block rounded-full bg-salvaje-deep px-5 py-2.5 text-[13px] font-bold text-cream"
        >
          Ir a Oferta →
        </a>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl py-2">
      <CaptacionV2Client launchId={launch.id} initialContent={res.content} />
    </div>
  )
}
