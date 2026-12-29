'use client'

import { useEffect, useState } from 'react'
import type { Leccion } from '../modulos'
import Link from 'next/link'


/**
 * EL AULA · un reproductor, no seis.
 *
 * Antes se apilaba una incrustación por clase. Cada una carga cerca de
 * un mega de código de YouTube, así que seis clases eran seis megas
 * antes de ver nada. Y además trataba todas igual: al abrir el módulo
 * hay UNA clase que te toca, no seis.
 *
 * Y no se carga YouTube hasta que pulsas: primero la miniatura con su
 * botón, y el reproductor se monta al hacer clic. Quien solo viene a
 * ver qué clases hay no paga ese peaje.
 */
export function Aula({
  moduloId,
  lecciones,
}: {
  moduloId: string
  lecciones: Leccion[]
}) {
  const [actual, setActual] = useState(0)
  const [vistas, setVistas] = useState<number[]>([])

  const CLAVE = `formacion-${moduloId}`

  // Se recuerda por dónde iba. De momento en el navegador: guardarlo
  // por cuenta pide una tabla, y esa decisión es de Rubén.
  useEffect(() => {
    try {
      const g = JSON.parse(localStorage.getItem(CLAVE) || '{}')
      if (typeof g.actual === 'number' && g.actual < lecciones.length) setActual(g.actual)
      if (Array.isArray(g.vistas)) {
        // Una clase sin vídeo no se puede haber visto. Antes se
        // marcaba sola al abrirla, así que hay marcas viejas puestas
        // sobre clases que ni siquiera existen todavía: se limpian.
        const limpias = (g.vistas as number[]).filter((i) => lecciones[i]?.youtube)
        setVistas(limpias)
        if (limpias.length !== g.vistas.length) {
          try {
            localStorage.setItem(
              CLAVE,
              JSON.stringify({ actual: g.actual ?? 0, vistas: limpias }),
            )
          } catch {}
        }
      }
    } catch {}
  }, [CLAVE, lecciones])

  const guardar = (a: number, v: number[]) => {
    try {
      localStorage.setItem(CLAVE, JSON.stringify({ actual: a, vistas: v }))
    } catch {}
  }

  // Abrir una clase SOLO la selecciona. Marcarla como vista es un acto
  // aparte, con su botón.
  //
  // Antes se marcaba al abrirla, y al ir pinchando por la lista para
  // ver de qué iba cada una se quedaban todas con su check puesto. Un
  // progreso que se marca solo no informa de nada.
  const ir = (i: number) => {
    setActual(i)
    guardar(i, vistas)
  }

  /**
   * Marca la clase como vista, o la desmarca.
   *
   * Al marcarla salta a la siguiente sin verla: acabas un vídeo, pulsas
   * y ya está cargado el siguiente. Buscarlo a mano en una lista de
   * veintiuna es donde se pierde el ritmo.
   */
  const alternarVista = (i: number) => {
    if (!lecciones[i]?.youtube) return
    const v = vistas.includes(i) ? vistas.filter((x) => x !== i) : [...vistas, i]
    setVistas(v)
    const siguiente = !vistas.includes(i) && i + 1 < lecciones.length ? i + 1 : actual
    setActual(siguiente)
    guardar(siguiente, v)
  }

  const l = lecciones[actual]
  if (!l) return null

  return (
    <div>
      {/* EL VÍDEO.
          Cargado de entrada, sin portada propia: así el primer clic ya
          es el que reproduce. Con portada hacían falta dos, porque
          Safari no deja que un vídeo con sonido arranque solo.

          `cc_load_policy=0` apaga los subtítulos. Sin él, YouTube los
          enciende si la cuenta de quien mira los tiene puestos.

          La franja de arriba tapa el título y el canal, que YouTube ya
          no deja quitar con parámetros. Deja libre toda la zona de
          controles, así que no estorba a nadie. */}
      <div className="ac-pantalla overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-900">
        <div className="relative w-full" style={{ paddingTop: '56.25%' }}>
          {l.youtube ? (
            <>
              <iframe
                key={l.youtube}
                className="ac-funde absolute inset-0 h-full w-full"
                src={`https://www.youtube-nocookie.com/embed/${l.youtube}?rel=0&modestbranding=1&iv_load_policy=3&cc_load_policy=0&color=white&playsinline=1`}
                title={l.titulo}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
              />
              <span
                aria-hidden
                className="pointer-events-none absolute inset-x-0 top-0 h-[13%]"
              />
            </>
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
              <span
                aria-hidden
                className="flex h-[62px] w-[62px] items-center justify-center rounded-full pl-[3px] text-[17px]"
                style={{
                  border: '1px solid rgba(255,255,255,0.16)',
                  color: 'rgba(255,255,255,0.28)',
                }}
              >
                ▶
              </span>
              <span className="text-[12.5px] text-white/40">
                Esta clase todavía no está enlazada
              </span>
            </div>
          )}
        </div>
      </div>

      {/* EL BOTÓN DE VISTO.
          Va debajo del vídeo porque es lo que se pulsa al terminarlo.
          Y se puede desmarcar: la gente se equivoca, y un progreso que
          no se puede corregir deja de ser fiable y se abandona.

          En una clase sin enlazar sale igual, pero apagado. Antes
          desaparecía, y un botón que falta se lee como un fallo; uno
          apagado con su motivo se lee como una espera. */}
      {(
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <button
            type="button"
            disabled={!l.youtube}
            onClick={() => alternarVista(actual)}
            className={`inline-flex items-center gap-2.5 rounded-lg px-6 py-3 text-[13px] font-bold transition-colors ${
              !l.youtube
                ? 'cursor-not-allowed border border-neutral-200 bg-neutral-50 text-neutral-300'
                : vistas.includes(actual)
                  ? 'border border-neutral-200 bg-off-white text-neutral-600 hover:border-neutral-300'
                  : 'bg-salvaje-deep text-white'
            }`}
          >
            {vistas.includes(actual) ? (
              <>Marcada como vista · quitar</>
            ) : (
              <>
                <span aria-hidden className="text-[12px]">
                  ✓
                </span>
                Marcar como vista
              </>
            )}
          </button>
          <span className="text-[11.5px] text-neutral-400">
            {!l.youtube
              ? 'Se activa cuando la clase esté enlazada'
              : `${vistas.length} de ${lecciones.length} vistas`}
          </span>
        </div>
      )}

      <div key={actual} className="ac-cambia mt-7">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-400">
          Clase {actual + 1} de {lecciones.length}
        </p>
        <h2 className="mt-1.5 text-[21px] font-bold tracking-[-0.015em] text-neutral-900">
          {l.titulo}
        </h2>
        {/* Lo que va debajo del vídeo. Varios párrafos si hacen falta:
            se separan con saltos de línea y se pintan con su aire. */}
        {l.texto && (
          <div className="mt-4 max-w-2xl space-y-3">
            {l.texto
              .split(/\n{2,}|\n/)
              .map((p) => p.trim())
              .filter(Boolean)
              .map((p) => (
                <p key={p} className="text-[14px] leading-[1.75] text-neutral-700">
                  {p}
                </p>
              ))}
          </div>
        )}

        {/* Cuando la clase entrega algo: una plantilla, un documento,
            un enlace. Va debajo del texto, que es donde se explica.
            En oro macizo, con el mismo cuerpo y la misma curva que el
            botón verde de abajo. En la casa solo hay dos botones, el
            verde y el oro, y los dos son de metal. */}
        {l.recurso && (
          <a
            href={l.recurso.url}
            target="_blank"
            rel="noopener noreferrer"
            // Un archivo del propio dominio se descarga en lugar de
            // abrirse en una pestaña: el PDF viaja al escritorio del
            // cliente, no se queda flotando en el navegador.
            {...(l.recurso.url.startsWith('/') ? { download: '' } : {})}
            className="bg-metal-oro mt-5 inline-flex items-center gap-2.5 rounded-lg px-6 py-3 text-[13px] font-bold"
          >
            {l.recurso.texto}
            <span aria-hidden className="text-[11px] opacity-60">
              ↗
            </span>
          </a>
        )}

        {/* LO QUE VA DESPUÉS DEL RECURSO.
            Aquí y no arriba con el resto del texto: esto se lee cuando
            ya tienes las preguntas descargadas, no antes. */}
        {l.despues && (
          <div className="mt-6 max-w-2xl border-t border-neutral-200 pt-6">
            <p className="text-[14px] leading-[1.75] text-neutral-700">
              {l.despues.texto}
            </p>
            {l.despues.enlace && (
              <a
                href={l.despues.enlace.url}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-metal-verde mt-4 inline-flex items-center gap-2.5 rounded-lg px-6 py-3 text-[13px] font-bold text-white"
              >
                {l.despues.enlace.texto}
                <span aria-hidden className="text-[11px] opacity-60">
                  ↗
                </span>
              </a>
            )}
          </div>
        )}

        {/* El botón de HACER lo que la clase acaba de explicar.
            Va en el verde de la casa y no en el oro del recurso: uno
            saca de aquí a descargar algo, este lleva a trabajar. */}
        {l.accion && (
          <Link
            href={l.accion.ruta}
            prefetch
            className="mt-5 inline-flex items-center gap-2.5 rounded-lg bg-salvaje-deep px-6 py-3 text-[13px] font-bold text-white"
          >
            {l.accion.texto}
            <span aria-hidden className="text-[11px] opacity-60">
              →
            </span>
          </Link>
        )}
      </div>

      <ol className="ac-lista mt-7 overflow-hidden rounded-2xl border border-neutral-200 bg-cream">
        {lecciones.map((x, i) => {
          const viva = i === actual
          const vista = vistas.includes(i)
          return (
            <li
              key={x.titulo}
              className={`flex items-center gap-4 border-t border-neutral-200 px-7 py-4 first:border-t-0 transition-colors ${
                viva ? 'bg-nivel-marca-faint' : 'hover:bg-neutral-50'
              }`}
            >
              <button
                type="button"
                onClick={() => ir(i)}
                className="flex flex-1 items-center gap-4 text-left"
              >
                {/* El rojo de grabando manda sobre el estado. Una
                    sesión en directo lo es siempre, la estés viendo o
                    no, y así se distingue de un vídeo de la academia
                    sin tener que leer el título. */}
                <span
                  className={`flex h-[26px] w-[26px] flex-shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                    x.directo
                      ? 'bg-metal-rojo text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),inset_0_-1px_3px_rgba(0,0,0,0.3)]'
                      : viva
                        ? 'bg-nivel-marca text-white'
                        : 'border border-neutral-300 text-neutral-400'
                  }`}
                >
                  {i + 1}
                </span>
                <span
                  className={`flex-1 text-[14px] ${
                    viva ? 'font-bold text-neutral-900' : 'text-neutral-700'
                  }`}
                >
                  {x.titulo}
                </span>

              </button>

              {/* El progreso vive en su propia columna, a la derecha, y
                  se pulsa para ponerlo y para quitarlo. Antes solo se
                  podía quitar desde el botón de arriba, así que un
                  check puesto por error se quedaba puesto. */}
              {vista ? (
                <button
                  type="button"
                  onClick={() => alternarVista(i)}
                  title="Quitar la marca de vista"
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
              ) : viva ? (
                <span className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-nivel-marca-deep">
                  viendo
                </span>
              ) : !x.youtube ? (
                <span className="text-[10.5px] text-neutral-300">sin enlazar</span>
              ) : null}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
