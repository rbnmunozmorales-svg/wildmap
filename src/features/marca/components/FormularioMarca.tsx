'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { crearBrandbook } from '../actions'
import {
  CAMPOS,
  CAMPO_HISTORIA,
  SENSACIONES_VISUALES,
  SENSACIONES_TIPOGRAFICAS,
  RESPUESTAS_VACIAS,
  type RespuestasMarca,
} from '../formulario'

/**
 * Las preguntas de las que sale la marca.
 *
 * Ocho respuestas y ya. La tentación es pedir más, pero cada pregunta
 * de más es gente que abandona a mitad, y el Factor X sale de la
 * historia, no del número de campos.
 */
export function FormularioMarca({
  launchId,
  inicial,
  rehacer = false,
}: {
  launchId: string
  inicial?: RespuestasMarca | null
  rehacer?: boolean
}) {
  const [r, setR] = useState<RespuestasMarca>(inicial ?? RESPUESTAS_VACIAS)
  const [pendiente, empezar] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  const set = (k: keyof RespuestasMarca, v: string | string[]) =>
    setR((prev) => ({ ...prev, [k]: v }))

  const alternar = (k: 'sensacionVisual' | 'sensacionTipografica', v: string, tope: number) =>
    setR((prev) => {
      const ya = prev[k]
      if (ya.includes(v)) return { ...prev, [k]: ya.filter((x) => x !== v) }
      if (ya.length >= tope) return prev
      return { ...prev, [k]: [...ya, v] }
    })

  const generar = () =>
    empezar(async () => {
      setError(null)
      const res = await crearBrandbook(launchId, r)
      if (res.ok) router.refresh()
      else setError(res.error ?? 'No se ha podido generar')
    })

  const texto = (c: typeof CAMPO_HISTORIA) => (
    <label key={c.clave} className={c.largo ? 'block sm:col-span-2' : 'block'}>
      <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-400">
        {c.numero}
      </span>
      <span className="mt-1 block text-[13px] font-semibold text-neutral-900">
        {c.etiqueta}
      </span>
      <span className="mt-0.5 block text-[11.5px] leading-[1.5] text-neutral-500">
        {c.ayuda}
      </span>
      {c.largo ? (
        <textarea
          value={r[c.clave as keyof RespuestasMarca] as string}
          onChange={(e) => set(c.clave as keyof RespuestasMarca, e.target.value)}
          rows={3}
          className="mt-2.5 w-full resize-y rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[13.5px] leading-[1.6] text-neutral-900 outline-none transition-colors focus:border-salvaje focus:bg-cream"
        />
      ) : (
        <input
          type="text"
          value={r[c.clave as keyof RespuestasMarca] as string}
          onChange={(e) => set(c.clave as keyof RespuestasMarca, e.target.value)}
          className="mt-2.5 w-full rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[14px] text-neutral-900 outline-none transition-colors focus:border-salvaje focus:bg-cream"
        />
      )}
    </label>
  )

  const chips = (
    opciones: readonly string[],
    elegidas: string[],
    k: 'sensacionVisual' | 'sensacionTipografica',
    tope: number,
  ) => (
    <div className="mt-3 flex flex-wrap gap-2">
      {opciones.map((o) => {
        const activa = elegidas.includes(o)
        return (
          <button
            key={o}
            type="button"
            onClick={() => alternar(k, o, tope)}
            className={`rounded-full border px-3.5 py-2 text-[12.5px] transition-all ${
              activa
                ? 'border-salvaje bg-salvaje text-white'
                : 'border-neutral-200 bg-off-white text-neutral-700 hover:border-salvaje-pale'
            }`}
          >
            {o}
          </button>
        )
      })}
    </div>
  )

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-neutral-200 bg-cream px-8 py-7">
        <h2 className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          Lo esencial
        </h2>
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          {CAMPOS.map(texto)}
          {texto(CAMPO_HISTORIA)}
        </div>
      </section>

      <section className="rounded-2xl border border-neutral-200 bg-cream px-8 py-7">
        <h2 className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          El sentir visual
        </h2>

        <div className="mt-6">
          <span className="text-[13px] font-semibold text-neutral-900">
            La sensación de tu marca
          </span>
          <span className="ml-2 text-[11.5px] text-neutral-500">elige de 1 a 3</span>
          {chips(SENSACIONES_VISUALES, r.sensacionVisual, 'sensacionVisual', 3)}
        </div>

        <label className="mt-7 block">
          <span className="text-[13px] font-semibold text-neutral-900">
            Colores que te atraen
          </span>
          <span className="ml-2 text-[11.5px] text-neutral-500">si tienes alguno en mente</span>
          <input
            type="text"
            value={r.colores}
            onChange={(e) => set('colores', e.target.value)}
            placeholder="Verde profundo, dorado, negro…"
            className="mt-2.5 w-full rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[14px] text-neutral-900 outline-none transition-colors placeholder:text-neutral-400 focus:border-salvaje focus:bg-cream"
          />
        </label>

        <div className="mt-7">
          <span className="text-[13px] font-semibold text-neutral-900">
            Sensación tipográfica
          </span>
          <span className="ml-2 text-[11.5px] text-neutral-500">elige 1 o 2</span>
          {chips(SENSACIONES_TIPOGRAFICAS, r.sensacionTipografica, 'sensacionTipografica', 2)}
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={generar}
          disabled={pendiente}
          className="rounded-lg bg-salvaje-deep px-6 py-3 text-[13.5px] font-bold text-white transition-colors hover:bg-salvaje disabled:opacity-50"
        >
          {pendiente
            ? 'Construyendo tu marca…'
            : rehacer
              ? 'Volver a generar'
              : 'Generar mi marca'}
        </button>
        {pendiente && (
          <span className="text-[12px] text-neutral-500">
            Tarda cerca de un minuto. No cierres esta pantalla.
          </span>
        )}
        {error && <span className="text-[12.5px] text-status-red">{error}</span>}
      </div>

      {rehacer && (
        <p className="text-[11.5px] text-neutral-500">
          Volver a generar cambia las opciones, no lo que ya elegiste. Tu Factor
          X, tu enemigo y tu paleta se quedan como los dejaste.
        </p>
      )}
    </div>
  )
}
