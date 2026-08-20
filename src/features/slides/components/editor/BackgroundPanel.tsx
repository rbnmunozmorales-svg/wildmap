'use client'

import { useRef, useState, useTransition } from 'react'
import type { SlideBackground } from '../../types'

const COLOR_PRESETS = [
  '#FFFFFF', '#FAFAFA', '#F4EFE6', '#F1E8DC', '#FDFAF7',
  '#0E0608', '#1F1F1F', '#0F172A', '#1E293B',
  '#2A5757', '#3A7A7A', '#DC2626', '#EA580C', '#F59E0B',
  '#16A34A', '#0891B2', '#2563EB', '#7C3AED', '#DB2777',
]

const GRADIENT_PRESETS: Array<{ from: string; to: string; angle: number }> = [
  { from: '#2A5757', to: '#1F0508', angle: 135 },
  { from: '#FCA5A5', to: '#7F1D1D', angle: 135 },
  { from: '#0EA5E9', to: '#1E3A8A', angle: 135 },
  { from: '#FDE68A', to: '#F59E0B', angle: 135 },
  { from: '#86EFAC', to: '#166534', angle: 135 },
  { from: '#C4B5FD', to: '#5B21B6', angle: 135 },
  { from: '#FBCFE8', to: '#9D174D', angle: 135 },
  { from: '#FED7AA', to: '#9A3412', angle: 135 },
]

interface Props {
  value: SlideBackground
  onChange: (bg: SlideBackground) => void
  onClear: () => void
  /** Sube un archivo y devuelve la URL pública (o null en error). */
  onUpload: (file: File) => Promise<string | null>
  onClose: () => void
}

