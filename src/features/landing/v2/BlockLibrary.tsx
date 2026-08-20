'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  BLOCK_REGISTRY,
  CATEGORIES,
  blocksForKind,
  type BlockCategory,
} from './blockRegistry'
import type { BlockType } from './schema'

interface Props {
  open: boolean
  kind: 'captacion' | 'venta'
  onClose: () => void
  onPick: (type: BlockType) => void
}

/**
 * Modal de librería de bloques. Muestra todos los tipos disponibles para el
 * kind actual (captación o venta), categorizados con buscador.
 */
export function BlockLibrary({ open, kind, onClose, onPick }: Props) {
  const [query, setQuery] = useState('')
  const [activeCat, setActiveCat] = useState<BlockCategory | 'all'>('all')

  const available = blocksForKind(kind)
  const filtered = available.filter((t) => {
    const meta = BLOCK_REGISTRY[t]
    if (activeCat !== 'all' && meta.category !== activeCat) return false
    if (query.trim()) {
      const q = query.trim().toLowerCase()
      return meta.label.toLowerCase().includes(q) || meta.type.toLowerCase().includes(q)
    }
    return true
  })

  function pick(t: BlockType) {
    onPick(t)
    onClose()
    setQuery('')
    setActiveCat('all')
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="fixed inset-0 z-40 bg-neutral-900/40 backdrop-blur-sm" />
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            onClick={onClose}
          >
            <div onClick={(e) => e.stopPropagation()} className="flex max-h-[80vh] w-full max-w-3xl flex-col overflow-hidden rounded-[14px] border border-neutral-200 bg-cream shadow-2xl">
              <header className="border-b border-neutral-200 bg-salvaje-deep px-5 py-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-salvaje-pale">
                      Añadir bloque
                    </div>
                    <div className="mt-0.5 text-[15px] font-black text-cream">
                      Librería de bloques · {kind === 'captacion' ? 'Captación' : 'Venta'}
                    </div>
                  </div>
                  <button type="button" onClick={onClose} className="rounded-md border border-cream/25 bg-cream/10 px-2.5 py-1 text-[12px] font-bold text-cream hover:bg-cream/20">✕</button>
                </div>
                <input
                  autoFocus
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar bloque…"
                  className="mt-3 w-full rounded-md border border-cream/20 bg-cream/10 px-3 py-2 text-[13px] text-cream placeholder:text-cream/45 focus:border-cream/40 focus:outline-none"
                />
              </header>

              <div className="flex flex-wrap items-center gap-1.5 border-b border-neutral-200 bg-sand px-5 py-2">
                <button type="button" onClick={() => setActiveCat('all')} className={catBtn(activeCat === 'all')}>Todos</button>
                {CATEGORIES.filter((c) => c.key !== (kind === 'captacion' ? 'venta' : 'captacion')).map((c) => (
                  <button key={c.key} type="button" onClick={() => setActiveCat(c.key)} className={catBtn(activeCat === c.key)}>{c.label}</button>
                ))}
              </div>

              <div className="flex-1 overflow-y-auto px-4 py-4">
                {filtered.length === 0 ? (
                  <p className="py-12 text-center text-[12.5px] text-neutral-500">Sin coincidencias</p>
                ) : (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {filtered.map((t) => {
                      const meta = BLOCK_REGISTRY[t]
                      return (
                        <button key={t} type="button" onClick={() => pick(t)} className="group flex items-start gap-3 rounded-lg border border-neutral-200 bg-cream p-3 text-left transition-colors hover:border-salvaje-deep hover:bg-salvaje-faint">
                          <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-md bg-sand text-[16px] font-bold text-salvaje-deep group-hover:bg-cream">
                            {meta.icon}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-[12.5px] font-bold text-neutral-900">{meta.label}</div>
                            <div className="mt-0.5 text-[10.5px] uppercase tracking-[0.08em] text-neutral-400">{meta.category}</div>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

function catBtn(active: boolean) {
  return `rounded-full border px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.08em] transition-colors ${active ? 'border-salvaje-deep bg-salvaje-deep text-cream' : 'border-neutral-200 bg-cream text-neutral-700 hover:border-salvaje-deep'}`
}
