'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'

export interface Seccion {
  id: string
  /** El número del paso, si la hoja los lleva. */
  numero?: number
  titulo: string
  /** Qué tiene que conseguir. */
  objetivo: string
  /** Lo que hay que dejar respondido. */
  claves: string[]
  /** El aviso de lo que NO hay que hacer. */
  cuidado?: string
  marcador?: string
}

/**
 * UNA HOJA DE TRABAJO.
 *
 * Las dos pantallas nuevas de Marca tienen la misma forma: unas
 * secciones, cada una con su objetivo, sus claves y una caja para
 * escribir. Un solo componente para las dos, y para las que vengan.
 *
 * Se guarda al salir de cada caja, no con un botón al final. Media
 * hora de escritura perdida por cerrar una pestaña no se recupera con
 * una disculpa.
 */
export function Hoja({
  bloque,
  titulo,
  entradilla,
  secciones,
  inicial,
  alGuardar,
  volver,
  aviso,
  pie,
}: {
  bloque: string
  titulo: string
  entradilla: string
  secciones: Seccion[]
  inicial: Record<string, string>
  alGuardar: (clave: string, texto: string) => Promise<{ ok: boolean; error?: string }>
  volver?: { texto: string; ruta: string }
  /** Lo que hay que leer ANTES de ponerse a escribir. */
  aviso?: { titulo: string; puntos: string[] }
  /** Lo que va después de las secciones. */
  pie?: React.ReactNode
}) {
  const [v, setV] = useState<Record<string, string>>(inicial)
  const [estado, setEstado] = useState<string | null>(null)
  const [, empezar] = useTransition()

  const guardar = (clave: string) =>
    empezar(async () => {
      const r = await alGuardar(clave, v[clave] ?? '')
      setEstado(r.ok ? 'Guardado' : (r.error ?? 'No se pudo guardar'))
      setTimeout(() => setEstado(null), 1800)
    })

  const hechas = secciones.filter((s) => (v[s.id] ?? '').trim().length > 30).length

  return (
    <div className="mx-auto max-w-[860px] px-5 py-6 sm:px-10 sm:py-10">
      <header className="mb-7">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          {bloque}
        </p>
        <h1 className="mt-2.5 text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-neutral-900">
          {titulo}
        </h1>
        <p className="mt-2.5 text-[14px] leading-[1.7] text-neutral-500">
          {entradilla}
        </p>
        <p className="mt-4 text-[12px] font-semibold text-neutral-400">
          {hechas} de {secciones.length} escritas
        </p>
      </header>

      {aviso && (
        <section className="mb-6 rounded-2xl border border-salvaje-pale bg-cream px-6 py-6">
          <p className="text-[13px] font-bold text-neutral-900">{aviso.titulo}</p>
          <ul className="mt-3 grid gap-2">
            {aviso.puntos.map((x) => (
              <li
                key={x}
                className="flex items-start gap-2.5 text-[13.5px] leading-[1.65] text-neutral-700"
              >
                <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-salvaje" />
                {x}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-5">
        {secciones.map((s) => {
          const escrita = (v[s.id] ?? '').trim().length > 30
          return (
            <section
              key={s.id}
              className={`rounded-2xl border bg-white px-6 py-6 transition-colors ${
                escrita ? 'border-salvaje-pale' : 'border-neutral-200'
              }`}
            >
              <div className="flex items-baseline gap-3">
                {s.numero !== undefined && (
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-[11.5px] font-bold text-neutral-500">
                    {s.numero}
                  </span>
                )}
                <h2 className="text-[17px] font-bold tracking-[-0.015em] text-neutral-900">
                  {s.titulo}
                </h2>
              </div>

              <p className="mt-2.5 text-[13.5px] leading-[1.7] text-neutral-600">
                {s.objetivo}
              </p>

              <ul className="mt-3.5 grid gap-1.5">
                {s.claves.map((c) => (
                  <li
                    key={c}
                    className="flex items-start gap-2.5 text-[12.5px] leading-[1.6] text-neutral-500"
                  >
                    <span className="mt-[8px] h-1 w-1 shrink-0 rounded-full bg-neutral-300" />
                    {c}
                  </li>
                ))}
              </ul>

              {s.cuidado && (
                <p className="mt-3.5 rounded-lg bg-neutral-50 px-4 py-3 text-[12.5px] leading-[1.6] text-neutral-500">
                  {s.cuidado}
                </p>
              )}

              {s.marcador && (
                <p className="mt-3.5 text-[12px] leading-[1.55] text-neutral-400">
                  {s.marcador}
                </p>
              )}

              <textarea
                rows={6}
                value={v[s.id] ?? ''}
                onChange={(e) => setV({ ...v, [s.id]: e.target.value })}
                onBlur={() => guardar(s.id)}
                placeholder="Escribe aquí, con tus palabras."
                className="mt-4 w-full resize-y rounded-lg border border-neutral-200 bg-off-white px-4 py-3 text-[14px] leading-[1.75] text-neutral-900 outline-none transition-colors placeholder:text-neutral-400 focus:border-salvaje focus:bg-cream"
              />
            </section>
          )
        })}
      </div>

      {pie}

      <div className="mt-8 flex flex-wrap items-center gap-4">
        <Link
          href="/camino"
          prefetch
          className="text-[12.5px] font-semibold text-salvaje transition-colors hover:text-salvaje-deep"
        >
          ← Volver a tu camino
        </Link>
        {volver && (
          <Link
            href={volver.ruta}
            prefetch
            className="bg-salvaje-deep ml-auto inline-flex items-center gap-2.5 rounded-lg px-6 py-3 text-[13px] font-bold text-white"
          >
            {volver.texto}
            <span aria-hidden className="text-[11px] opacity-60">
              →
            </span>
          </Link>
        )}
        <span className="text-[12px] text-neutral-400">{estado ?? 'Se guarda solo'}</span>
      </div>
    </div>
  )
}
