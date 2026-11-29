'use client'

import { useState } from 'react'
import { mezclar } from '@/features/captacion-web/tipos'
import type { MarcaLamina } from './Lamina'

/**
 * EL COLOR DEL TEXTO.
 *
 * Tres cosas y en este orden: primero los colores de SU marca, que son
 * los que va a usar el 90 % de las veces y tienen que estar a un clic;
 * después una paleta cerrada para lo demás; y al final el selector
 * libre, para el caso raro.
 *
 * La transparencia va aparte, con su barra. Bajarla es lo que hace que
 * un texto secundario deje de competir con el titular, y hasta ahora
 * había que conformarse con el gris que trajera la lámina.
 */

const PALETA = [
  ['#000000', '#1F2933', '#5A5F63', '#9AA1A6', '#D5D9DB', '#FFFFFF'],
  ['#7A1F1F', '#B3261E', '#D9662A', '#E0A32E', '#A67A16', '#6B4A38'],
  ['#123A33', '#0E8C8B', '#2F8F5B', '#7C9A8E', '#8AA5C0', '#12325C'],
  ['#6E2433', '#9B3B66', '#6B4C9A', '#4B3F8F', '#C08A7D', '#F6E3AE'],
]

export function Color({
  marca,
  aplicar,
}: {
  marca: MarcaLamina
  /** Pinta lo que haya seleccionado. Recibe un color ya con alfa. */
  aplicar: (color: string) => void
}) {
  const [abierto, setAbierto] = useState(false)
  const [opacidad, setOpacidad] = useState(100)
  const [libre, setLibre] = useState('#14201F')

  const conAlfa = (hex: string) => {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
    if (!m) return hex
    const n = parseInt(m[1], 16)
    const a = Math.round((opacidad / 100) * 100) / 100
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`
  }

  const pintar = (hex: string) => aplicar(conAlfa(hex))

  const suyos = [
    marca.principal,
    mezclar(marca.principal, 0.42),
    mezclar(marca.principal, -0.45),
    marca.fondo,
    '#14201F',
    '#F6F1E6',
  ]

  return (
    <div className="relative">
      <button
        type="button"
        title="Color del texto"
        aria-label="Color del texto"
        aria-expanded={abierto}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setAbierto((v) => !v)}
        className={`flex h-8 items-center gap-1.5 rounded-md border px-2.5 transition-colors ${
          abierto
            ? 'border-salvaje bg-nivel-marca-faint'
            : 'border-neutral-200 bg-off-white hover:border-neutral-300'
        }`}
      >
        <span className="text-[13px] font-bold leading-none text-neutral-700">A</span>
        <span
          className="block h-[13px] w-[13px] rounded-[3px] border border-black/15"
          style={{ background: libre, opacity: opacidad / 100 }}
        />
      </button>

      {abierto && (
        <div
          onMouseDown={(e) => e.preventDefault()}
          className="absolute left-0 top-[38px] z-30 w-[268px] rounded-xl border border-neutral-200 bg-white p-3.5 shadow-lg"
        >
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-400">
            Tu marca
          </p>
          <div className="mt-2 flex gap-1.5">
            {suyos.map((c) => (
              <Muestra key={c} color={c} opacidad={opacidad} onClick={() => pintar(c)} />
            ))}
          </div>

          <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-400">
            Paleta
          </p>
          <div className="mt-2 grid gap-1.5">
            {PALETA.map((fila, i) => (
              <div key={i} className="flex gap-1.5">
                {fila.map((c) => (
                  <Muestra key={c} color={c} opacidad={opacidad} onClick={() => pintar(c)} />
                ))}
              </div>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-between gap-3">
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-400">
              Transparencia
            </span>
            <span className="text-[11px] tabular-nums text-neutral-400">{opacidad} %</span>
          </div>
          <input
            type="range"
            min={10}
            max={100}
            step={5}
            value={opacidad}
            onChange={(e) => setOpacidad(Number(e.target.value))}
            className="mt-1.5 w-full accent-salvaje"
          />

          <div className="mt-4 flex items-center gap-2.5 border-t border-neutral-200 pt-3.5">
            <input
              type="color"
              value={libre}
              onChange={(e) => setLibre(e.target.value)}
              className="h-8 w-9 cursor-pointer rounded-md border border-neutral-200 bg-white p-1"
            />
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pintar(libre)}
              className="rounded-md border border-neutral-200 bg-off-white px-3 py-1.5 text-[12px] font-semibold text-neutral-600 hover:border-neutral-300"
            >
              Usar este
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setAbierto(false)}
              className="ml-auto text-[12px] font-semibold text-neutral-400 hover:text-neutral-700"
            >
              Cerrar
            </button>
          </div>

          <p className="mt-3 text-[11px] leading-[1.5] text-neutral-400">
            Selecciona antes las palabras que quieras pintar. Sin selección, se
            pinta desde donde tengas el cursor.
          </p>
        </div>
      )}
    </div>
  )
}

function Muestra({
  color,
  opacidad,
  onClick,
}: {
  color: string
  opacidad: number
  onClick: () => void
}) {
  return (
    <button
      type="button"
      title={color}
      aria-label={color}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className="h-6 w-6 rounded-[5px] border border-black/12 transition-transform hover:scale-110"
      style={{ background: color, opacity: opacidad / 100 }}
    />
  )
}
