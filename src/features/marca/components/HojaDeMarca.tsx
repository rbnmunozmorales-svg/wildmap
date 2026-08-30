'use client'

import type { EleccionesMarca } from '../esquema'

/**
 * TU MARCA EN UNA HOJA.
 *
 * Lo primero del brand book y lo único que hay que saber recitar. Si
 * sabe decir estas cuatro frases, tiene marca. Si no, no la tiene por
 * muchos colores que haya elegido.
 *
 * Va arriba del todo a propósito: el resto de la hoja son
 * consecuencias de esto.
 */
export function HojaDeMarca({
  e,
  cliente,
}: {
  e: EleccionesMarca
  cliente: string | null
}) {
  const frases = [
    ['Mi misión', e.mision],
    ['Hablo a', cliente],
    ['Solo yo puedo decir', e.factorX],
    ['Voy contra', e.enemigo],
  ] as const

  const puestas = frases.filter(([, v]) => v && v.trim())
  if (puestas.length === 0) return null

  return (
    <section className="rounded-2xl bg-salvaje-deep px-9 py-8 print:border print:border-neutral-300 print:bg-white">
      <h2 className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-nivel-marca-light print:text-neutral-500">
        Tu marca en una hoja
      </h2>

      <dl className="mt-7 space-y-6">
        {puestas.map(([etiqueta, valor]) => (
          <div key={etiqueta}>
            <dt className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/40 print:text-neutral-500">
              {etiqueta}
            </dt>
            <dd className="mt-1.5 text-[17px] font-bold leading-[1.4] text-white print:text-neutral-900">
              {valor}
            </dd>
          </div>
        ))}
        {e.mensaje?.trim() && (
          <div>
            <dt className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/40 print:text-neutral-500">
              Repito siempre
            </dt>
            <dd className="mt-1.5 text-[15px] leading-[1.65] text-white/85 print:text-neutral-700">
              {e.mensaje}
            </dd>
          </div>
        )}
      </dl>

      {Object.keys(e.paleta ?? {}).length > 0 && (
        <div className="mt-8 flex flex-wrap gap-3 border-t border-white/15 pt-6 print:border-neutral-300">
          {Object.entries(e.paleta).map(([rol, hex]) => (
            <div key={rol} className="flex items-center gap-2.5">
              <span
                className="h-9 w-9 rounded-md border border-white/20"
                style={{ backgroundColor: hex }}
              />
              <span className="text-[11px] leading-tight text-white/60 print:text-neutral-600">
                {rol}
                <span className="block uppercase text-white/40 print:text-neutral-400">
                  {hex}
                </span>
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
