'use client'

import { useState, useTransition } from 'react'
import { guardarPrecioReal } from '../services/ofertaService'

/** El único número de los tres que se escribe a mano: lo que cuesta. */
export function PrecioReal({
  launchId,
  inicial,
}: {
  launchId: string
  inicial: number | null
}) {
  const [valor, setValor] = useState(inicial != null ? String(inicial) : '')
  const [guardado, setGuardado] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pendiente, empezar] = useTransition()

  function guardar() {
    setError(null)
    const limpio = valor.replace(/[^\d.,]/g, '').replace(/\./g, '').replace(',', '.')
    const n = limpio === '' ? null : Number(limpio)
    if (n != null && !Number.isFinite(n)) {
      setError('Eso no es un número.')
      return
    }
    empezar(async () => {
      const res = await guardarPrecioReal(launchId, n)
      if (res.success) setGuardado(true)
      else setError(res.error ?? 'Error al guardar')
    })
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-1.5 rounded-sm border border-neutral-200 bg-white px-3 py-2 focus-within:border-salvaje">
          <input
            inputMode="decimal"
            value={valor}
            onChange={(e) => {
              setValor(e.target.value.replace(/[^\d.,]/g, ''))
              setGuardado(false)
            }}
            placeholder="2500"
            className="w-28 bg-transparent text-right text-[16px] font-bold tabular-nums text-neutral-900 focus:outline-none"
          />
          <span className="text-[14px] text-neutral-400">€</span>
        </label>
        <button
          type="button"
          onClick={guardar}
          disabled={pendiente || guardado}
          className="btn-primary btn-sm disabled:opacity-50"
        >
          {pendiente ? 'Guardando…' : guardado ? 'Guardado' : 'Guardar'}
        </button>
      </div>
      {error && <p className="mt-2 text-[12px] text-status-red">{error}</p>}
    </div>
  )
}
