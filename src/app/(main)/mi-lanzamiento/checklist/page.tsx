import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { getChecklist } from '@/features/checklist/services/checklistService'
import { Checklist } from '@/features/checklist/components/Checklist'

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

  return (
    <div className="mx-auto max-w-[980px] px-5 py-6 sm:px-10 sm:py-10">
      <header>
        <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          Tu lanzamiento, día a día
        </p>
        <h1 className="mt-2.5 text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-neutral-900">
          Checklist
        </h1>
        <p className="mt-2.5 max-w-xl text-[14px] leading-[1.7] text-neutral-500">
          Todo se cuenta hacia atrás desde el día de tu evento. Tú pones la
          fecha, el calendario sale solo.
        </p>
      </header>

      {!datos.hayFecha ? (
        <section className="mt-9 rounded-2xl border border-nivel-marca-light/40 bg-nivel-marca-faint px-8 py-7">
          <h2 className="text-[15px] font-bold text-neutral-900">
            Te falta la fecha del evento
          </h2>
          <p className="mt-2.5 max-w-lg text-[13.5px] leading-[1.7] text-neutral-700">
            Es la única que tienes que decidir. De ella salen las demás.
          </p>
          <Link
            href="/mi-lanzamiento/evento"
            prefetch
            className="mt-5 inline-block rounded-lg bg-salvaje-deep px-5 py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-salvaje"
          >
            Poner la fecha
          </Link>
        </section>
      ) : (
        <section className="mt-9 rounded-2xl bg-salvaje-deep px-9 py-7">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-nivel-marca-light">
                Arranca tu captación
              </p>
              <p className="mt-1.5 text-[21px] font-bold leading-tight text-white">
                {datos.arranqueCaptacion
                  ? LARGA.format(datos.arranqueCaptacion)
                  : '—'}
              </p>
              <p className="mt-1.5 max-w-md text-[12px] leading-[1.6] text-white/55">
                Diez días antes de tu evento. Para ese día tienen que estar
                listos tu página, tu grupo, la técnica y los anuncios.
              </p>
            </div>
            <p className="text-[13px] font-semibold text-white/70">
              {datos.hechas} de {datos.total} hechas
            </p>
          </div>
        </section>
      )}

      <div className="mt-6">
        <Checklist launchId={launch.id} datos={datos} />
      </div>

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
