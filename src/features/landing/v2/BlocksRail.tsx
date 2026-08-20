'use client'

import { useState } from 'react'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Block } from './schema'
import { BLOCK_REGISTRY } from './blockRegistry'

interface Props {
  blocks: Block[]
  activeId: string | null
  headerLabel?: string
  onSelect: (id: string) => void
  onReorder: (next: Block[]) => void
  onToggleVisibility: (id: string) => void
  onDuplicate: (id: string) => void
  onRemove: (id: string) => void
  onOpenLibrary: () => void
}

/**
 * Panel lateral con drag-and-drop real (@dnd-kit). Cada bloque muestra su
 * icono, label y acciones rápidas (eye, duplicar, borrar).
 */
export function BlocksRail({
  blocks,
  activeId,
  headerLabel = 'Bloques de la página',
  onSelect,
  onReorder,
  onToggleVisibility,
  onDuplicate,
  onRemove,
  onOpenLibrary,
}: Props) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  function handleDragEnd(e: DragEndEvent) {
    const { active, over } = e
    if (!over || active.id === over.id) return
    const oldIdx = blocks.findIndex((b) => b.id === active.id)
    const newIdx = blocks.findIndex((b) => b.id === over.id)
    if (oldIdx < 0 || newIdx < 0) return
    onReorder(arrayMove(blocks, oldIdx, newIdx))
  }

  return (
    <aside className="sticky top-4 flex h-[calc(100vh-200px)] w-[300px] flex-shrink-0 flex-col overflow-hidden rounded-[14px] border border-neutral-200 bg-cream shadow-[0_1px_3px_rgba(36, 75, 75,0.04)]">
      <div className="flex items-center justify-between border-b border-neutral-200 bg-salvaje-deep px-4 py-3">
        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-cream">{headerLabel}</span>
        <span className="rounded-full border border-cream/25 bg-cream/15 px-2.5 py-0.5 text-[10px] font-bold text-cream">
          {blocks.filter((b) => !b.hidden).length}/{blocks.length}
        </span>
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={blocks.map((b) => b.id)} strategy={verticalListSortingStrategy}>
          <nav className="flex-1 overflow-y-auto px-2 py-3">
            <ul className="flex flex-col gap-1">
              {blocks.map((b, idx) => (
                <SortableItem
                  key={b.id}
                  block={b}
                  index={idx}
                  isActive={activeId === b.id}
                  onSelect={onSelect}
                  onToggleVisibility={onToggleVisibility}
                  onDuplicate={onDuplicate}
                  onRemove={onRemove}
                />
              ))}
            </ul>
          </nav>
        </SortableContext>
      </DndContext>

      <button
        type="button"
        onClick={onOpenLibrary}
        className="border-t border-neutral-200 bg-sand px-4 py-3 text-left text-[12px] font-bold uppercase tracking-[0.1em] text-salvaje-deep transition-colors hover:bg-salvaje-faint"
      >
        + Añadir bloque
      </button>
    </aside>
  )
}

function SortableItem({
  block,
  index,
  isActive,
  onSelect,
  onToggleVisibility,
  onDuplicate,
  onRemove,
}: {
  block: Block
  index: number
  isActive: boolean
  onSelect: (id: string) => void
  onToggleVisibility: (id: string) => void
  onDuplicate: (id: string) => void
  onRemove: (id: string) => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: block.id })
  const meta = BLOCK_REGISTRY[block.type]
  const [confirming, setConfirming] = useState(false)

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  }

  return (
    <li ref={setNodeRef} style={style}>
      <div
        className={`group flex items-center gap-1.5 rounded-[8px] px-1.5 py-1.5 transition-colors ${
          isActive ? 'bg-salvaje-faint' : 'hover:bg-sand'
        } ${block.hidden ? 'opacity-50' : ''}`}
      >
        <button
          type="button"
          {...attributes}
          {...listeners}
          className="cursor-grab touch-none rounded p-1 text-neutral-300 transition-colors hover:text-salvaje-deep active:cursor-grabbing"
          title="Arrastrar"
          aria-label="Arrastrar para reordenar"
        >
          <svg width="12" height="14" viewBox="0 0 12 14" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="3" cy="3" r="1" fill="currentColor" />
            <circle cx="3" cy="7" r="1" fill="currentColor" />
            <circle cx="3" cy="11" r="1" fill="currentColor" />
            <circle cx="9" cy="3" r="1" fill="currentColor" />
            <circle cx="9" cy="7" r="1" fill="currentColor" />
            <circle cx="9" cy="11" r="1" fill="currentColor" />
          </svg>
        </button>

        <button
          type="button"
          onClick={() => onSelect(block.id)}
          className="flex flex-1 items-center gap-2 text-left"
        >
          <span className={`flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-md text-[11px] font-bold ${isActive ? 'bg-salvaje-deep text-cream' : 'bg-sand text-salvaje-deep'}`}>
            {meta.icon}
          </span>
          <div className="min-w-0 flex-1">
            <div className={`truncate text-[12.5px] font-bold ${isActive ? 'text-salvaje-deep' : 'text-neutral-900'}`}>
              {meta.label}
            </div>
            <div className="truncate text-[9.5px] uppercase tracking-[0.08em] text-neutral-400">
              {String(index + 1).padStart(2, '0')} · {meta.category}
            </div>
          </div>
        </button>

        <button type="button" onClick={() => onToggleVisibility(block.id)} className="rounded p-1 text-neutral-400 transition-colors hover:bg-cream hover:text-salvaje-deep" title={block.hidden ? 'Mostrar' : 'Ocultar'}>
          <span className="text-[11px]">{block.hidden ? '○' : '●'}</span>
        </button>

        <button type="button" onClick={() => onDuplicate(block.id)} className="rounded p-1 text-neutral-400 transition-colors hover:bg-cream hover:text-salvaje-deep" title="Duplicar">
          <span className="text-[11px]">⧉</span>
        </button>

        {confirming ? (
          <div className="flex gap-0.5">
            <button type="button" onClick={() => { onRemove(block.id); setConfirming(false) }} className="rounded bg-status-red px-1.5 py-0.5 text-[10px] font-bold text-cream" title="Confirmar">✓</button>
            <button type="button" onClick={() => setConfirming(false)} className="rounded bg-neutral-200 px-1.5 py-0.5 text-[10px] font-bold text-neutral-700" title="Cancelar">✕</button>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirming(true)} className="rounded p-1 text-neutral-400 transition-colors hover:bg-cream hover:text-status-red" title="Eliminar">
            <span className="text-[11px]">🗑</span>
          </button>
        )}
      </div>
    </li>
  )
}
