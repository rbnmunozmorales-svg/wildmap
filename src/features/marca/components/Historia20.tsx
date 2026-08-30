'use client'

import { useState, useTransition } from 'react'
import { conectarHistoria } from '../actions'
import { PUNTOS_20, PUENTE } from '../historia'
import { Caja, Campo } from './piezas'

/**
 * LA TEORÍA DEL 20% · cinco preguntas en vez de un folio en blanco.
 *
 * Delante de un recuadro que dice "cuéntame tu historia", la gente
 * escribe un currículum. Delante de "¿cuándo dijiste no puedo más?",
 * escribe una escena. La pregunta hace el trabajo, no el campo.
 *
 * Cada punto lleva escrito QUÉ HACE en la cabeza de quien lee, para
 * que el alumno entienda por qué se le pregunta eso y no otra cosa.
 */
export function Historia20({
  launchId,
  veinte,
  puente,
  conectada,
  alCambiarPunto,
  alCambiarPuente,
  alConectar,
}: {
  launchId: string
  veinte: string[]
  puente: string
  conectada: string
  alCambiarPunto: (i: number, v: string) => void
  alCambiarPuente: (v: string) => void
  alConectar: (texto: string) => void
}) {
  const [pendiente, empezar] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [propuesta, setPropuesta] = useState<string | null>(null)

  const contestados = veinte.filter((v) => v?.trim()).length

  const conectar = () =>
    empezar(async () => {
      setError(null)
      setPropuesta(null)
      const r = await conectarHistoria(launchId, veinte, puente)
      if (r.ok && r.texto) setPropuesta(r.texto)
      else setError(r.error ?? 'No se ha podido conectar')
    })

  return (
    <>
      <Caja
        titulo="Tu historia · la teoría del 20%"
        apoyo="No es contar toda tu vida. Es el 20% de tu historia que conecta con lo que tu cliente está viviendo hoy, lo que necesita y lo que quiere. Cinco momentos que generen conexión y autoridad."
      >
        {/* El arco entero de un vistazo, antes de empezar a escribir.
            Ver los cinco nombres seguidos hace entender que esto es un
            recorrido y no cinco preguntas sueltas. */}
        <ol className="mb-9 flex flex-wrap items-center gap-x-2.5 gap-y-2 border-b border-neutral-200 pb-7">
          {PUNTOS_20.map((p, i) => (
            <li key={p.clave} className="flex items-center gap-2.5">
              <span className="text-[12.5px] font-bold text-neutral-900">
                <span className="mr-1.5 text-[10px] font-bold text-neutral-400">
                  {p.numero}
                </span>
                {p.titulo}
              </span>
              {i < PUNTOS_20.length - 1 && (
                <span aria-hidden className="text-[11px] text-neutral-300">
                  →
                </span>
              )}
            </li>
          ))}
        </ol>

        <div className="space-y-8">
          {PUNTOS_20.map((p, i) => (
            <div key={p.clave}>
              <div className="flex items-baseline gap-2.5">
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-400">
                  {p.numero}
                </span>
                <span className="text-[13px] font-bold text-neutral-900">
                  {p.titulo}
                </span>
              </div>
              <div className="mt-2.5">
                <Campo
                  etiqueta={p.pregunta}
                  ayuda={p.ayuda}
                  valor={veinte[i] ?? ''}
                  alCambiar={(v) => alCambiarPunto(i, v)}
                  filas={3}
                />
              </div>
              <details className="mt-2.5 rounded-lg border border-neutral-200 bg-off-white px-4 py-2.5">
                <summary className="cursor-pointer text-[11.5px] font-semibold text-salvaje">
                  Ver un ejemplo
                </summary>
                <p className="mt-2.5 text-[12.5px] leading-[1.7] text-neutral-600">
                  {p.ejemplo}
                </p>
              </details>
              <p className="mt-2 text-[11px] italic leading-[1.5] text-neutral-400">
                {p.funcion}
              </p>
            </div>
          ))}

          <div className="border-t border-neutral-200 pt-7">
            <span className="text-[13px] font-bold text-neutral-900">
              {PUENTE.titulo}
            </span>
            <div className="mt-2.5">
              <Campo
                etiqueta={PUENTE.pregunta}
                ayuda={PUENTE.ayuda}
                valor={puente}
                alCambiar={alCambiarPuente}
                filas={3}
              />
              <details className="mt-2.5 rounded-lg border border-neutral-200 bg-off-white px-4 py-2.5">
                <summary className="cursor-pointer text-[11.5px] font-semibold text-salvaje">
                  Ver un ejemplo
                </summary>
                <p className="mt-2.5 text-[12.5px] leading-[1.7] text-neutral-600">
                  {PUENTE.ejemplo}
                </p>
              </details>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-neutral-200 pt-6">
          <button
            type="button"
            onClick={conectar}
            disabled={pendiente || contestados < 2}
            className="rounded-lg bg-salvaje-deep px-5 py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-salvaje disabled:opacity-40"
          >
            {pendiente ? 'Conectando…' : '✦ Conectar mi historia'}
          </button>
          <span className="text-[11.5px] text-neutral-500">
            {contestados < 2
              ? 'Contesta al menos dos puntos'
              : `${contestados} de 5 contestados. No hacen falta los cinco.`}
          </span>
          {error && <span className="text-[12px] text-status-red">{error}</span>}
        </div>
      </Caja>

      {/* La propuesta, hasta que la acepta o la descarta. */}
      {propuesta && (
        <section className="rounded-2xl border border-nivel-marca-light/40 bg-nivel-marca-faint px-8 py-7">
          <h2 className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-nivel-marca-deep">
            ✦ Tu historia, conectada
          </h2>
          <p className="mt-5 whitespace-pre-line text-[14.5px] leading-[1.8] text-neutral-900">
            {propuesta}
          </p>
          <p className="mt-4 text-[11.5px] text-neutral-600">
            Tus respuestas no se han tocado. Esto solo se guarda si lo aceptas.
          </p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => {
                alConectar(propuesta)
                setPropuesta(null)
              }}
              className="rounded-lg bg-nivel-marca-deep px-5 py-2.5 text-[13px] font-bold text-white transition-opacity hover:opacity-90"
            >
              Quedármela
            </button>
            <button
              type="button"
              onClick={() => setPropuesta(null)}
              className="rounded-lg border border-neutral-300 bg-white px-5 py-2.5 text-[13px] font-semibold text-neutral-700 transition-colors hover:bg-neutral-50"
            >
              Descartar
            </button>
          </div>
        </section>
      )}

      {/* Lo que ya se quedó. Editable: es suya. */}
      {conectada && !propuesta && (
        <Caja
          titulo="Tu historia"
          apoyo="La que se cuenta en voz alta. Retócala cuando quieras."
        >
          <Campo
            etiqueta="Tu historia, tal y como la cuentas"
            valor={conectada}
            alCambiar={alConectar}
            filas={10}
          />
        </Caja>
      )}
    </>
  )
}
