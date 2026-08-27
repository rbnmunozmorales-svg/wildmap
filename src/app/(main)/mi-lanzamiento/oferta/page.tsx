import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { OfertaBlockCard } from '@/features/oferta/components'
import { PASOS_OFERTA } from '@/features/oferta/pasos'
import type { Oferta } from '@/types/database'

export const maxDuration = 60

/**
 * LA OFERTA ROMPE-MERCADOS, EN LOS 11 PASOS DE RUBEN.
 *
 * Antes esta pantalla tenia los 8 bloques heredados de la version
 * anterior, que dejaban fuera siete pasos del metodo real: las
 * alternativas de nombre, los beneficios, el para quien si y para
 * quien no, los 2 bonus, el valor real, el bonus de accion rapida y
 * la antiventa. Justo los que construyen valor percibido.
 *
 * El alumno construia su oferta con once pasos en el Dia 2 y luego el
 * SaaS le pedia otra cosa distinta. Ahora es la misma estructura en
 * los dos sitios.
 *
 * Fuente: `Producto/1. EL METODO/dia-2.html`
 */
export default async function OfertaPage() {
  const launch = await getActiveLaunchServer()
  if (!launch) redirect('/onboarding')

  const supabase = await createClient()
  const { data: oferta } = await supabase
    .from('ofertas')
    .select('*')
    .eq('launch_id', launch.id)
    .maybeSingle()

  const o = (oferta ?? {}) as Record<string, unknown> & Partial<Oferta>

  const rellenos = PASOS_OFERTA.filter((p) => {
    const v = o[p.campo]
    return typeof v === 'string' && v.trim().length > 0
  }).length

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="text-[22px] font-bold text-salvaje-deep">Tu oferta</h1>
          <span className="text-[12px] font-semibold text-neutral-500">
            {rellenos} de {PASOS_OFERTA.length} pasos
          </span>
        </div>

        <div className="mt-2 h-[3px] w-full overflow-hidden rounded-full bg-neutral-200">
          <div
            className="h-full rounded-full bg-salvaje transition-all duration-500"
            style={{ width: `${(rellenos / PASOS_OFERTA.length) * 100}%` }}
          />
        </div>

        <p className="mt-3 max-w-xl text-[13px] leading-[1.6] text-neutral-500">
          Los 11 pasos de la Oferta Rompe-Mercados, los mismos que construyes
          en el Día 2 de El Método. Escríbelos tú o pídele una sugerencia a la
          IA.
        </p>

        {/* El criterio antes que los pasos. Si el alumno no sabe contra
            qué se mide, rellena casillas en vez de construir una oferta. */}
        <section className="mt-5 rounded-xl border border-nivel-marca-light/50 bg-nivel-marca-faint p-4">
          <h2 className="text-[10px] font-bold uppercase tracking-[0.16em] text-nivel-marca-deep">
            Los 4 ingredientes de toda oferta
          </h2>
          <p className="mt-1.5 text-[12.5px] text-neutral-600">
            Si falla uno, tu oferta no está terminada.
          </p>

          <ol className="mt-3 grid gap-2 sm:grid-cols-2">
            {[
              ['Lo que tu avatar más desea', 'No lo que tú crees que debería querer'],
              ['Fácil, evidente y razonable', 'Se entiende a la primera y parece alcanzable'],
              ['Sin riesgo', 'Si sale mal, no pierde él. Pierdes tú'],
              ['Con un tiempo claro', 'Sin plazo no hay promesa, hay intención'],
            ].map(([titulo, ayuda], i) => (
              <li key={titulo} className="flex gap-2.5">
                <span className="mt-[1px] flex h-[18px] w-[18px] flex-shrink-0 items-center justify-center rounded-full bg-nivel-marca-deep text-[10px] font-bold text-white">
                  {i + 1}
                </span>
                <span className="min-w-0">
                  <span className="block text-[13px] font-semibold text-neutral-900">
                    {titulo}
                  </span>
                  <span className="block text-[12px] leading-[1.45] text-neutral-600">
                    {ayuda}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      </header>

      <div className="space-y-3">
        {PASOS_OFERTA.map((paso) => (
          <OfertaBlockCard
            key={paso.campo}
            launchId={launch.id}
            block={paso.campo}
            number={paso.numero}
            title={paso.titulo}
            description={paso.ayuda}
            initialValue={
              typeof o[paso.campo] === 'string' ? (o[paso.campo] as string) : ''
            }
            sinIA={paso.sinIA}
          />
        ))}
      </div>
    </div>
  )
}
