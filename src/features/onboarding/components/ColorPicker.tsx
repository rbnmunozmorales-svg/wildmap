'use client'

import { useRef, useState, useEffect, useCallback } from 'react'

interface ColorPickerProps {
  value: string
  onChange: (hex: string) => void
  /** Presets opcionales en tiras de colores curadas. */
  presets?: readonly { hex: string; nombre: string }[]
}

// ─── Conversiones HSV ↔ HEX ───

function hexToHsv(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  if (h.length !== 6) return [0, 100, 100]
  const r = parseInt(h.slice(0, 2), 16) / 255
  const g = parseInt(h.slice(2, 4), 16) / 255
  const b = parseInt(h.slice(4, 6), 16) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const d = max - min
  let hue = 0
  if (d !== 0) {
    if (max === r) hue = ((g - b) / d) % 6
    else if (max === g) hue = (b - r) / d + 2
    else hue = (r - g) / d + 4
    hue *= 60
    if (hue < 0) hue += 360
  }
  const s = max === 0 ? 0 : (d / max) * 100
  const v = max * 100
  return [hue, s, v]
}

function hsvToHex(h: number, s: number, v: number): string {
  const sat = s / 100
  const val = v / 100
  const c = val * sat
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = val - c
  let r = 0,
    g = 0,
    b = 0
  if (h < 60) { r = c; g = x; b = 0 }
  else if (h < 120) { r = x; g = c; b = 0 }
  else if (h < 180) { r = 0; g = c; b = x }
  else if (h < 240) { r = 0; g = x; b = c }
  else if (h < 300) { r = x; g = 0; b = c }
  else { r = c; g = 0; b = x }
  const toHex = (n: number) =>
    Math.round((n + m) * 255).toString(16).padStart(2, '0').toUpperCase()
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

// ─── Componente ───

export function ColorPicker({ value, onChange, presets = [] }: ColorPickerProps) {
  const areaRef = useRef<HTMLDivElement>(null)
  const [h, setH] = useState(0)
  const [s, setS] = useState(100)
  const [v, setV] = useState(100)
  const [hexInput, setHexInput] = useState(value)

  // Sync desde prop
  useEffect(() => {
    const [nh, ns, nv] = hexToHsv(value)
    setH(nh)
    setS(ns)
    setV(nv)
    setHexInput(value.toUpperCase())
  }, [value])

  const emit = useCallback(
    (nh: number, ns: number, nv: number) => {
      const hex = hsvToHex(nh, ns, nv)
      setHexInput(hex)
      onChange(hex)
    },
    [onChange]
  )

  const handlePointer = useCallback(
    (e: PointerEvent | React.PointerEvent) => {
      if (!areaRef.current) return
      const rect = areaRef.current.getBoundingClientRect()
      const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left))
      const y = Math.max(0, Math.min(rect.height, e.clientY - rect.top))
      const newS = (x / rect.width) * 100
      const newV = 100 - (y / rect.height) * 100
      setS(newS)
      setV(newV)
      emit(h, newS, newV)
    },
    [h, emit]
  )

  function onAreaDown(e: React.PointerEvent) {
    handlePointer(e)
    const move = (ev: PointerEvent) => handlePointer(ev)
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  function onHue(e: React.ChangeEvent<HTMLInputElement>) {
    const nh = Number(e.target.value)
    setH(nh)
    emit(nh, s, v)
  }

  function onHex(e: React.ChangeEvent<HTMLInputElement>) {
    const val = e.target.value.toUpperCase()
    setHexInput(val)
    if (/^#[0-9A-F]{6}$/.test(val)) {
      const [nh, ns, nv] = hexToHsv(val)
      setH(nh)
      setS(ns)
      setV(nv)
      onChange(val)
    }
  }

  const pureHueBg = `hsl(${h}, 100%, 50%)`
  const pointerX = `${s}%`
  const pointerY = `${100 - v}%`

  return (
    <div className="space-y-3">
      {/* Area 2D: saturación × brillo */}
      <div
        ref={areaRef}
        onPointerDown={onAreaDown}
        className="relative h-40 w-full cursor-crosshair overflow-hidden rounded-md select-none"
        style={{ background: pureHueBg }}
      >
        {/* Saturación: blanco → transparente */}
        <div
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(to right, #fff, transparent)',
          }}
        />
        {/* Brillo: transparente → negro */}
        <div
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(to top, #000, transparent)',
          }}
        />
        {/* Cursor */}
        <div
          className="absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[2px] border-white shadow-[0_0_0_1px_rgba(0,0,0,0.4)] pointer-events-none"
          style={{ left: pointerX, top: pointerY, background: value }}
        />
      </div>

      {/* Hue slider arcoiris */}
      <div className="relative">
        <input
          type="range"
          min={0}
          max={360}
          step={1}
          value={h}
          onChange={onHue}
          className="hue-slider h-3 w-full cursor-pointer appearance-none rounded-full"
          style={{
            background:
              'linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)',
          }}
        />
        <style jsx>{`
          .hue-slider::-webkit-slider-thumb {
            appearance: none;
            width: 18px;
            height: 18px;
            border-radius: 50%;
            background: ${pureHueBg};
            border: 2px solid #ffffff;
            box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.3), 0 2px 6px rgba(0, 0, 0, 0.2);
            cursor: pointer;
          }
          .hue-slider::-moz-range-thumb {
            width: 18px;
            height: 18px;
            border-radius: 50%;
            background: ${pureHueBg};
            border: 2px solid #ffffff;
            box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.3);
            cursor: pointer;
          }
        `}</style>
      </div>

      {/* Hex input + swatch */}
      <div className="flex items-center gap-2">
        <div
          className="h-9 w-9 flex-shrink-0 rounded-md border border-neutral-200"
          style={{ background: value }}
        />
        <div className="flex-1">
          <input
            type="text"
            value={hexInput}
            onChange={onHex}
            spellCheck={false}
            className="block w-full rounded-md border border-neutral-300 bg-neutral-50 px-3 py-2 font-mono text-[13px] uppercase focus:border-salvaje focus:bg-white focus:outline-none focus:ring-1 focus:ring-salvaje"
          />
        </div>
      </div>

      {/* Presets curados */}
      {presets.length > 0 && (
        <div>
          <div className="mb-1.5 text-[10px] font-bold uppercase tracking-upper text-neutral-400">
            Presets populares
          </div>
          <div className="grid grid-cols-10 gap-1.5">
            {presets.map((c) => (
              <button
                key={c.hex}
                type="button"
                onClick={() => onChange(c.hex)}
                title={`${c.nombre} (${c.hex})`}
                className={`aspect-square rounded border-2 transition-all hover:scale-110 ${
                  c.hex.toUpperCase() === value.toUpperCase()
                    ? 'border-neutral-900 ring-2 ring-neutral-900/10 ring-offset-1'
                    : 'border-transparent'
                }`}
                style={{ background: c.hex }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