export function BackgroundPanel({ value, onChange, onClear, onUpload, onClose }: Props) {
  const [tab, setTab] = useState<'solid' | 'gradient' | 'image'>(
    value.type ?? 'solid'
  )
  const [isUploading, startUpload] = useTransition()
  const fileRef = useRef<HTMLInputElement | null>(null)

  function pickColor(c: string) {
    onChange({ type: 'solid', color: c })
  }

  function pickGradient(from: string, to: string, angle: number) {
    onChange({ type: 'gradient', gradientFrom: from, gradientTo: to, gradientAngle: angle })
  }

  function handleFile(file: File) {
    startUpload(async () => {
      const url = await onUpload(file)
      if (url) onChange({ type: 'image', imageUrl: url })
    })
  }

  return (
    <div
      className="absolute bottom-14 right-3 z-40 w-72 rounded-md border border-neutral-200 bg-white p-3 shadow-2xl"
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-[12px] font-bold uppercase tracking-wider text-neutral-700">
          Fondo de slide
        </h3>
        <button
          type="button"
          onClick={onClose}
          className="text-[14px] text-neutral-400 hover:text-neutral-700"
        >
          ✕
        </button>
      </div>

      <div className="mb-3 flex gap-1 rounded-md bg-neutral-100 p-1">
        {(
          [
            { v: 'solid' as const, label: 'Color' },
            { v: 'gradient' as const, label: 'Degradado' },
            { v: 'image' as const, label: 'Imagen' },
          ]
        ).map((t) => (
          <button
            key={t.v}
            type="button"
            onClick={() => setTab(t.v)}
            className={`flex-1 rounded px-2 py-1 text-[11px] font-bold transition ${
              tab === t.v ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-500'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'solid' && (
        <div>
          <div className="grid grid-cols-7 gap-1">
            <button
              type="button"
              onClick={onClear}
              title="Reset al color del template"
              className="flex h-7 w-7 items-center justify-center rounded border border-neutral-300 text-[12px] text-neutral-400 hover:border-salvaje"
            >
              ⊘
            </button>
            {COLOR_PRESETS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => pickColor(c)}
                title={c}
                className={`h-7 w-7 rounded border-2 ${
                  value.type === 'solid' &&
                  value.color?.toLowerCase() === c.toLowerCase()
                    ? 'border-salvaje shadow-sm'
                    : 'border-neutral-200 hover:border-salvaje/40'
                }`}
                style={{ background: c }}
              />
            ))}
          </div>
          <div className="mt-2 flex items-center gap-2">
            <input
              type="color"
              value={value.color ?? '#FFFFFF'}
              onChange={(e) => pickColor(e.target.value)}
              className="h-7 w-7 cursor-pointer rounded border border-neutral-200"
            />
            <input
              type="text"
              value={value.color ?? '#FFFFFF'}
              onChange={(e) => pickColor(e.target.value)}
              className="flex-1 rounded border border-neutral-200 px-2 py-1 text-[12px] font-mono"
            />
          </div>
        </div>
      )}

      {tab === 'gradient' && (
        <div>
          <div className="grid grid-cols-4 gap-1.5">
            {GRADIENT_PRESETS.map((g, i) => (
              <button
                key={i}
                type="button"
                onClick={() => pickGradient(g.from, g.to, g.angle)}
                title={`${g.from} → ${g.to}`}
                className={`aspect-square rounded border-2 ${
                  value.type === 'gradient' &&
                  value.gradientFrom?.toLowerCase() === g.from.toLowerCase() &&
                  value.gradientTo?.toLowerCase() === g.to.toLowerCase()
                    ? 'border-salvaje'
                    : 'border-neutral-200 hover:border-salvaje/40'
                }`}
                style={{
                  background: `linear-gradient(${g.angle}deg, ${g.from}, ${g.to})`,
                }}
              />
            ))}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <div>
              <div className="mb-1 text-[10px] font-bold text-neutral-500">DESDE</div>
              <input
                type="color"
                value={value.gradientFrom ?? '#2A5757'}
                onChange={(e) =>
                  onChange({
                    type: 'gradient',
                    gradientFrom: e.target.value,
                    gradientTo: value.gradientTo ?? '#1F0508',
                    gradientAngle: value.gradientAngle ?? 135,
                  })
                }
                className="h-8 w-full cursor-pointer rounded border border-neutral-200"
              />
            </div>
            <div>
              <div className="mb-1 text-[10px] font-bold text-neutral-500">HASTA</div>
              <input
                type="color"
                value={value.gradientTo ?? '#1F0508'}
                onChange={(e) =>
                  onChange({
                    type: 'gradient',
                    gradientFrom: value.gradientFrom ?? '#2A5757',
                    gradientTo: e.target.value,
                    gradientAngle: value.gradientAngle ?? 135,
                  })
                }
                className="h-8 w-full cursor-pointer rounded border border-neutral-200"
              />
            </div>
          </div>
          <div className="mt-2">
            <div className="mb-1 flex items-center justify-between text-[10px] font-bold text-neutral-500">
              <span>ÁNGULO</span>
              <span>{value.gradientAngle ?? 135}°</span>
            </div>
            <input
              type="range"
              min={0}
              max={360}
              value={value.gradientAngle ?? 135}
              onChange={(e) =>
                onChange({
                  type: 'gradient',
                  gradientFrom: value.gradientFrom ?? '#2A5757',
                  gradientTo: value.gradientTo ?? '#1F0508',
                  gradientAngle: Number(e.target.value),
                })
              }
              className="w-full"
            />
          </div>
        </div>
      )}

      {tab === 'image' && (
        <div>
          {value.type === 'image' && value.imageUrl ? (
            <div className="mb-2 overflow-hidden rounded border border-neutral-200">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={value.imageUrl}
                alt=""
                className="aspect-video w-full object-cover"
              />
            </div>
          ) : null}
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={isUploading}
            className="flex w-full items-center justify-center gap-2 rounded-md border-2 border-dashed border-neutral-300 bg-neutral-50 p-4 text-[12px] font-bold text-neutral-700 hover:border-salvaje/40 hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isUploading ? '⏳ Subiendo…' : '📤 Subir imagen de fondo'}
          </button>
          <p className="mt-2 text-[10px] text-neutral-400">
            PNG, JPG, WEBP — máx 10 MB. Se aplicará a esta slide.
          </p>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) handleFile(f)
              if (e.currentTarget) e.currentTarget.value = ''
            }}
          />
        </div>
      )}
    </div>
  )
}
