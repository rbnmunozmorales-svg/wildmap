'use client'

import { SlideCanvas } from './SlideCanvas'
import type { Slide, SlideTemplate } from '../types'
import { PHASE_BADGE, PHASE_LABELS } from '../types'

import type { ThemeId } from '../themes'

interface Props {
  slide: Slide
  template: SlideTemplate
  brandAccent: string
  /** V6 — color secundario y tema visual (opcionales, fallback legacy). */
  brandSecondary?: string
  themeId?: ThemeId | null
  slideTotal?: number
  logoUrl?: string | null
  selected: boolean
  onClick: () => void
  /** Doble clic abre la vista fullscreen (estilo Canva/Gamma). */
  onDoubleClick?: () => void
}

/**
 * Miniatura del slide en el grid principal. El render del slide se delega
 * al componente compartido `SlideCanvas` que aplica el layout asignado
 * (hero / inline / overlay / metrics / text_only).
 *
 * Encima del canvas dibujamos los chrome elements: número, función,
 * badge de fase y la duración estimada.
 */
export function SlideCard({
  slide,
  template,
  brandAccent,
  brandSecondary,
  themeId,
  slideTotal,
  logoUrl,
  selected,
  onClick,
  onDoubleClick,
}: Props) {
  const phaseBadge = PHASE_BADGE[slide.phase]

  return (
    <button
      type="button"
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      title="Click para seleccionar · Doble click para edición a pantalla completa"
      className={`group relative flex flex-col overflow-hidden rounded-[12px] border bg-cream text-left transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(36, 75, 75,0.12)] ${
        selected
          ? 'border-salvaje-deep shadow-[0_4px_16px_rgba(36, 75, 75,0.18)] ring-2 ring-salvaje-deep/30'
          : 'border-neutral-200'
      }`}
    >
      {/* Canvas del slide con su layout */}
      <div className="relative">
        <SlideCanvas
          slide={slide}
          template={template}
          brandAccent={brandAccent}
          brandSecondary={brandSecondary}
          themeId={themeId}
          slideTotal={slideTotal}
          logoUrl={logoUrl}
          scale="mini"
        />
        {/* Número (sup-izq) */}
        <span className="absolute left-2 top-2 z-10 rounded bg-black/40 px-1.5 py-0.5 font-mono text-[9px] font-black text-white/90">
          {String(slide.position).padStart(2, '0')}
        </span>
      </div>

      {/* Footer con badge de fase + duración */}
      <div className="flex items-center justify-between gap-2 border-t border-neutral-200 px-3 py-2">
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.06em] ${phaseBadge.pill}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${phaseBadge.bar}`} />
          {PHASE_LABELS[slide.phase]}
        </span>
        <span className="font-mono text-[10px] text-neutral-400">
          {slide.duration_estimate ?? '~2 min'}
        </span>
      </div>
    </button>
  )
}
