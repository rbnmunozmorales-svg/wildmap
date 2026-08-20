'use client'

import type { CanvasApi } from '../SlideEditorCanvas'

const PRESETS: Array<{
  preset: 'title' | 'subtitle' | 'body'
  label: string
  example: string
  fontSize: number
  bold: boolean
}> = [
  { preset: 'title', label: 'Título', example: 'Tu título', fontSize: 32, bold: true },
  {
    preset: 'subtitle',
    label: 'Subtítulo',
    example: 'Tu subtítulo aquí',
    fontSize: 18,
    bold: false,
  },
  {
    preset: 'body',
    label: 'Cuerpo',
    example: 'Texto de párrafo normal con varias líneas para describir tu idea.',
    fontSize: 13,
    bold: false,
  },
]

export function TextoPanel({ api }: { api: CanvasApi | null }) {
  return (
    <div>
      <p className="mb-2 text-[11px] text-neutral-500">
        Click en un preset para añadirlo a la slide. Doble click sobre el
        bloque para editarlo.
      </p>
      <div className="space-y-2">
        {PRESETS.map((p) => (
          <button
            key={p.preset}
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => api?.addTextPreset(p.preset)}
            className="block w-full rounded-lg border border-neutral-200 bg-white p-3 text-left transition hover:border-salvaje hover:bg-neutral-50"
          >
            <div
              className="text-neutral-900"
              style={{
                fontSize: p.fontSize,
                fontWeight: p.bold ? 800 : 400,
                lineHeight: 1.2,
              }}
            >
              {p.example}
            </div>
            <div className="mt-1 text-[10px] uppercase tracking-wider text-neutral-400">
              {p.label}
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
