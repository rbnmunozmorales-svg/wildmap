'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { RANGOS, type Rango } from '../rango'

/**
 * EL SELECTOR DE PERIODO.
 *
 * Cada periodo fijo sigue siendo un enlace de verdad, con su dirección
 * dentro, para poder abrirlo en otra pestaña o compartirlo. Pero al
 * pulsarlo NO se navega: los cinco periodos vienen calculados, se
 * cambia el número al momento y la dirección se corrige sin viaje.
 *
 * Navegar de verdad obligaba a montar la pantalla entera otra vez, y
 * con ella el esqueleto de carga: el panel se apagaba y se volvía a
 * encender en cada clic.
 *
 * "Personalizado" sí va al servidor: sus fechas no están calculadas de
 * antemano y no hay forma de saberlas antes de que las elija.
 *
 * El calendario es el del propio sistema. Uno propio serían cientos de
 * líneas para repetir algo que el navegador ya hace mejor, y en el
 * móvil sale el selector nativo, que es el que la gente sabe usar.
 */
export function SelectorRango({
  rango,
  desde,
  hasta,
  alElegir,
}: {
  rango: Rango
  desde: string | null
  hasta: string | null
  /** Cambia el periodo que se enseña, sin salir de la pantalla. */
  alElegir: (r: Rango) => void
}) {
  const router = useRouter()
  const hoy = new Date().toISOString().slice(0, 10)
  const [abierto, setAbierto] = useState(false)
  const [d, setD] = useState(desde ?? hoy)
  const [h, setH] = useState(hasta ?? hoy)

  const aplicar = () => {
    setAbierto(false)
    router.push(`/camino?rango=personalizado&desde=${d}&hasta=${h}`, { scroll: false })
  }

  const clase = (activo: boolean) =>
    `rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors ${
      activo
        ? 'bg-salvaje-faint text-salvaje-deep'
        : 'text-neutral-400 hover:text-neutral-900'
    }`

  return (
    <nav className="relative flex flex-wrap items-center gap-1">
      {RANGOS.map((r) =>
        r.id === 'personalizado' ? (
          <button
            key={r.id}
            type="button"
            onClick={() => setAbierto((v) => !v)}
            aria-expanded={abierto}
            className={clase(rango === 'personalizado')}
          >
            {r.nombre}
          </button>
        ) : (
          <a
            key={r.id}
            href={`/camino?rango=${r.id}`}
            onClick={(e) => {
              // Con Cmd, Ctrl o el botón del medio, que haga lo suyo:
              // abrir en otra pestaña. Con un clic normal, nada de
              // viajes.
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
              e.preventDefault()
              setAbierto(false)
              alElegir(r.id)
              window.history.replaceState(null, '', `/camino?rango=${r.id}`)
            }}
            className={clase(r.id === rango)}
          >
            {r.nombre}
          </a>
        ),
      )}

      {abierto && (
        <>
          {/* Al pulsar fuera se cierra. Va detrás del panel, por eso
              lleva menos capa que él. */}
          <button
            type="button"
            aria-label="Cerrar"
            onClick={() => setAbierto(false)}
            className="fixed inset-0 z-20 cursor-default"
          />
          <div className="absolute right-0 top-full z-30 mt-2 w-[280px] rounded-2xl border border-neutral-200 bg-cream p-5 shadow-[0_1px_2px_rgba(42,26,30,0.04),0_20px_50px_-16px_rgba(42,26,30,0.2)]">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-400">
              Elige el periodo
            </p>
            <div className="mt-4 space-y-3">
              <label className="block">
                <span className="text-[11.5px] font-semibold text-neutral-700">
                  Desde
                </span>
                <input
                  type="date"
                  value={d}
                  max={h}
                  onChange={(e) => setD(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-neutral-200 bg-off-white px-3 py-2 text-[13px] text-neutral-900 outline-none focus:border-salvaje focus:bg-cream"
                />
              </label>
              <label className="block">
                <span className="text-[11.5px] font-semibold text-neutral-700">
                  Hasta
                </span>
                <input
                  type="date"
                  value={h}
                  min={d}
                  max={hoy}
                  onChange={(e) => setH(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-neutral-200 bg-off-white px-3 py-2 text-[13px] text-neutral-900 outline-none focus:border-salvaje focus:bg-cream"
                />
              </label>
            </div>
            <button
              type="button"
              onClick={aplicar}
              className="mt-4 w-full rounded-lg bg-salvaje-deep px-4 py-2.5 text-[12.5px] font-bold text-white"
            >
              Aplicar
            </button>
          </div>
        </>
      )}
    </nav>
  )
}
