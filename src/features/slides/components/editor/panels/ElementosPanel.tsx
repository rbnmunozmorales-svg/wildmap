'use client'

import type { CanvasApi } from '../SlideEditorCanvas'

const SHAPES: Array<{
  kind: 'rect' | 'circle' | 'line' | 'arrow' | 'star'
  label: string
  preview: React.ReactNode
}> = [
  { kind: 'rect', label: 'Rectángulo', preview: <PreviewRect /> },
  { kind: 'circle', label: 'Círculo', preview: <PreviewCircle /> },
  { kind: 'line', label: 'Línea', preview: <PreviewLine /> },
  { kind: 'arrow', label: 'Flecha', preview: <PreviewArrow /> },
  { kind: 'star', label: 'Estrella', preview: <PreviewStar /> },
]

export function ElementosPanel({ api }: { api: CanvasApi | null }) {
  return (
    <div>
      <p className="mb-2 text-[11px] text-neutral-500">
        Click en una forma para añadirla al centro de la slide. Color
        editable desde la barra de herramientas tras seleccionarla.
      </p>
      <div className="grid grid-cols-2 gap-2">
        {SHAPES.map((s) => (
          <button
            key={s.kind}
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => api?.addShape(s.kind)}
            className="flex aspect-square flex-col items-center justify-center gap-1 rounded-lg border border-neutral-200 bg-white text-neutral-700 transition hover:border-salvaje hover:bg-neutral-50"
            title={s.label}
          >
            <span className="flex h-8 w-8 items-center justify-center text-salvaje">
              {s.preview}
            </span>
            <span className="text-[10px] font-medium">{s.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

function PreviewRect() {
  return (
    <svg width="28" height="20" viewBox="0 0 28 20" fill="currentColor" aria-hidden>
      <rect x="0" y="2" width="28" height="16" rx="2" />
    </svg>
  )
}
function PreviewCircle() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <circle cx="12" cy="12" r="10" />
    </svg>
  )
}
function PreviewLine() {
  return (
    <svg width="28" height="6" viewBox="0 0 28 6" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden>
      <line x1="2" y1="3" x2="26" y2="3" />
    </svg>
  )
}
function PreviewArrow() {
  return (
    <svg width="28" height="12" viewBox="0 0 28 12" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <line x1="2" y1="6" x2="22" y2="6" />
      <polyline points="18,2 24,6 18,10" />
    </svg>
  )
}
function PreviewStar() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <polygon points="12,2 14.7,8.6 22,9.2 16.5,14 18.2,21 12,17.5 5.8,21 7.5,14 2,9.2 9.3,8.6" />
    </svg>
  )
}
