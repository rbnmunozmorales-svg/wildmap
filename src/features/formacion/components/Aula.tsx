'use client'

import { useEffect, useState } from 'react'
import type { Leccion } from '../modulos'

const ORO = 'linear-gradient(135deg,#8B6215 0%,#C79B4A 35%,#F4D47F 55%,#A67A2C 100%)'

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
  const [sonando, setSonando] = useState(false)
  const [vistas, setVistas] = useState<number[]>([])

  const CLAVE = `formacion-${moduloId}`

  // Se recuerda por dónde iba. De momento en el navegador: guardarlo
  // por cuenta pide una tabla, y esa decisión es de Rubén.
  useEffect(() => {
    try {
      const g = JSON.parse(localStorage.getItem(CLAVE) || '{}')
      if (typeof g.actual === 'number' && g.actual < lecciones.length) setActual(g.actual)
      if (Array.isArray(g.vistas)) setVistas(g.vistas)
    } catch {}
  }, [CLAVE, lecciones.length])

  const guardar = (a: number, v: number[]) => {
    try {
      localStorage.setItem(CLAVE, JSON.stringify({ actual: a, vistas: v }))
    } catch {}
  }

  const ir = (i: number) => {
    setActual(i)
    setSonando(false)
    guardar(i, vistas)
  }

  const reproducir = () => {
    setSonando(true)
    const v = vistas.includes(actual) ? vistas : [...vistas, actual]
    setVistas(v)
    guardar(actual, v)
  }

  const l = lecciones[actual]
  if (!l) return null

  return (
    <div>
      <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-900">
        <div className="relative w-full" style={{ paddingTop: '56.25%' }}>
          {sonando && l.youtube ? (
            <iframe
              className="absolute inset-0 h-full w-full"
              src={`https://www.youtube-nocookie.com/embed/${l.youtube}?autoplay=1&rel=0&modestbranding=1`}
              title={l.titulo}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <button
              type="button"
              onClick={l.youtube ? reproducir : undefined}
              disabled={!l.youtube}
              className="group absolute inset-0 flex flex-col items-center justify-center gap-5 disabled:cursor-default"
              style={
                l.youtube
                  ? {
                      backgroundImage: `url(https://i.ytimg.com/vi/${l.youtube}/hqdefault.jpg)`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                    }
                  : undefined
              }
            >
              {l.youtube && (
                <span
                  aria-hidden
                  className="absolute inset-0 bg-black/45 transition-colors group-hover:bg-black/25"
                />
              )}
              <span
                aria-hidden
                className="relative flex h-[62px] w-[62px] items-center justify-center rounded-full pl-[3px] text-[17px] transition-transform group-hover:scale-105"
                style={
                  l.youtube
                    ? { backgroundImage: ORO, color: '#0E0E10' }
                    : {
                        border: '1px solid rgba(255,255,255,0.16)',
                        color: 'rgba(255,255,255,0.28)',
                      }
                }
              >
                ▶
              </span>
              {!l.youtube && (
                <span className="relative text-[12.5px] text-white/40">
                  Esta clase todavía no está enlazada
                </span>
              )}
            </button>
          )}
        </div>
      </div>

      <div className="mt-5">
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
            un enlace. Va debajo del texto, que es donde se explica. */}
        {l.recurso && (
          <a
            href={l.recurso.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex items-center gap-2.5 rounded-lg border border-nivel-marca-light bg-nivel-marca-faint px-5 py-3 text-[13px] font-bold text-nivel-marca-deep transition-colors hover:bg-nivel-marca-light/25"
          >
            {l.recurso.texto}
            <span aria-hidden className="text-[11px] opacity-60">
              ↗
            </span>
          </a>
        )}
      </div>

      <ol className="mt-7 overflow-hidden rounded-2xl border border-neutral-200 bg-cream">
        {lecciones.map((x, i) => {
          const viva = i === actual
          const vista = vistas.includes(i)
          return (
            <li key={x.titulo} className="border-t border-neutral-200 first:border-t-0">
              <button
                type="button"
                onClick={() => ir(i)}
                className={`flex w-full items-center gap-4 px-7 py-4 text-left transition-colors ${
                  viva ? 'bg-nivel-marca-faint' : 'hover:bg-neutral-50'
                }`}
              >
                <span
                  className={`flex h-[26px] w-[26px] flex-shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                    vista
                      ? 'bg-salvaje text-white'
                      : viva
                        ? 'bg-nivel-marca text-white'
                        : 'border border-neutral-300 text-neutral-400'
                  }`}
                >
                  {vista ? '✓' : i + 1}
                </span>
                <span
                  className={`flex-1 text-[14px] ${
                    viva ? 'font-bold text-neutral-900' : 'text-neutral-700'
                  }`}
                >
                  {x.titulo}
                </span>
                {viva && (
                  <span className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-nivel-marca-deep">
                    viendo
                  </span>
                )}
                {!x.youtube && !viva && (
                  <span className="text-[10.5px] text-neutral-300">sin enlazar</span>
                )}
              </button>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
