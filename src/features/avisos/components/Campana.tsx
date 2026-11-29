'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { idModuloDe } from '@/features/formacion/modulos'
import { marcarRespondida, responderDuda } from '../acciones'
import type { Aviso } from '../servicio'

const CUANDO = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' })

/**
 * LA CAMPANA.
 *
 * Vive arriba, junto a Salir, y se ve desde cualquier pantalla. El
 * punto rojo solo aparece cuando hay algo: una campana que siempre
 * tiene aviso deja de mirarse a la semana.
 */
export function Campana({ avisos, esAdmin }: { avisos: Aviso[]; esAdmin: boolean }) {
  const [abierta, setAbierta] = useState(false)
  /** Qué duda se está contestando, y lo que se lleva escrito. */
  const [contestando, setContestando] = useState<string | null>(null)
  const [texto, setTexto] = useState('')
  const [, empezar] = useTransition()

  const hay = avisos.length > 0

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setAbierta(!abierta)}
        aria-label={hay ? `${avisos.length} avisos` : 'Sin avisos'}
        className="relative flex h-9 w-9 items-center justify-center rounded-lg text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
      >
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M18 8.4a6 6 0 1 0-12 0c0 6-2.4 7.2-2.4 7.2h16.8S18 14.4 18 8.4Z"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M13.7 19.2a2 2 0 0 1-3.4 0"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
        {hay && (
          <span
            aria-hidden
            className="bg-rojo-tinta absolute right-1.5 top-1.5 h-[7px] w-[7px] rounded-full ring-2 ring-white"
          />
        )}
      </button>

      {abierta && (
        <>
          {/* Se cierra al pulsar fuera. Sin esto hay que volver al
              icono exacto, que es justo lo que nadie hace. */}
          <button
            type="button"
            aria-hidden
            tabIndex={-1}
            onClick={() => setAbierta(false)}
            className="fixed inset-0 z-40 cursor-default"
          />
          <div className="absolute right-0 top-11 z-50 max-h-[70vh] w-[380px] overflow-y-auto rounded-xl border border-neutral-200 bg-white shadow-lg">
            <p className="border-b border-neutral-100 px-4 py-3 text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-400">
              {hay ? `${avisos.length} sin resolver` : 'Nada pendiente'}
            </p>

            {!hay && (
              <p className="px-4 py-6 text-center text-[13px] text-neutral-400">
                Cuando alguien te escriba una duda, aparece aquí.
              </p>
            )}

            {avisos.map((a) => (
              <div key={a.id} className="border-b border-neutral-100 px-4 py-3 last:border-0">
                {/* PULSAR EL MENSAJE LO ABRE ENTERO.
                    Antes esto era siempre un enlace a /camino, y para
                    Rubén eso no llevaba a ninguna parte: la duda está
                    en el camino de quien la escribió, no en el suyo.
                    Pulsaba y no pasaba nada. Ahora, si hay destino se
                    va al destino; y si no, el mensaje se despliega
                    entero con el recuadro para contestar debajo. */}
                {a.ruta ? (
                  <Link
                    href={a.ruta}
                    prefetch
                    onClick={() => setAbierta(false)}
                    className="block text-[13px] leading-[1.6] text-neutral-800 hover:text-salvaje-deep"
                  >
                    {a.texto}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const abrir = contestando !== a.id
                      setContestando(abrir ? a.id : null)
                      if (abrir) setTexto('')
                    }}
                    className="block w-full text-left"
                  >
                    <span className="block text-[12.5px] font-bold text-neutral-900">
                      {a.texto}
                    </span>
                    <span
                      className={`mt-1 block whitespace-pre-line text-[13px] leading-[1.6] text-neutral-600 ${
                        contestando === a.id ? '' : 'line-clamp-2'
                      }`}
                    >
                      {a.completo}
                    </span>
                  </button>
                )}
                <div className="mt-1.5 flex items-center gap-3">
                  <span className="text-[11px] text-neutral-400">
                    {CUANDO.format(new Date(a.cuando))}
                  </span>
                  {/* El módulo que estaba viendo cuando preguntó. Es
                      el contexto que falta para contestar bien. */}
                  {a.bloque && idModuloDe(a.bloque) && (
                    <Link
                      href={`/formacion/${idModuloDe(a.bloque)}`}
                      prefetch={false}
                      onClick={() => setAbierta(false)}
                      className="text-[11px] text-neutral-400 underline-offset-2 hover:text-neutral-700 hover:underline"
                    >
                      Ver el módulo
                    </Link>
                  )}
                  {esAdmin && a.duda && (
                    <button
                      type="button"
                      onClick={() => {
                        setContestando(contestando === a.id ? null : a.id)
                        setTexto('')
                      }}
                      className="text-[11px] font-semibold text-salvaje hover:text-salvaje-deep"
                    >
                      {contestando === a.id ? 'Cerrar' : 'Contestar'}
                    </button>
                  )}
                  {esAdmin && (
                    <button
                      type="button"
                      onClick={() => empezar(async () => void (await marcarRespondida(a.id)))}
                      className="text-[11px] text-neutral-400 hover:text-neutral-700"
                      title="Quita el aviso sin escribir nada. Para cuando la has contestado en la mentoría."
                    >
                      Ya contestada
                    </button>
                  )}
                </div>

                {/* LA RESPUESTA, AQUÍ MISMO.
                    No hace falta ir a ningún sitio: la duda llega, se
                    lee y se contesta en el mismo gesto. Lo que se
                    escriba lo verá esa persona en su camino, debajo de
                    lo que preguntó. */}
                {esAdmin && contestando === a.id && (
                  <div className="mt-2.5">
                    <textarea
                      value={texto}
                      onChange={(e) => setTexto(e.target.value)}
                      rows={4}
                      autoFocus
                      placeholder="Tu respuesta. La verá en su camino, en ese módulo."
                      className="w-full resize-y rounded-lg border border-neutral-200 bg-off-white px-3 py-2 text-[12.5px] leading-[1.6] text-neutral-900 outline-none focus:border-salvaje focus:bg-white"
                    />
                    <button
                      type="button"
                      disabled={!texto.trim()}
                      onClick={() =>
                        empezar(async () => {
                          const r = await responderDuda(a.id, texto)
                          if (r.ok) {
                            setContestando(null)
                            setTexto('')
                          }
                        })
                      }
                      className="mt-2 w-full rounded-lg bg-salvaje-deep px-4 py-2 text-[12px] font-bold text-white disabled:opacity-40"
                    >
                      Enviar la respuesta
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
