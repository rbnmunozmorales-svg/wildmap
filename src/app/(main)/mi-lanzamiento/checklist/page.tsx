import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { getChecklist } from '@/features/checklist/services/checklistService'
import { Checklist } from '@/features/checklist/components/Checklist'
import { Calendario } from '@/features/checklist/components/Calendario'
import { PonerFecha } from '@/features/checklist/components/PonerFecha'
import { Panel } from '@/shared/components/ui/Panel'

const LARGA = new Intl.DateTimeFormat('es-ES', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

/**
 * EL CHECKLIST DEL LANZAMIENTO.
 *
 * Una sola fecha, la del evento, y sale el calendario entero contando
 * hacia atrás. El alumno no decide cuándo hacer cada cosa: eso ya lo
 * decidió el método.
 */
export default async function ChecklistPage() {
  const launch = await getActiveLaunchServer()
  if (!launch) redirect('/onboarding')

  const datos = await getChecklist(launch.id, launch.event_date)
  // Quien ya cerró un lanzamiento no empieza de cero: solo cambia el día.
  const repite = ((launch as { ciclos_cerrados?: number }).ciclos_cerrados ?? 0) > 0
  const numeroDeCiclo = ((launch as { ciclos_cerrados?: number }).ciclos_cerrados ?? 0) + 1
  const faltanDias = launch.event_date
    ? Math.round(
        (new Date(launch.event_date).setHours(0, 0, 0, 0) -
          new Date().setHours(0, 0, 0, 0)) /
          86_400_000,
      )
    : null

  return (
    <div className="mx-auto max-w-[980px] px-5 py-6 sm:px-10 sm:py-10">
      <header>
        <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          Tu lanzamiento, día a día
        </p>
        <h1 className="mt-2.5 text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-neutral-900">
          Plan de Acción
        </h1>
        <p className="mt-2.5 max-w-xl text-[14px] leading-[1.7] text-neutral-500">
          Tú pones la fecha y el calendario sale solo, contado hacia atrás.
        </p>
      </header>

      {/* CERRADO hasta que ponga la fecha.
          El checklist no existe antes de esa decisión: enseñarle 34
          tareas con las fechas en blanco es ruido, y además miente
          sobre dónde está. Se abre en el módulo 4, que es la bisagra
          del programa. */
      !datos.hayFecha ? (
        <Panel borde="verde" className="mt-9" interior="px-10 py-12 text-center">
          {repite ? (
            <>
              <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-400">
                Lanzamiento {numeroDeCiclo}
              </p>
              <h2 className="mx-auto mt-5 max-w-lg text-[26px] font-bold leading-[1.25] tracking-[-0.02em] text-neutral-900">
                Pon la fecha de tu siguiente evento
              </h2>
              <p className="mx-auto mt-4 max-w-md text-[14px] leading-[1.7] text-neutral-600">
                De ella salen las {datos.total} tareas, contadas hacia atrás. Lo
                demás ya lo tienes hecho.
              </p>
              <PonerFecha launchId={launch.id} />
            </>
          ) : (
            <>
          <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-400">
            Todavía no
          </p>
          <h2 className="mx-auto mt-5 max-w-lg text-[26px] font-bold leading-[1.25] tracking-[-0.02em] text-neutral-900">
            Tu plan de acción se abre cuando pongas la fecha de tu evento
          </h2>
          <p className="mx-auto mt-4 max-w-md text-[14px] leading-[1.7] text-neutral-600">
            Es la única fecha que decides tú. De ella salen las {datos.total}{' '}
            tareas de tu lanzamiento, contadas hacia atrás.
          </p>
          <p className="mx-auto mt-6 max-w-md text-[12.5px] leading-[1.6] text-neutral-400">
            Antes de eso toca aprender: Brújula, Mindset, Fundamentos, Marca y
            la Estrategia de tu evento. La fecha se pone ahí.
          </p>
          <Link
            href="/mi-lanzamiento/evento"
            prefetch
            className="bg-salvaje-deep mt-8 inline-block rounded-lg px-6 py-3 text-[13.5px] font-bold text-white"
          >
            Ir a Evento →
          </Link>
        </>
          )}
        </Panel>
      ) : (
        <div className="mt-9 grid gap-5 lg:grid-cols-2">
          {/* EL DÍA. Es la única fecha que decide él, así que se mira
              sola y no metida en un pie de página. */}
          <Panel borde="oro" interior="px-8 py-7">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-400">
              Tu evento
            </p>
            <h2 className="mt-4 text-[24px] font-bold leading-[1.2] tracking-[-0.015em] text-neutral-900">
              {launch.event_date ? LARGA.format(new Date(launch.event_date)) : '—'}
            </h2>
            {faltanDias !== null && (
              <p className="mt-2.5 text-[13px] text-neutral-500">
                {faltanDias > 0
                  ? `Faltan ${faltanDias} días`
                  : faltanDias === 0
                    ? 'Es hoy'
                    : `Fue hace ${-faltanDias} días`}
              </p>
            )}
            <p className="mt-6 text-[12px] text-neutral-500">
              Tu captación arranca el{' '}
              <span className="font-semibold text-neutral-900">
                {datos.arranqueCaptacion ? LARGA.format(datos.arranqueCaptacion) : '—'}
              </span>
            </p>
            <div className="mt-4">
              <PonerFecha launchId={launch.id} actual={launch.event_date} compacto />
            </div>
          </Panel>

          {/* LA ACCIÓN. Una sola, la que toca. El calendario entero
              está debajo para quien lo quiera ver. */}
          <Panel borde="verde" interior="px-8 py-7">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-400">
              La siguiente acción
            </p>
            {datos.siguiente ? (
              <>
                <h2 className="mt-4 text-[24px] font-bold leading-[1.2] tracking-[-0.015em] text-neutral-900">
                  {datos.siguiente.titulo}
                </h2>
                {datos.siguiente.fecha && (
                  <p className="mt-2.5 text-[13px] text-neutral-500">
                    {LARGA.format(datos.siguiente.fecha)}
                    {datos.siguiente.faltan != null &&
                      (datos.siguiente.faltan === 0
                        ? ' · hoy'
                        : datos.siguiente.faltan > 0
                          ? ` · en ${datos.siguiente.faltan} días`
                          : ` · hace ${-datos.siguiente.faltan} días`)}
                  </p>
                )}
                {datos.siguiente.ruta && (
                  <Link
                    href={datos.siguiente.ruta}
                    prefetch
                    className="bg-salvaje-deep mt-6 inline-block rounded-lg px-5 py-2.5 text-[13px] font-bold text-white"
                  >
                    Hacerlo ahora →
                  </Link>
                )}
              </>
            ) : (
              <h2 className="mt-4 text-[24px] font-bold leading-[1.2] text-neutral-900">
                No te queda nada por hacer
              </h2>
            )}

            <div className="mt-6 flex flex-wrap items-baseline gap-4 border-t border-neutral-200 pt-5">
              <p className="text-[12px] font-semibold text-neutral-600">
                {datos.hechas} de {datos.total} hechas
              </p>
              {datos.atrasadas > 0 && (
                <p className="bg-rojo-tinta bg-clip-text text-[12px] font-bold text-transparent">
                  {datos.atrasadas}{' '}
                  {datos.atrasadas === 1 ? 'atrasada' : 'atrasadas'}
                </p>
              )}
            </div>
          </Panel>
        </div>
      )}

      {datos.hayFecha && (
        <>
          {/* El calendario primero: enseña la CARGA, que es lo que una
              lista no puede enseñar. Debajo, el detalle. */}
          <div className="mt-6">
            <Calendario datos={datos} />
          </div>

          <div className="mt-5">
            <Checklist launchId={launch.id} datos={datos} />
          </div>
        </>
      )}

      <div className="mt-8">
        <Link
          href="/camino"
          prefetch
          className="text-[12.5px] font-semibold text-salvaje transition-colors hover:text-salvaje-deep"
        >
          ← Volver a tu camino
        </Link>
      </div>
    </div>
  )
}
