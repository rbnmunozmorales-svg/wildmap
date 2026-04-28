'use client'

import { IMAGE_MODES, type ImageMode } from '../types'

interface Props {
  value: ImageMode
  onChange: (next: ImageMode) => void
}

/** Paso 2 del wizard. 3 opciones de imágenes con icono y descripción. */
export function ImageSelector({ value, onChange }: Props) {
  return (
    <div>
      <header className="mb-5">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-garnet-mid">
          Paso 2 / 3
        </p>
        <h2 className="mt-0.5 text-[24px] font-black text-garnet-deep">
          Imágenes
        </h2>
        <p className="mt-1 text-[13px] text-neutral-500">
          Elige cómo quieres ilustrar tu presentación.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {IMAGE_MODES.map((mode) => {
          const selected = mode.key === value
          return (
            <button
              key={mode.key}
              type="button"
              onClick={() => onChange(mode.key)}
              className={`group flex flex-col rounded-[14px] border bg-cream p-5 text-left transition-all hover:-translate-y-0.5 ${
                selected
                  ? 'border-garnet-deep shadow-[0_4px_16px_rgba(107,20,38,0.18)] ring-2 ring-garnet-deep/30'
                  : 'border-neutral-200'
              }`}
            >
              <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-garnet-faint text-[22px]">
                {mode.icon}
              </span>
              <h3 className="text-[14px] font-black text-garnet-deep">{mode.label}</h3>
              <p className="mt-1 text-[12px] text-neutral-500">{mode.description}</p>
            </button>
          )
        })}
      </div>
    </div>
  )
}
