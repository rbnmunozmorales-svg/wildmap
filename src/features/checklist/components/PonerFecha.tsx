'use client'

import { useState, useTransition } from 'react'
import { ponerFechaEvento } from '../ponerFecha'

/**
 * PON LA FECHA Y ARRANCA.
 *
 * Aparece al terminar un lanzamiento, aquí mismo y no en el formulario
 * del evento: lo único que cambia entre un ciclo y el siguiente es el
 * día. Todo lo demás ya lo tiene hecho.
 */
export function PonerFecha({
  launchId,
  actual,
  compacto = false,
}: {
  launchId: string
  /** La fecha que ya tiene, si la tiene. Entonces esto la cambia. */
  actual?: string | null
  /** En una línea, para colgarlo del pie del checklist. */
  compacto?: boolean
}) {
  const [abierto, setAbierto] = useState(!compacto)
  const [fecha, setFecha] = useState(actual?.slice(0, 10) ?? '')
  const [error, setError] = useState<string | null>(null)
  const [guardando, empezar] = useTransition()

  const guardar = () =>
    empezar(async () => {
      setError(null)
      const r = await ponerFechaEvento(launchId, fecha)
      if (!r.ok) setError(r.error ?? 'No se pudo guardar')
      else window.location.reload()
    })

  // Cambiar la fecha mueve las 34 tareas a la vez, así que no se
  // enseña abierto: se pide primero.
  if (!abierto) {
    return (
      <button
        type="button"
        onClick={() => setAbierto(true)}
        className="text-[12px] font-semibold text-salvaje transition-colors hover:text-salvaje-deep"
      >
        Cambiar la fecha
      </button>
    )
  }

  return (
    <div
      className={
        compacto
          ? 'flex flex-wrap items-center gap-3'
          : 'mx-auto mt-8 flex max-w-md flex-wrap items-center justify-center gap-3'
      }
    >
      <input
        type="date"
        value={fecha}
        onChange={(e) => setFecha(e.target.value)}
        min={new Date().toISOString().slice(0, 10)}
        className="rounded-lg border border-neutral-200 bg-off-white px-4 py-3 text-[14px] font-semibold text-neutral-900 outline-none transition-colors focus:border-salvaje focus:bg-cream"
      />
      <button
        type="button"
        onClick={guardar}
        disabled={!fecha || guardando}
        className="bg-metal-oro rounded-lg px-6 py-3 text-[13.5px] font-bold disabled:opacity-45"
      >
        {guardando
          ? 'Guardando…'
          : actual
            ? 'Cambiar la fecha'
            : 'Arrancar mi lanzamiento'}
      </button>
      {compacto && (
        <button
          type="button"
          onClick={() => setAbierto(false)}
          className="text-[12px] font-semibold text-neutral-500 hover:text-neutral-900"
        >
          Dejarlo
        </button>
      )}
      {error && <span className="w-full text-center text-[12.5px] text-status-red">{error}</span>}
    </div>
  )
}
