'use client'

import type { ReactNode } from 'react'

/** Una tarjeta de sección. Todo el bloque de Marca usa esta caja. */
export function Caja({
  titulo,
  apoyo,
  children,
}: {
  titulo: string
  apoyo?: string
  children: ReactNode
}) {
  return (
    <section className="rounded-2xl border border-neutral-200 bg-cream px-8 py-7">
      <h2 className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
        {titulo}
      </h2>
      {apoyo && (
        <p className="mt-2 max-w-2xl text-[12.5px] leading-[1.6] text-neutral-500">
          {apoyo}
        </p>
      )}
      <div className="mt-6">{children}</div>
    </section>
  )
}

/** Un campo de texto con su etiqueta y su ayuda. */
export function Campo({
  etiqueta,
  ayuda,
  valor,
  alCambiar,
  filas = 0,
  marcador,
}: {
  etiqueta: string
  ayuda?: string
  valor: string
  alCambiar: (v: string) => void
  filas?: number
  marcador?: string
}) {
  const clases =
    'mt-2.5 w-full rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[14px] leading-[1.6] text-neutral-900 outline-none transition-colors placeholder:text-neutral-400 focus:border-salvaje focus:bg-cream'
  return (
    <label className="block">
      <span className="text-[13px] font-semibold text-neutral-900">{etiqueta}</span>
      {ayuda && (
        <span className="mt-0.5 block text-[11.5px] leading-[1.5] text-neutral-500">
          {ayuda}
        </span>
      )}
      {filas > 0 ? (
        <textarea
          value={valor}
          onChange={(e) => alCambiar(e.target.value)}
          rows={filas}
          placeholder={marcador}
          className={`${clases} resize-y`}
        />
      ) : (
        <input
          type="text"
          value={valor}
          onChange={(e) => alCambiar(e.target.value)}
          placeholder={marcador}
          className={clases}
        />
      )}
    </label>
  )
}

/**
 * Una propuesta de la IA que se puede adoptar de un clic.
 *
 * Nunca sobreescribe sin querer: hay que pulsarla. Lo que la IA
 * propone y lo que la persona decide son cosas distintas, y aquí se
 * ve en qué momento pasa de una a otra.
 */
export function Propuesta({
  texto,
  activa,
  alElegir,
}: {
  texto: string
  activa: boolean
  alElegir: () => void
}) {
  return (
    <button
      type="button"
      onClick={alElegir}
      className={`block w-full rounded-lg border px-4 py-3 text-left text-[13.5px] leading-[1.5] transition-all ${
        activa
          ? 'border-salvaje bg-salvaje-faint font-semibold text-neutral-900'
          : 'border-neutral-200 bg-off-white text-neutral-700 hover:border-salvaje-pale'
      }`}
    >
      {texto}
    </button>
  )
}

/** Bloque de sugerencia de la IA, para campos que se escriben libres. */
export function Sugerido({
  texto,
  alUsar,
}: {
  texto: string
  alUsar: () => void
}) {
  return (
    <div className="mt-2.5 flex items-start gap-3 rounded-lg border border-nivel-marca-light/40 bg-nivel-marca-faint px-4 py-3">
      <span className="mt-[3px] text-[10px] font-bold uppercase tracking-[0.14em] text-nivel-marca-deep">
        IA
      </span>
      <p className="flex-1 text-[13px] leading-[1.6] text-neutral-700">{texto}</p>
      <button
        type="button"
        onClick={alUsar}
        className="flex-shrink-0 text-[12px] font-semibold text-nivel-marca-deep underline underline-offset-2"
      >
        Usar
      </button>
    </div>
  )
}
