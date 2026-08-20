'use client'

import type { CanvasApi } from '../SlideEditorCanvas'
import type { Slide } from '../../../types'

/**
 * Panel "Plantillas" — selector de layout de slide. Click en una
 * plantilla → llama a `api.changeLayout(layout)` → updateSlide en BD →
 * router.refresh repinta. Las posiciones override del usuario se
 * mantienen (solo cambian los DEFAULTs del layout).
 */

const PLANTILLAS: Array<{
  layout: Slide['layout']
  label: string
  description: string
  preview: React.ReactNode
}> = [
  {
    layout: 'text_only',
    label: 'Solo texto',
    description: 'Tipografía grande centrada',
    preview: <PreviewTextOnly />,
  },
  {
    layout: 'hero_image_side',
    label: 'Imagen lateral',
    description: 'Texto izq · imagen dcha',
    preview: <PreviewHeroSide />,
  },
  {
    layout: 'image_full_overlay',
    label: 'Imagen full-bleed',
    description: 'Imagen entera con overlay oscuro',
    preview: <PreviewFullOverlay />,
  },
  {
    layout: 'image_inline',
    label: 'Texto + imagen',
    description: 'Título arriba · imagen abajo',
    preview: <PreviewInline />,
  },
  {
    layout: 'data_metrics',
    label: 'Datos y métricas',
    description: 'Grid de cards numéricas',
    preview: <PreviewMetrics />,
  },
]

export function PlantillasPanel({ api }: { api: CanvasApi | null }) {
  return (
    <div className="space-y-2">
      <p className="mb-2 text-[11px] text-neutral-500">
        Cambia el layout de la slide actual. Tu texto y posiciones se
        mantienen.
      </p>
      {PLANTILLAS.map((p) => (
        <button
          key={p.layout}
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => api?.changeLayout(p.layout)}
          className="block w-full overflow-hidden rounded-lg border border-neutral-200 bg-white text-left transition hover:border-salvaje hover:shadow-sm"
        >
          <div className="aspect-video w-full bg-neutral-50">{p.preview}</div>
          <div className="border-t border-neutral-100 px-2.5 py-1.5">
            <div className="text-[12px] font-bold text-neutral-900">
              {p.label}
            </div>
            <div className="text-[10px] text-neutral-500">{p.description}</div>
          </div>
        </button>
      ))}
    </div>
  )
}

function PreviewTextOnly() {
  return (
    <svg viewBox="0 0 80 45" className="h-full w-full" aria-hidden>
      <rect width="80" height="45" fill="#FFFFFF" />
      <rect x="14" y="14" width="52" height="6" rx="1" fill="#1F2937" />
      <rect x="22" y="24" width="36" height="3" rx="1" fill="#9CA3AF" />
      <rect x="0" y="44" width="80" height="1" fill="#2A5757" />
    </svg>
  )
}
function PreviewHeroSide() {
  return (
    <svg viewBox="0 0 80 45" className="h-full w-full" aria-hidden>
      <rect width="80" height="45" fill="#FFFFFF" />
      <rect x="44" y="0" width="36" height="45" fill="#9CA3AF" />
      <rect x="6" y="12" width="32" height="5" rx="1" fill="#1F2937" />
      <rect x="6" y="22" width="22" height="3" rx="1" fill="#6B7280" />
      <rect x="6" y="28" width="18" height="3" rx="1" fill="#6B7280" />
      <rect x="0" y="44" width="80" height="1" fill="#2A5757" />
    </svg>
  )
}
function PreviewFullOverlay() {
  return (
    <svg viewBox="0 0 80 45" className="h-full w-full" aria-hidden>
      <rect width="80" height="45" fill="#1F2937" />
      <rect width="80" height="45" fill="url(#g)" opacity="0.5" />
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0.2" />
          <stop offset="1" stopColor="#000" stopOpacity="0.7" />
        </linearGradient>
      </defs>
      <rect x="16" y="18" width="48" height="5" rx="1" fill="#FFFFFF" />
      <rect x="24" y="27" width="32" height="3" rx="1" fill="#FFFFFF" opacity="0.7" />
      <rect x="0" y="44" width="80" height="1" fill="#2A5757" />
    </svg>
  )
}
function PreviewInline() {
  return (
    <svg viewBox="0 0 80 45" className="h-full w-full" aria-hidden>
      <rect width="80" height="45" fill="#FFFFFF" />
      <rect x="6" y="6" width="50" height="4" rx="1" fill="#1F2937" />
      <rect x="6" y="13" width="32" height="2.5" rx="1" fill="#9CA3AF" />
      <rect x="6" y="20" width="68" height="20" rx="1" fill="#9CA3AF" />
      <rect x="0" y="44" width="80" height="1" fill="#2A5757" />
    </svg>
  )
}
function PreviewMetrics() {
  return (
    <svg viewBox="0 0 80 45" className="h-full w-full" aria-hidden>
      <rect width="80" height="45" fill="#FFFFFF" />
      <rect x="6" y="6" width="38" height="4" rx="1" fill="#1F2937" />
      <rect x="6" y="16" width="20" height="22" rx="1" fill="#2A5757" fillOpacity="0.1" />
      <rect x="30" y="16" width="20" height="22" rx="1" fill="#2A5757" fillOpacity="0.1" />
      <rect x="54" y="16" width="20" height="22" rx="1" fill="#2A5757" fillOpacity="0.1" />
      <text x="9" y="32" fontSize="10" fontWeight="bold" fill="#2A5757">01</text>
      <text x="33" y="32" fontSize="10" fontWeight="bold" fill="#2A5757">02</text>
      <text x="57" y="32" fontSize="10" fontWeight="bold" fill="#2A5757">03</text>
      <rect x="0" y="44" width="80" height="1" fill="#2A5757" />
    </svg>
  )
}
