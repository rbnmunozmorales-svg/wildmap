import { redirect } from 'next/navigation'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { CaptacionV2Client } from '@/features/captacion/components/CaptacionV2Client'
import { soloLeerCaptacionV2 } from '@/features/captacion/services/captacionV2Service'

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

  /**
   * ⛔ AQUÍ NO SE GENERA NADA AL ABRIR.
   *
   * Esta pantalla llamaba a cuatro agentes de IA en cada visita si no
   * encontraba contenido guardado: hooks, calendario, anuncios, y
   * después un reel por cada día del calendario. No cabe en los 60
   * segundos que aguanta el servidor, así que moría por tiempo ANTES
   * de llegar a guardar. Y como no guardaba, la siguiente visita
   * volvía a empezar de cero. Un bucle del que no se salía nunca.
   *
   * Medido el 16 oct 2026 en producción: 61 segundos y error, tres
   * veces seguidas.
   *
   * Ahora solo LEE. Si no hay nada, lo dice y punto. Generar es un
   * acto aparte, con su botón, y cuando se rehaga tendrá que ser
   * bloque a bloque, guardando cada uno al terminar.
   */
  const res = await soloLeerCaptacionV2(launch.id)

  if (!res.success || !res.content) {
    return (
      <div className="mx-auto max-w-2xl py-12 text-center">
        <h1 className="font-display text-2xl font-bold text-salvaje-deep">
          Esto todavía no está listo
        </h1>
        <p className="mt-3 text-[13px] leading-[1.6] text-neutral-600">
          La estrategia de captación con IA está en obras. Mientras
          tanto, lo que sí tienes montado es tu página de captación y la
          clase donde se explica cómo llenar tu evento.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <a
            href="/landing/captacion"
            className="inline-block rounded-full bg-salvaje-deep px-5 py-2.5 text-[13px] font-bold text-cream"
          >
            Ir a tu página de captación →
          </a>
          <a
            href="/formacion/captacion"
            className="inline-block rounded-full border border-neutral-300 px-5 py-2.5 text-[13px] font-bold text-neutral-700"
          >
            Ver la clase
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl py-2">
      <CaptacionV2Client launchId={launch.id} initialContent={res.content} />
    </div>
  )
}
