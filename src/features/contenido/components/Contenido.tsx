'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { marcarPublicado, guardarTema } from '../acciones'
import { FORMAS, SEMANAS, nombreDia, type PiezaViva } from '../plan'

const CORTA = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' })
const fecha = (f: string | null) => (f ? CORTA.format(new Date(f + 'T00:00:00')) : null)

/**
 * TU SISTEMA DE CONTENIDO.
 *
 * Tres reels a la semana, siempre los mismos días y con las mismas
 * tres formas. Lo único que cambia es el tema de la semana.
 *
 * Aquí no se genera nada: se le da el tema y él hace el reel. Un
 * guion escrito por una máquina se nota, y encima le quita lo único
 * que no se puede copiar, que es su forma de contarlo.
 */
export function Contenido({
  evento,
  nombre,
  piezas,
}: {
  evento: string | null
  nombre: string
  piezas: PiezaViva[]
}) {
  const [lista, setLista] = useState(piezas)
  const [abierta, setAbierta] = useState<string | null>(null)
  const [, empezar] = useTransition()

  const publicados = lista.filter((p) => p.publicado).length

  const alternar = (id: string, ahora: boolean) => {
    setLista(lista.map((p) => (p.id === id ? { ...p, publicado: !ahora } : p)))
    empezar(async () => {
      await marcarPublicado(id, !ahora)
    })
  }

  if (!evento) {
    return (
      <div className="mx-auto max-w-[560px] px-5 py-20 text-center">
        <h1 className="text-[26px] font-bold leading-[1.2] tracking-[-0.02em] text-neutral-900">
          Tu contenido sale de tu fecha
        </h1>
        <p className="mx-auto mt-4 max-w-[42ch] text-[14px] leading-[1.7] text-neutral-500">
          Las quince piezas se colocan solas contando hacia atrás desde el día
          de tu evento. Ponle fecha y aparecen con su día puesto.
        </p>
        <Link
          href="/mi-lanzamiento/evento"
          className="bg-metal-verde mt-7 inline-block rounded-lg px-6 py-3 text-[13px] font-bold text-white"
        >
          Ir a Evento →
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-[860px] px-5 py-6 sm:px-10 sm:py-10">
      <header className="mb-7">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          Bloque 7 · Captación
        </p>
        <h1 className="mt-2.5 text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-neutral-900">
          Contenido orgánico
        </h1>
        <p className="mt-2.5 max-w-xl text-[14px] leading-[1.7] text-neutral-500">
          Quince reels para llenar {nombre}. Nosotros te damos el tema, tú lo
          cuentas a tu manera. <b className="text-neutral-700">{publicados} de 15</b>{' '}
          publicados.
        </p>
      </header>

      {SEMANAS.map((s) => {
        const suyas = lista.filter((p) => p.semana === s.semana)
        return (
          <section key={s.semana} className="mb-8">
            <div className="mb-3 flex flex-wrap items-baseline gap-3">
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-400">
                {s.semana < 0 ? `${Math.abs(s.semana)} semanas antes` : 'La semana de después'}
              </span>
              <h2 className="text-[17px] font-bold tracking-[-0.015em] text-neutral-900">
                {s.nombre}
              </h2>
              <p className="text-[12.5px] text-neutral-400">{s.proposito}</p>
            </div>

            <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
              {suyas.map((p) => (
                <div key={p.id} className="border-t border-neutral-200 first:border-t-0">
                  <div className="flex items-center gap-4 px-5 py-4 sm:px-6">
                    <button
                      type="button"
                      onClick={() => alternar(p.id, p.publicado)}
                      title={p.publicado ? 'Quitar la marca' : 'Marcar como publicado'}
                      className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border text-[11px] font-bold transition-colors ${
                        p.publicado
                          ? 'border-transparent bg-salvaje-deep text-white'
                          : 'border-neutral-300 text-transparent hover:border-neutral-400'
                      }`}
                    >
                      ✓
                    </button>

                    <button
                      type="button"
                      onClick={() => setAbierta(abierta === p.id ? null : p.id)}
                      className="flex min-w-0 flex-1 items-center gap-4 text-left"
                    >
                      <div className="min-w-0 flex-1">
                        <p
                          className={`truncate text-[14.5px] leading-[1.35] ${
                            p.publicado
                              ? 'text-neutral-400 line-through'
                              : 'font-semibold text-neutral-900'
                          }`}
                        >
                          {p.suyo || p.tema}
                        </p>
                        <p className="mt-1 flex items-center gap-2 text-[11.5px] text-neutral-400">
                          <span
                            className="font-bold"
                            style={{ color: FORMAS[p.forma].color }}
                          >
                            {FORMAS[p.forma].texto}
                          </span>
                          <span className="text-neutral-300">·</span>
                          <span className="capitalize">{nombreDia(p.dia)}</span>
                          {p.fecha && (
                            <>
                              <span className="text-neutral-300">·</span>
                              <span>{fecha(p.fecha)}</span>
                            </>
                          )}
                        </p>
                      </div>
                      <span
                        aria-hidden
                        className={`shrink-0 text-[11px] text-neutral-300 transition-transform ${
                          abierta === p.id ? 'rotate-90' : ''
                        }`}
                      >
                        ›
                      </span>
                    </button>
                  </div>

                  {abierta === p.id && (
                    <div className="border-t border-neutral-200 bg-cream px-5 py-5 sm:px-6">
                      <p className="text-[13px] leading-[1.65] text-neutral-600">
                        <b className="text-neutral-900">Qué hace esta pieza.</b>{' '}
                        {p.porQue}
                      </p>
                      <label className="mt-4 block">
                        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-400">
                          Tu tema, si prefieres el tuyo
                        </span>
                        <input
                          defaultValue={p.suyo ?? ''}
                          placeholder={p.tema}
                          onBlur={(e) =>
                            empezar(async () => {
                              await guardarTema(p.id, e.target.value)
                            })
                          }
                          className="mt-2 w-full rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[13.5px] text-neutral-900 outline-none focus:border-salvaje focus:bg-white"
                        />
                      </label>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}
