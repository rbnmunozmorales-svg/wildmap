'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { buscarDestinos, destinoCerrado, type Destino } from './destinos'

/**
 * EL BUSCADOR DE WILDMAP.
 *
 * Se abre con la lupa de la barra de arriba, o con cmd+K para quien
 * lo sepa. La lupa está a la vista a propósito: un atajo escondido lo
 * usan los que ya saben, y aquí el que se pierde es justo el que no.
 *
 * No busca dentro de lo que el cliente ha escrito, busca SITIOS. Lo
 * que resuelve no es "dónde dije yo aquello", es "dónde está lo de
 * los contactos", que es lo que de verdad se pregunta la gente.
 */
export function Buscador({
  moduloActual,
  esAdmin,
}: {
  moduloActual: number | null
  esAdmin: boolean
}) {
  const router = useRouter()
  const [abierto, setAbierto] = useState(false)
  const [texto, setTexto] = useState('')
  const [elegido, setElegido] = useState(0)
  const caja = useRef<HTMLInputElement>(null)

  const resultados = useMemo(
    () => buscarDestinos(texto, { moduloActual, esAdmin }),
    [texto, moduloActual, esAdmin],
  )
  // Lo que existe pero todavía no se le ha abierto. Solo se mira
  // cuando no hay nada que ofrecer, que es cuando hace falta explicar.
  const cerrado = useMemo(
    () => (resultados.length ? null : destinoCerrado(texto, { moduloActual, esAdmin })),
    [resultados.length, texto, moduloActual, esAdmin],
  )

  // cmd+K abre, y Escape cierra desde donde sea.
  useEffect(() => {
    function alTeclado(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setAbierto(true)
      }
    }
    window.addEventListener('keydown', alTeclado)
    return () => window.removeEventListener('keydown', alTeclado)
  }, [])

  useEffect(() => {
    if (abierto) {
      setTexto('')
      setElegido(0)
      // El foco va tras pintar, o el navegador no encuentra la caja.
      const t = setTimeout(() => caja.current?.focus(), 30)
      return () => clearTimeout(t)
    }
  }, [abierto])

  useEffect(() => setElegido(0), [texto])

  function ir(d: Destino) {
    setAbierto(false)
    if (d.fuera) window.open(d.ruta, '_blank', 'noopener,noreferrer')
    else router.push(d.ruta)
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto(true)}
        aria-label="Buscar en WildMap"
        title="Buscar  ⌘K"
        className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
      >
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden>
          <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" />
          <path d="M16.5 16.5 21 21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </button>

      {abierto && (
        <div
          className="fixed inset-0 z-[90] flex items-start justify-center bg-neutral-900/35 px-4 pt-[12vh] backdrop-blur-[2px]"
          onClick={() => setAbierto(false)}
        >
          <div
            className="w-full max-w-[560px] overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-neutral-100 px-5 py-4">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden className="flex-shrink-0 text-neutral-400">
                <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" />
                <path d="M16.5 16.5 21 21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
              <input
                ref={caja}
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setAbierto(false)
                  if (e.key === 'ArrowDown') {
                    e.preventDefault()
                    setElegido((n) => Math.min(n + 1, resultados.length - 1))
                  }
                  if (e.key === 'ArrowUp') {
                    e.preventDefault()
                    setElegido((n) => Math.max(n - 1, 0))
                  }
                  if (e.key === 'Enter' && resultados[elegido]) {
                    e.preventDefault()
                    ir(resultados[elegido])
                  }
                }}
                placeholder="¿Qué buscas? Por ejemplo, lista de contactos"
                className="min-w-0 flex-1 border-none bg-transparent text-[15px] text-neutral-900 outline-none placeholder:font-light placeholder:text-neutral-400"
              />
              <kbd className="hidden flex-shrink-0 rounded border border-neutral-200 px-1.5 py-0.5 text-[10px] text-neutral-400 sm:block">
                esc
              </kbd>
            </div>

            {resultados.length > 0 && (
              <ul className="max-h-[52vh] overflow-y-auto py-1.5">
                {resultados.map((d, i) => (
                  <li key={d.ruta}>
                    <button
                      type="button"
                      onMouseEnter={() => setElegido(i)}
                      onClick={() => ir(d)}
                      className={`flex w-full items-baseline gap-3 px-5 py-2.5 text-left transition-colors ${
                        i === elegido ? 'bg-salvaje-faint' : ''
                      }`}
                    >
                      <span className="text-[14px] font-medium text-neutral-900">{d.titulo}</span>
                      <span className="min-w-0 flex-1 truncate text-[12px] font-light text-neutral-400">
                        {d.donde}
                      </span>
                      {d.fuera && <span className="flex-shrink-0 text-[11px] text-neutral-300">↗</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {texto.trim().length >= 2 && resultados.length === 0 && cerrado && (
              <div className="px-6 py-7 text-center">
                <p className="text-[14px] leading-relaxed text-neutral-700">
                  <span className="font-semibold text-salvaje-deep">{cerrado.titulo}</span> está en
                  el módulo {cerrado.modulo}.
                </p>
                <p className="mt-2 text-[13px] font-light leading-relaxed text-neutral-400">
                  Todavía no se te ha abierto. Un módulo se abre entregando el
                  anterior, no esperando.
                </p>
              </div>
            )}

            {texto.trim().length >= 2 && resultados.length === 0 && !cerrado && (
              <p className="px-5 py-7 text-center text-[13.5px] font-light leading-relaxed text-neutral-400">
                No encuentro nada con eso.
                <br />
                Prueba con otras palabras, o díselo a Rubén y lo añadimos.
              </p>
            )}

            {texto.trim().length < 2 && (
              <div className="px-5 py-5">
                <p className="mb-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400">
                  Lo que más se busca
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {['lista de contactos', 'mi página web', 'plan de acción', 'directos', 'mi oferta', 'guion de venta'].map(
                    (s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setTexto(s)}
                        className="rounded-lg border border-neutral-200 px-2.5 py-1.5 text-[12.5px] font-light text-neutral-600 transition-colors hover:border-salvaje hover:text-salvaje-deep"
                      >
                        {s}
                      </button>
                    ),
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}
