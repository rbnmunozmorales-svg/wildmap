'use client'

import { useEffect, useState, useTransition } from 'react'
import { updateSlide } from '../../services/deckCRUD'
import { refinarGuionSlide } from '../../services/generateDeck'
import type { Slide } from '../../types'

/**
 * Modal del guión del presentador + indicaciones de dirección.
 * Reemplaza el SidePanel permanente — ahora solo aparece cuando el
 * usuario pulsa el icono micrófono en la esquina del editor.
 */
export function NotesModal({
  slide,
  onClose,
  onRefresh,
}: {
  slide: Slide
  onClose: () => void
  onRefresh: () => void
}) {
  const [script, setScript] = useState(slide.script_text ?? '')
  const [direction, setDirection] = useState(slide.direction_notes ?? '')
  const [refining, setRefining] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [savedAt, setSavedAt] = useState(0)
  const [, startSave] = useTransition()
  const [refineDirective, setRefineDirective] = useState('')

  // Re-sincronizar si cambia el slide (navegación con flechas mientras
  // el modal está abierto)
  useEffect(() => {
    setScript(slide.script_text ?? '')
    setDirection(slide.direction_notes ?? '')
  }, [slide.id, slide.script_text, slide.direction_notes])

  // Esc cierra
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  function persist(patch: { script_text?: string; direction_notes?: string }) {
    setError(null)
    startSave(async () => {
      const res = await updateSlide({ id: slide.id, ...patch })
      if (res.success) {
        setSavedAt(Date.now())
        onRefresh()
      } else {
        setError(res.error ?? 'Error al guardar')
      }
    })
  }

  async function handleRefine() {
    setRefining(true)
    setError(null)
    const res = await refinarGuionSlide(
      slide.id,
      refineDirective.trim() || undefined
    )
    setRefining(false)
    if (res.success) {
      setRefineDirective('')
      onRefresh()
    } else {
      setError(res.error ?? 'Error al refinar')
    }
  }

  const showSaved = Date.now() - savedAt < 2000

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl rounded-2xl bg-cream p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-salvaje-deep">
              🎙 Guión y dirección
            </h2>
            <p className="text-[12px] text-neutral-500">
              Notas privadas para presentar — no aparecen en el slide.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-200 text-[14px] text-neutral-700 hover:bg-neutral-300"
            title="Cerrar (Esc)"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="mb-3 rounded-md border border-status-red/30 bg-status-red-bg px-3 py-2 text-[12px] text-status-red">
            {error}
          </div>
        )}

        <div className="mb-4">
          <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-salvaje-mid">
            Guión del presentador
          </label>
          <textarea
            rows={6}
            value={script}
            onChange={(e) => setScript(e.target.value)}
            onBlur={() =>
              script !== (slide.script_text ?? '') &&
              persist({ script_text: script })
            }
            placeholder="Lo que vas a decir cuando muestres este slide…"
            className="block w-full resize-y rounded-md border border-neutral-300 bg-white px-3 py-2 text-[13px] focus:border-salvaje-deep focus:outline-none focus:ring-1 focus:ring-salvaje-deep"
          />
        </div>

        <div className="mb-4 rounded-md border border-salvaje-pale bg-salvaje-faint p-3">
          <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-salvaje-mid">
            ✦ Refinar con IA
          </div>
          <input
            type="text"
            value={refineDirective}
            onChange={(e) => setRefineDirective(e.target.value)}
            placeholder="Más urgencia · más cercano · más corto…"
            className="block w-full rounded-md border border-neutral-200 bg-white px-2.5 py-1.5 text-[12px] focus:border-salvaje-deep focus:outline-none"
          />
          <button
            type="button"
            onClick={handleRefine}
            disabled={refining}
            className="mt-2 w-full rounded-md bg-salvaje-deep py-2 text-[12px] font-bold text-cream transition hover:bg-salvaje-mid disabled:opacity-50"
          >
            {refining ? 'Refinando…' : 'Aplicar refinamiento'}
          </button>
        </div>

        <div>
          <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-salvaje-mid">
            Indicaciones de dirección
          </label>
          <textarea
            rows={3}
            value={direction}
            onChange={(e) => setDirection(e.target.value)}
            onBlur={() =>
              direction !== (slide.direction_notes ?? '') &&
              persist({ direction_notes: direction })
            }
            placeholder="[Pausa dramática] [Mirar a cámara] [Bajar la voz]…"
            className="block w-full resize-y rounded-md border border-salvaje-pale/60 bg-salvaje-faint px-2.5 py-2 text-[12px] font-bold text-salvaje-deep focus:border-salvaje-deep focus:outline-none"
          />
        </div>

        {showSaved && (
          <p className="mt-3 text-center text-[11px] font-bold text-status-green">
            ✓ Guardado
          </p>
        )}
      </div>
    </div>
  )
}
