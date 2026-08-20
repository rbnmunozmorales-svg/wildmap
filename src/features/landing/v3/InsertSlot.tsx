'use client'

import { useEffect, useRef, useState } from 'react'
import { ELEMENT_REGISTRY, ELEMENT_CATEGORIES } from './registry'
import type { ElementType } from './schema'
import type { ElementCategory } from './registry'

interface Props {
  /** Llamado al elegir un tipo de elemento del picker. */
  onInsert: (type: ElementType) => void
  /** Si true, siempre visible (para inicio/final de columna vacía). */
  alwaysVisible?: boolean
  /** Tooltip / aria-label. */
  hint?: string
}

/**
 * Slot intersticial entre elementos de una columna. Renderiza una línea
 * horizontal con un botón "+" centrado. Por defecto sólo aparece al hover
 * sobre la columna padre (group/col); con `alwaysVisible` siempre visible.
 *
 * Al hacer clic, abre INLINE (no modal) el picker categorizado de elementos
 * justo debajo, empujando el contenido hacia abajo.
 */
export function InsertSlot({ onInsert, alwaysVisible, hint = 'Insertar elemento' }: Props) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement | null>(null)

  // Cierra al hacer clic fuera (excepto dentro del propio slot/picker)
  useEffect(() => {
    if (!open) return
    function onDocClick(e: MouseEvent) {
      if (!containerRef.current) return
      if (containerRef.current.contains(e.target as Node)) return
      setOpen(false)
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDocClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div
      ref={containerRef}
      onClick={(e) => e.stopPropagation()}
      className={`relative my-1 transition-opacity ${
        alwaysVisible || open ? 'opacity-100' : 'opacity-0 group-hover/col:opacity-100'
      }`}
    >
      {/* Línea horizontal con + centrado */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          setOpen((o) => !o)
        }}
        title={hint}
        className="group/slot relative flex h-6 w-full items-center justify-center"
      >
        {/* Línea de fondo */}
        <span
          className={`absolute left-0 right-0 top-1/2 h-px -translate-y-1/2 transition-colors ${
            open ? 'bg-salvaje-deep' : 'bg-salvaje-pale group-hover/slot:bg-salvaje-mid'
          }`}
        />
        {/* + circular centrado */}
        <span
          className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-full text-[14px] font-bold ring-2 ring-cream shadow-md transition-all ${
            open
              ? 'rotate-45 bg-salvaje-deep text-cream'
              : 'bg-salvaje-deep text-cream group-hover/slot:bg-salvaje-mid'
          }`}
        >
          +
        </span>
        {/* Hint inline visible al hover */}
        <span className="pointer-events-none absolute right-2 hidden text-[10px] font-bold uppercase tracking-[0.08em] text-salvaje-deep group-hover/slot:inline">
          {hint}
        </span>
      </button>

      {/* Picker INLINE (debajo de la línea, en el flujo de la columna) */}
      {open && (
        <InsertElementPickerInline
          onPick={(t) => {
            onInsert(t)
            setOpen(false)
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  )
}

// ─── Picker inline (no es un modal/popover absoluto) ─────────────────────────

function InsertElementPickerInline({
  onPick,
  onClose,
}: {
  onPick: (type: ElementType) => void
  onClose: () => void
}) {
  const [query, setQuery] = useState('')
  const [activeCat, setActiveCat] = useState<ElementCategory | 'all'>('all')

  const q = query.trim().toLowerCase()
  const items = (Object.values(ELEMENT_REGISTRY) as Array<typeof ELEMENT_REGISTRY[ElementType]>)
    .filter((m) => activeCat === 'all' || m.category === activeCat)
    .filter(
      (m) =>
        !q || m.label.toLowerCase().includes(q) || m.type.toLowerCase().includes(q)
    )

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="mx-auto mt-2 w-full max-w-[480px] overflow-hidden rounded-lg border border-neutral-200 bg-cream shadow-lg"
    >
      {/* Header con buscador */}
      <div className="border-b border-neutral-200 bg-salvaje-deep px-3 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-cream">
            + Insertar elemento
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-cream/25 bg-cream/15 px-2 py-0.5 text-[10px] font-bold text-cream hover:bg-cream/25"
          >
            ✕
          </button>
        </div>
        <input
          autoFocus
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar…"
          className="mt-2 w-full rounded-md border border-cream/20 bg-cream/10 px-2.5 py-1.5 text-[12px] text-cream placeholder:text-cream/45 focus:border-cream/40 focus:outline-none"
        />
      </div>

      {/* Tabs de categoría */}
      <div className="flex flex-wrap items-center gap-1 border-b border-neutral-200 bg-sand px-2 py-1.5">
        <button
          type="button"
          onClick={() => setActiveCat('all')}
          className={catBtn(activeCat === 'all')}
        >
          Todos
        </button>
        {ELEMENT_CATEGORIES.map((c) => (
          <button
            key={c.key}
            type="button"
            onClick={() => setActiveCat(c.key)}
            className={catBtn(activeCat === c.key)}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Grid de elementos */}
      <div className="max-h-[280px] overflow-y-auto px-2 py-2">
        {items.length === 0 ? (
          <p className="py-8 text-center text-[12px] text-neutral-500">
            Sin coincidencias
          </p>
        ) : (
          <div className="grid grid-cols-4 gap-1.5">
            {items.map((m) => (
              <button
                key={m.type}
                type="button"
                onClick={() => onPick(m.type)}
                className="flex flex-col items-center gap-1 rounded-md border border-neutral-200 bg-cream px-1.5 py-2 text-center transition-colors hover:border-salvaje-deep hover:bg-salvaje-faint"
              >
                <span className="text-[18px]">{m.icon}</span>
                <span className="text-[10px] font-bold leading-tight text-neutral-700">
                  {m.label}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function catBtn(active: boolean): string {
  return `rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] transition-colors ${
    active
      ? 'border-salvaje-deep bg-salvaje-deep text-cream'
      : 'border-neutral-200 bg-cream text-neutral-700 hover:border-salvaje-deep'
  }`
}
