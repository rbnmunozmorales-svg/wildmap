import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import {
  OfertaBlockCard,
  CierreOferta,
  ListaConPrecio,
  Desglose,
} from '@/features/oferta/components'
import { entregablesDe, leerPartidas, aNumero } from '@/features/oferta/precios'
import { PASOS_OFERTA, TOTAL_PASOS, pasosQueFaltan } from '@/features/oferta/pasos'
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

  // Los entregables y los bonus ya no son texto suelto: son listas con
  // precio, y de ellas sale el desglose del paso 7.
  const entregables = entregablesDe(o)
  const bonus = leerPartidas(o.bonus)
  const precio = aNumero((o as Record<string, unknown>).precio_venta)

  const vacio = (p: (typeof PASOS_OFERTA)[number]) => {
    // El paso 7 ya no se escribe, se calcula. Está hecho cuando hay
    // precio de venta y todo lo de arriba tiene el suyo.
    if (p.campo === 'valor_real') return precio == null
    if (p.campo === 'entregables') return entregables.length === 0
    if (p.campo === 'bonus') return bonus.length === 0
    const v = o[p.campo]
    return !(typeof v === 'string' && v.trim().length > 0)
  }
  const sinHacer = PASOS_OFERTA.filter(vacio)
  const faltan = sinHacer.map((p) => ({
    titulo: p.titulo,
    ancla: `paso-${p.campo}`,
  }))
  // En PASOS, no en tarjetas: el 4 son dos casillas y un solo paso.
  const faltanPasos = pasosQueFaltan(sinHacer)
  const rellenos = TOTAL_PASOS - faltanPasos

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="text-[22px] font-bold text-salvaje-deep">Tu oferta</h1>
          {/* Aqui ponia "12 de 12 pasos" y contradecia al texto de
              debajo, que habla de los ONCE pasos. Son doce tarjetas
              porque el paso 4 son dos, el si y el no. Se dice el
              porcentaje, que no se pelea con nada. */}
          <span className="text-[12px] font-semibold text-neutral-500">
            {Math.round((rellenos / TOTAL_PASOS) * 100)} % completado
          </span>
        </div>

        <div className="mt-2 h-[3px] w-full overflow-hidden rounded-full bg-neutral-200">
          <div
            className="h-full rounded-full bg-salvaje transition-all duration-500"
            style={{ width: `${(rellenos / TOTAL_PASOS) * 100}%` }}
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
            No son una lista, son una ecuación. Dos suben el valor y dos lo
            bajan.
          </p>

          {/* La fórmula, que es lo que se queda grabado */}
          <div className="mt-3.5 rounded-lg border border-nivel-marca-light/40 bg-white/70 px-4 py-3 text-center">
            <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500">
              Valor
            </div>
            <div className="mt-1 inline-block">
              <div className="border-b-2 border-nivel-marca-deep px-2 pb-1 text-[13.5px] font-bold text-neutral-900">
                Resultado soñado × Probabilidad percibida
              </div>
              <div className="px-2 pt-1 text-[13.5px] font-bold text-neutral-900">
                Tiempo × Esfuerzo
              </div>
            </div>
          </div>

          <div className="mt-3.5 grid gap-3 sm:grid-cols-2">
            <div>
              <div className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-status-green">
                ↑ Súbelos
              </div>
              <ul className="space-y-1.5">
                {[
                  ['Resultado soñado', 'Qué quiere conseguir de verdad. En sus palabras'],
                  ['Probabilidad percibida', 'Cuánto cree que funcionará para ÉL. Pruebas y garantía'],
                ].map(([t, a]) => (
                  <li key={t}>
                    <span className="block text-[13px] font-semibold text-neutral-900">{t}</span>
                    <span className="block text-[12px] leading-[1.45] text-neutral-600">{a}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <div className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-status-orange">
                ↓ Bájalos
              </div>
              <ul className="space-y-1.5">
                {[
                  ['Tiempo hasta lograrlo', 'Cuanto antes llegue, mejor. Sin plazo no hay promesa'],
                  ['Esfuerzo y sacrificio', 'Todo lo que le quites de encima sube el valor'],
                ].map(([t, a]) => (
                  <li key={t}>
                    <span className="block text-[13px] font-semibold text-neutral-900">{t}</span>
                    <span className="block text-[12px] leading-[1.45] text-neutral-600">{a}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </header>

      <div className="space-y-3">
        {PASOS_OFERTA.map((paso) => {
          // Tres pasos no son una caja de texto. Los entregables y los
          // bonus llevan precio línea a línea, y el séptimo es la suma
          // de los dos: escribirlo a mano sería copiar números que ya
          // están puestos, y copiarlos mal el día que cambie uno.
          if (paso.campo === 'entregables' || paso.campo === 'bonus') {
            return (
              <ListaConPrecio
                key={paso.campo}
                launchId={launch.id}
                ancla={`paso-${paso.campo}`}
                campo={paso.campo}
                numero={paso.numero}
                titulo={paso.titulo}
                ayuda={paso.ayuda}
                iniciales={paso.campo === 'entregables' ? entregables : bonus}
              />
            )
          }

          if (paso.campo === 'valor_real') {
            return (
              <Desglose
                key={paso.campo}
                launchId={launch.id}
                ancla={`paso-${paso.campo}`}
                numero={paso.numero}
                entregables={entregables}
                bonus={bonus}
                precio={precio}
              />
            )
          }

          return (
            <OfertaBlockCard
              key={paso.campo}
              launchId={launch.id}
              ancla={`paso-${paso.campo}`}
              block={paso.campo}
              number={paso.numero}
              title={paso.titulo}
              description={paso.ayuda}
              initialValue={
                typeof o[paso.campo] === 'string' ? (o[paso.campo] as string) : ''
              }
              sinIA={paso.sinIA}
              sinSugerencia={paso.sinSugerencia}
            />
          )
        })}
      </div>

      <CierreOferta faltan={faltan} cuantos={faltanPasos} />
    </div>
  )
}
