'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  bulkDeleteLeads,
  bulkMoveStage,
  bulkAddTag,
} from '../services/leadsService'
import { STAGE_COLOR_CLASSES, type PipelineStage } from '../types/lead'

interface Props {
  selectedIds: string[]
  stages: PipelineStage[]
  onClear: () => void
}

/**
 * Toolbar flotante (bottom-fixed) que aparece cuando hay 1+ leads
 * seleccionados con checkbox. Estilo GoHighLevel bulk actions:
 *  - Move to stage   (selector inline)
 *  - Add tag         (input)
 *  - Delete          (con confirm)
 */
export function BulkActionsBar({ selectedIds, stages, onClear }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [openStage, setOpenStage] = useState(false)
  const [openTag, setOpenTag] = useState(false)
  const [tagInput, setTagInput] = useState('')
  const [error, setError] = useState<string | null>(null)

  function moveToStage(stageId: string) {
    setError(null)
    startTransition(async () => {
      const res = await bulkMoveStage({ leadIds: selectedIds, stageId })
      if (!res.success) setError(res.error ?? 'Error al mover')
      else {
        setOpenStage(false)
        onClear()
        router.refresh()
      }
    })
  }

  function addTag() {
    const t = tagInput.trim()
    if (!t) return
    setError(null)
    startTransition(async () => {
      const res = await bulkAddTag({ leadIds: selectedIds, tag: t })
      if (!res.success) setError(res.error ?? 'Error al etiquetar')
      else {
        setOpenTag(false)
        setTagInput('')
        onClear()
        router.refresh()
      }
    })
  }

  function bulkDelete() {
    if (
      !confirm(
        `¿Eliminar ${selectedIds.length} lead${selectedIds.length === 1 ? '' : 's'}? Esta acción no se puede deshacer.`
      )
    )
      return
    setError(null)
    startTransition(async () => {
      const res = await bulkDeleteLeads({ leadIds: selectedIds })
      if (!res.success) setError(res.error ?? 'Error al eliminar')
      else {
        onClear()
        router.refresh()
      }
    })
  }

  return (
    <div className="fixed bottom-6 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-full border border-neutral-200 bg-cream px-2 py-1.5 shadow-[0_8px_32px_rgba(0,0,0,0.12)]">
      <span className="rounded-full bg-salvaje-deep px-2.5 py-0.5 text-[11px] font-bold text-cream">
        {selectedIds.length} seleccionados
      </span>

      {/* Move to stage */}
      <div className="relative">
        <button
          type="button"
          onClick={() => {
            setOpenStage((o) => !o)
            setOpenTag(false)
          }}
          disabled={isPending}
          className="rounded-full px-3 py-1 text-[11.5px] font-bold text-neutral-700 hover:bg-salvaje-faint hover:text-salvaje-deep disabled:opacity-50"
        >
          ⇄ Mover a etapa
        </button>
        {openStage && (
          <div className="absolute bottom-[calc(100%+8px)] left-0 w-56 overflow-hidden rounded-[12px] border border-neutral-200 bg-cream shadow-md">
            {stages.map((s) => {
              const cls = STAGE_COLOR_CLASSES[s.color]
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => moveToStage(s.id)}
                  className="flex w-full items-center gap-2 border-b border-neutral-200 px-3 py-2 text-left text-[12.5px] last:border-0 hover:bg-salvaje-faint"
                >
                  <span className={`h-2 w-2 rounded-full ${cls.bar}`} />
                  <span className="font-bold text-neutral-700">{s.name}</span>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Add tag */}
      <div className="relative">
        <button
          type="button"
          onClick={() => {
            setOpenTag((o) => !o)
            setOpenStage(false)
          }}
          disabled={isPending}
          className="rounded-full px-3 py-1 text-[11.5px] font-bold text-neutral-700 hover:bg-salvaje-faint hover:text-salvaje-deep disabled:opacity-50"
        >
          # Añadir etiqueta
        </button>
        {openTag && (
          <div className="absolute bottom-[calc(100%+8px)] left-0 flex w-64 gap-1 rounded-[12px] border border-neutral-200 bg-cream p-2 shadow-md">
            <input
              type="text"
              autoFocus
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  addTag()
                }
              }}
              placeholder="Nueva etiqueta…"
              className="flex-1 rounded-[8px] border border-neutral-200 bg-cream px-2.5 py-1.5 text-[12px] focus:border-salvaje-deep focus:outline-none"
            />
            <button
              type="button"
              onClick={addTag}
              className="rounded-[8px] bg-salvaje-deep px-2.5 py-1.5 text-[11px] font-bold text-cream hover:bg-salvaje-mid"
            >
              Aplicar
            </button>
          </div>
        )}
      </div>

      {/* Delete */}
      <button
        type="button"
        onClick={bulkDelete}
        disabled={isPending}
        className="rounded-full px-3 py-1 text-[11.5px] font-bold text-status-red hover:bg-status-red-bg disabled:opacity-50"
      >
        🗑 Eliminar
      </button>

      <span className="mx-1 h-4 w-px bg-neutral-200" />

      <button
        type="button"
        onClick={onClear}
        className="rounded-full px-3 py-1 text-[11.5px] font-bold text-neutral-500 hover:text-salvaje-deep"
      >
        Limpiar
      </button>

      {error && (
        <span className="ml-2 rounded bg-status-red-bg px-2 py-0.5 text-[10.5px] text-status-red">
          {error}
        </span>
      )}
    </div>
  )
}
