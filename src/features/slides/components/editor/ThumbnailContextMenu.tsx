'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import {
  duplicateSlide,
  addBlankSlideAfter,
  deleteSlide,
  moveSlide,
} from '../../services/deckCRUD'

/**
 * Menú contextual sobre una miniatura del carrusel inferior. Estilo
 * Canva — fondo blanco, sombra suave, items con icono+texto, "Eliminar"
 * en rojo.
 *
 * Se invoca de dos formas:
 *   1. Click en los 3 puntos (···) que aparecen en hover sobre la
 *      miniatura → ancla al botón.
 *   2. Right-click sobre la miniatura → ancla a la posición del cursor.
 *
 * Al cerrarse llama `onClose`. La operación seleccionada dispara
 * `onAction(...)` para que el caller pueda navegar al neighbor o
 * forzar router.refresh.
 */

interface Props {
  slideId: string
  isFirst: boolean
  isLast: boolean
  /** Posición absoluta en pantalla (px desde viewport top-left). */
  anchorX: number
  anchorY: number
  /** Llamado tras cualquier acción exitosa, con info para navegar. */
  onAction: (
    action:
      | { type: 'duplicate'; newSlideId: string }
      | { type: 'addAfter'; newSlideId: string }
      | { type: 'delete'; neighborId: string | null }
      | { type: 'move' }
  ) => void
  onClose: () => void
}

export function ThumbnailContextMenu({
  slideId,
  isFirst,
  isLast,
  anchorX,
  anchorY,
  onAction,
  onClose,
}: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [isPending, startTransition] = useTransition()
  const [confirmDelete, setConfirmDelete] = useState(false)

  // Cerrar al click fuera + Esc
  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!ref.current) return
      if (!ref.current.contains(e.target as Node)) onClose()
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  // Ajustar posición para que no se salga por la derecha o por abajo.
  // El menú mide aprox 220×220. Si el anchor cae en los últimos 250px
  // del viewport, lo ofrecemos hacia la izquierda/arriba.
  const W = 220
  const H = 240
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280
  const vh = typeof window !== 'undefined' ? window.innerHeight : 720
  const left = Math.min(anchorX, vw - W - 8)
  const top = anchorY + H > vh ? Math.max(8, anchorY - H) : anchorY

  function run<A extends { success: boolean; error?: string }>(
    fn: () => Promise<A>,
    onSuccess: (res: A) => void
  ) {
    startTransition(async () => {
      const res = await fn()
      if (res.success) {
        onSuccess(res)
      } else {
        // Error visible en consola — no spam con alerts dentro del editor.
        console.error('[thumbnail menu]', res.error)
        alert(res.error ?? 'Error')
      }
      onClose()
    })
  }

  function handleDuplicate() {
    run(() => duplicateSlide(slideId), (res) => {
      if (res.newSlideId) onAction({ type: 'duplicate', newSlideId: res.newSlideId })
    })
  }
  function handleAddAfter() {
    run(() => addBlankSlideAfter(slideId), (res) => {
      if (res.newSlideId) onAction({ type: 'addAfter', newSlideId: res.newSlideId })
    })
  }
  function handleConfirmDelete() {
    run(() => deleteSlide(slideId), (res) => {
      onAction({ type: 'delete', neighborId: res.neighborId ?? null })
    })
  }
  function handleMoveLeft() {
    if (isFirst) return
    run(() => moveSlide(slideId, 'left'), () => onAction({ type: 'move' }))
  }
  function handleMoveRight() {
    if (isLast) return
    run(() => moveSlide(slideId, 'right'), () => onAction({ type: 'move' }))
  }

  return (
    <div
      ref={ref}
      className="fixed z-[70] w-[220px] overflow-hidden rounded-lg border border-neutral-200 bg-white"
      style={{ left, top, boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}
      onMouseDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
    >
      {!confirmDelete ? (
        <div className="py-1">
          <MenuItem
            icon={<CopyIcon />}
            label="Duplicar slide"
            onClick={handleDuplicate}
            disabled={isPending}
          />
          <MenuItem
            icon={<PlusIcon />}
            label="Añadir slide después"
            onClick={handleAddAfter}
            disabled={isPending}
          />
          <MenuItem
            icon={<ArrowLeftIcon />}
            label="Mover a la izquierda"
            onClick={handleMoveLeft}
            disabled={isFirst || isPending}
          />
          <MenuItem
            icon={<ArrowRightIcon />}
            label="Mover a la derecha"
            onClick={handleMoveRight}
            disabled={isLast || isPending}
          />
          <div className="my-1 h-px bg-neutral-200" />
          <MenuItem
            icon={<TrashIcon />}
            label="Eliminar slide"
            onClick={() => setConfirmDelete(true)}
            disabled={isPending}
            danger
          />
        </div>
      ) : (
        <div className="p-3">
          <p className="mb-3 text-[12.5px] text-neutral-700">
            ¿Seguro que quieres eliminar esta slide?
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setConfirmDelete(false)}
              disabled={isPending}
              className="flex-1 rounded-md border border-neutral-200 bg-white px-2 py-1.5 text-[11px] font-bold text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleConfirmDelete}
              disabled={isPending}
              className="flex-1 rounded-md bg-status-red px-2 py-1.5 text-[11px] font-bold text-white hover:bg-status-red/90 disabled:opacity-50"
            >
              {isPending ? 'Eliminando…' : 'Eliminar'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function MenuItem({
  icon,
  label,
  onClick,
  disabled,
  danger,
}: {
  icon: React.ReactNode
  label: string
  onClick: () => void
  disabled?: boolean
  danger?: boolean
}) {
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      disabled={disabled}
      className={`flex w-full items-center gap-2.5 px-3 py-2 text-left transition ${
        disabled
          ? 'cursor-not-allowed opacity-30'
          : danger
            ? 'text-status-red hover:bg-status-red-bg'
            : 'text-neutral-800 hover:bg-[#F5F5F5]'
      }`}
    >
      <span className="flex h-4 w-4 items-center justify-center">{icon}</span>
      <span className="flex-1 text-[12.5px]">{label}</span>
    </button>
  )
}

// ─── Iconos ────────────────────────────────────────────────────────

function CopyIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden>
      <rect x="3.5" y="3.5" width="8" height="8" rx="1" />
      <path d="M2 9V2.5C2 1.95 2.45 1.5 3 1.5H9" />
    </svg>
  )
}
function PlusIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden>
      <line x1="7" y1="2" x2="7" y2="12" />
      <line x1="2" y1="7" x2="12" y2="7" />
    </svg>
  )
}
function TrashIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden>
      <path d="M2 4h10" />
      <path d="M5 4V2.5h4V4" />
      <path d="M3 4l.5 8c0 .5.5 1 1 1h5c.5 0 1-.5 1-1L11 4" />
    </svg>
  )
}
function ArrowLeftIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <line x1="11" y1="7" x2="3" y2="7" />
      <polyline points="6 4 3 7 6 10" />
    </svg>
  )
}
function ArrowRightIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <line x1="3" y1="7" x2="11" y2="7" />
      <polyline points="8 4 11 7 8 10" />
    </svg>
  )
}
