'use client'

import { useEffect, useState } from 'react'
import type { Directo } from '../tipos'

const FECHA = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

/**
 * LOS DIRECTOS · solo para verlos.
 *
 * Aquí NO se publica ni se edita nada. Lo hacía, con un formulario que
 * solo veía Rubén, y se quitó el 14 oct 2026 a petición suya: los
 * directos los sube él desde su sesión de trabajo, no desde aquí, y un
 * formulario que nadie usa es una pantalla más que mantener y un sitio
 * más donde equivocarse.
 *
 * Las acciones de escribir siguen existiendo en `actions.ts` por si
 * algún día vuelve el formulario. Hoy no las llama nadie, y quien
 * manda sobre quién puede escribir sigue siendo la política de la
 * base de datos, no esta pantalla.
 *
 * Funciona igual que el aula de las formaciones: un solo reproductor,
 * el del directo elegido, y debajo la lista para cambiar. Antes se
 * incrustaba un YouTube por cada directo, y cada incrustación carga
 * cerca de un mega.
 */
export function Directos({ directos }: { directos: Directo[] }) {
  /**
   * Arranca en el 0, que es el más reciente porque la consulta los
   * trae de nuevo a viejo. El que se busca casi siempre es el último.
   */
  const [actual, setActual] = useState(0)
  const [vistos, setVistos] = useState<string[]>([])

  const CLAVE = 'directos-vistos'

  useEffect(() => {
    try {
      const g = JSON.parse(localStorage.getItem(CLAVE) || '[]')
      if (Array.isArray(g)) setVistos(g.filter((x) => typeof x === 'string'))
    } catch {}
  }, [])

  const alternarVisto = (id: string) => {
    const v = vistos.includes(id) ? vistos.filter((x) => x !== id) : [...vistos, id]
    setVistos(v)
    try {
      localStorage.setItem(CLAVE, JSON.stringify(v))
    } catch {}
  }

  const d = directos[actual]

  return (
    <div>
      {d ? (
        <>
          {/* EL REPRODUCTOR, uno solo. */}
          <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-900">
            <div className="relative w-full" style={{ paddingTop: '56.25%' }}>
              {d.youtube ? (
                <iframe
                  key={d.youtube}
                  className="absolute inset-0 h-full w-full"
                  src={`https://www.youtube-nocookie.com/embed/${d.youtube}?rel=0&modestbranding=1&iv_load_policy=3&cc_load_policy=0&color=white&playsinline=1`}
                  title={d.titulo}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  allowFullScreen
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-[12.5px] text-white/40">
                    Este directo todavía no está enlazado
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* EL BOTÓN DE VISTO, debajo del vídeo, que es donde se
              pulsa al terminarlo. Se puede quitar: la gente se
              equivoca, y un progreso que no se corrige se abandona. */}
          <div className="mt-5 flex flex-wrap items-center gap-4">
            <button
              type="button"
              disabled={!d.youtube}
              onClick={() => alternarVisto(d.id)}
              className={`inline-flex items-center gap-2.5 rounded-lg px-6 py-3 text-[13px] font-bold transition-colors ${
                !d.youtube
                  ? 'cursor-not-allowed border border-neutral-200 bg-neutral-50 text-neutral-300'
                  : vistos.includes(d.id)
                    ? 'border border-neutral-200 bg-off-white text-neutral-600 hover:border-neutral-300'
                    : 'bg-salvaje-deep text-white'
              }`}
            >
              {vistos.includes(d.id) ? (
                <>Marcado como visto · quitar</>
              ) : (
                <>
                  <span aria-hidden className="text-[12px]">
                    ✓
                  </span>
                  Marcar como visto
                </>
              )}
            </button>
            <span className="text-[11.5px] text-neutral-400">
              {vistos.length} de {directos.length} vistos
            </span>
          </div>

          <div className="mt-7">
            {/* La fecha, pequeña y sin ruido, encima del título. */}
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-400">
              {FECHA.format(new Date(`${d.fecha}T12:00:00`))}
            </p>
            <h2 className="mt-1.5 text-[21px] font-bold tracking-[-0.015em] text-neutral-900">
              {d.titulo}
            </h2>
            {d.resumen && (
              <p className="mt-4 max-w-2xl text-[14px] leading-[1.75] text-neutral-700">
                {d.resumen}
              </p>
            )}
          </div>

          {/* LA LISTA. Solo el título y la fecha. Se abre al pulsar. */}
          <ol className="mt-7 overflow-hidden rounded-2xl border border-neutral-200 bg-cream">
            {directos.map((x, i) => {
              const vivo = i === actual
              const visto = vistos.includes(x.id)
              return (
                <li
                  key={x.id}
                  className={`flex items-center gap-4 border-t border-neutral-200 px-7 py-4 first:border-t-0 transition-colors ${
                    vivo ? 'bg-nivel-marca-faint' : 'hover:bg-neutral-50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActual(i)}
                    className="flex flex-1 items-center gap-4 text-left"
                  >
                    {/* El rojo de grabando. Un directo lo es siempre. */}
                    <span className="bg-metal-rojo flex h-[26px] w-[26px] flex-shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),inset_0_-1px_3px_rgba(0,0,0,0.3)]">
                      {directos.length - i}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        className={`block text-[14px] ${
                          vivo ? 'font-bold text-neutral-900' : 'text-neutral-700'
                        }`}
                      >
                        {x.titulo}
                      </span>
                      <span className="mt-0.5 block text-[11.5px] text-neutral-400">
                        {FECHA.format(new Date(`${x.fecha}T12:00:00`))}
                      </span>
                    </span>
                  </button>

                  {visto && (
                    <button
                      type="button"
                      onClick={() => alternarVisto(x.id)}
                      title="Quitar la marca de visto"
                      className="flex h-[22px] w-[22px] flex-shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white transition-transform hover:scale-110"
                      style={{
                        backgroundImage:
                          'linear-gradient(105deg,#12201f 0%,#1c3b3a 18%,#2c5c5b 38%,#3f7e7c 50%,#2c5c5b 62%,#1c3b3a 82%,#12201f 100%)',
                        boxShadow:
                          'inset 0 1px 0 rgba(249,229,172,0.34), inset 0 -1px 3px rgba(0,0,0,0.3)',
                      }}
                    >
                      ✓
                    </button>
                  )}
                </li>
              )
            })}
          </ol>
        </>
      ) : (
        <p className="rounded-2xl border border-neutral-200 bg-cream px-7 py-10 text-center text-[13.5px] text-neutral-400">
          Todavía no hay ningún directo publicado.
        </p>
      )}
    </div>
  )
}
