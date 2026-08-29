'use client'

import { useTransition, useState } from 'react'
import { marcarBloque } from '../actions'

/**
 * El botón de "ya está hecho" para los bloques que no se pueden
 * comprobar solos.
 *
 * No es una casilla de verificación: es una declaración. Por eso pesa
 * y por eso el texto está en primera persona.
 */
export function MarcarBloque({
  launchId,
  bloque,
}: {
  launchId: string
  bloque: number
}) {
  const [pendiente, empezar] = useTransition()
  const [error, setError] = useState<string | null>(null)

  return (
    <div className="flex flex-col gap-1.5">
      <button
        type="button"
        disabled={pendiente}
        onClick={() =>
          empezar(async () => {
            setError(null)
            const r = await marcarBloque(launchId, bloque, true)
            if (!r.ok) setError(r.error ?? 'No se ha podido guardar')
          })
        }
        className="rounded-lg border border-white/25 px-5 py-3 text-[13.5px] font-semibold text-white/85 transition-colors hover:border-white/50 hover:text-white disabled:opacity-50"
      >
        {pendiente ? 'Guardando…' : 'Ya lo he hecho'}
      </button>
      {error && <span className="text-[11.5px] text-white/70">{error}</span>}
    </div>
  )
}
