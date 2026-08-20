'use client'

import { useState } from 'react'
import { useDraggable } from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import {
  ELEMENT_REGISTRY,
  ELEMENT_CATEGORIES,
  V2_BLOCK_REGISTRY,
} from './registry'
import type { ElementCategory } from './registry'
import type { ElementType } from './schema'
import type { BlockType as V2BlockType } from '../v2/schema'

type Tab = 'elementos' | 'bloques'
type Kind = 'captacion' | 'venta'

interface Props {
  kind: Kind
}

/**
 * Panel izquierdo del editor V3 (look idéntico a Systeme):
 * dos pestañas — Elementos (átomos) y Bloques (metodológicos).
 * Cada item es draggable con @dnd-kit (id `lib:elem:<type>` o `lib:method:<type>`).
 */
export function Library({ kind }: Props) {
  const [tab, setTab] = useState<Tab>('elementos')
  const [query, setQuery] = useState('')

  return (
    <aside className="sticky top-0 flex h-screen w-[260px] flex-shrink-0 flex-col overflow-hidden border-r border-neutral-200 bg-cream">
      <div className="flex items-center gap-1 border-b border-neutral-200 px-3 pt-3">
        <button
          type="button"
          onClick={() => setTab('elementos')}
          className={`flex-1 rounded-t-md px-2.5 py-2 text-[11.5px] font-bold uppercase tracking-[0.06em] transition-colors ${tab === 'elementos' ? 'bg-cream text-salvaje-deep border border-b-0 border-neutral-200' : 'text-neutral-500 hover:text-salvaje-deep'}`}
        >
          Elementos
        </button>
        <button
          type="button"
          onClick={() => setTab('bloques')}
          className={`flex-1 rounded-t-md px-2.5 py-2 text-[11.5px] font-bold uppercase tracking-[0.06em] transition-colors ${tab === 'bloques' ? 'bg-cream text-salvaje-deep border border-b-0 border-neutral-200' : 'text-neutral-500 hover:text-salvaje-deep'}`}
        >
          Bloques
        </button>
      </div>

      <div className="border-b border-neutral-200 px-3 py-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar…"
          className="w-full rounded-md border border-neutral-200 bg-off-white px-2.5 py-1.5 text-[12px] focus:border-salvaje-deep focus:outline-none"
        />
      </div>

      <div className="flex-1 overflow-y-auto px-2 py-3">
        {tab === 'elementos' ? <ElementosTab query={query} /> : <BloquesTab kind={kind} query={query} />}
      </div>
    </aside>
  )
}

function ElementosTab({ query }: { query: string }) {
  const q = query.trim().toLowerCase()
  return (
    <div className="space-y-4">
      {ELEMENT_CATEGORIES.map((cat) => {
        const items = (Object.values(ELEMENT_REGISTRY) as Array<typeof ELEMENT_REGISTRY[ElementType]>)
          .filter((m) => m.category === cat.key)
          .filter((m) => !q || m.label.toLowerCase().includes(q) || m.type.toLowerCase().includes(q))
        if (items.length === 0) return null
        return (
          <div key={cat.key}>
            <div className="px-1 pb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-neutral-400">
              {cat.label}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {items.map((m) => (
                <DraggableTile
                  key={m.type}
                  draggableId={`lib:elem:${m.type}`}
                  icon={m.icon}
                  label={m.label}
                />
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function BloquesTab({ kind, query }: { kind: Kind; query: string }) {
  const q = query.trim().toLowerCase()
  const all = Object.values(V2_BLOCK_REGISTRY)
  const filtered = all
    .filter((m) => m.kind === 'shared' || m.kind === kind)
    .filter((m) => m.category === 'captacion' || m.category === 'venta')
    .filter((m) => !q || m.label.toLowerCase().includes(q) || m.type.toLowerCase().includes(q))

  return (
    <div>
      <div className="px-1 pb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-neutral-400">
        {kind === 'venta' ? 'Bloques · Venta' : 'Bloques · Captación'}
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        {filtered.map((m) => (
          <DraggableTile
            key={m.type}
            draggableId={`lib:method:${m.type}`}
            icon={m.icon}
            label={m.label}
            wide
          />
        ))}
      </div>
    </div>
  )
}

function DraggableTile({ draggableId, icon, label, wide }: { draggableId: string; icon: string; label: string; wide?: boolean }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: draggableId })
  const style: React.CSSProperties = transform
    ? { transform: CSS.Translate.toString(transform), opacity: isDragging ? 0.5 : 1, cursor: 'grabbing', zIndex: 999 }
    : { cursor: 'grab' }
  return (
    <button
      ref={setNodeRef}
      type="button"
      {...attributes}
      {...listeners}
      style={style}
      className={`flex flex-col items-center justify-center gap-1.5 rounded-lg border border-neutral-200 bg-cream py-3 text-center transition-colors hover:border-salvaje-deep hover:bg-salvaje-faint ${wide ? 'px-2' : ''}`}
      title={`Arrastrar: ${label}`}
    >
      <span className="text-[18px]">{icon}</span>
      <span className="px-1 text-[10px] font-bold leading-tight text-neutral-700">{label}</span>
    </button>
  )
}
