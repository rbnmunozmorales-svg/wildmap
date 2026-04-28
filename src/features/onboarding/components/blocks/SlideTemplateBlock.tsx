'use client'

import { TEMPLATES, type SlideTemplate } from '@/features/slides/types'

interface Props {
  value: SlideTemplate | null
  onChange: (next: SlideTemplate) => void
}

export function SlideTemplateBlock({ value, onChange }: Props) {
  return (
    <div className="space-y-3">
      <div>
        <h3 className="font-display text-xl font-bold text-neutral-900">
          Estilo visual de tus slides
        </h3>
        <p className="mt-1 text-sm text-neutral-600">
          Elige una plantilla. Se aplicará automáticamente cuando generemos las 42 slides de tu evento.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {TEMPLATES.map((tpl) => {
          const selected = value === tpl.key
          return (
            <button
              key={tpl.key}
              type="button"
              onClick={() => onChange(tpl.key)}
              className={`relative overflow-hidden rounded-xl border-2 text-left transition ${
                selected
                  ? 'border-garnet ring-2 ring-garnet/20 shadow-md'
                  : 'border-neutral-200 hover:border-garnet/40'
              }`}
            >
              {selected && (
                <span className="absolute right-2 top-2 z-10 rounded-full bg-garnet px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cream">
                  ✓ Elegida
                </span>
              )}
              {/* Mini-preview con los colores del tema */}
              <div
                className="flex aspect-[16/10] flex-col justify-center px-4"
                style={{ background: tpl.theme.background }}
              >
                <div
                  className="mb-2 h-2 w-12 rounded"
                  style={{ background: tpl.theme.accent }}
                />
                <div
                  className="mb-1 h-3 w-3/4 rounded"
                  style={{ background: tpl.theme.title }}
                />
                <div className="flex gap-1">
                  <div
                    className="h-1.5 w-full rounded opacity-70"
                    style={{ background: tpl.theme.body }}
                  />
                </div>
                <div className="mt-1 flex gap-1">
                  <div
                    className="h-1.5 w-2/3 rounded opacity-50"
                    style={{ background: tpl.theme.body }}
                  />
                </div>
              </div>
              <div className="border-t border-neutral-100 bg-white p-3">
                <h4 className="text-sm font-bold text-neutral-900">{tpl.label}</h4>
                <p className="mt-0.5 text-xs text-neutral-500">{tpl.description}</p>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
