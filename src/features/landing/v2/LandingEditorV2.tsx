'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { BlocksRail } from './BlocksRail'
import { BlocksCanvas } from './BlocksCanvas'
import { BlockDrawer } from './BlockDrawer'
import { BlockLibrary } from './BlockLibrary'
import {
  saveBlocks,
  generateAllBlocks,
  regenerateOneBlock,
  addBlockManually,
  applyGlobalDirective,
} from './blocksService'
import { newBlock } from './blockRegistry'
import type { Block, BlockType } from './schema'
import type { BrandColors } from '../components/landingTheme'

interface Props {
  launchId: string
  kind: 'captacion' | 'venta'
  initialBlocks: Block[]
  brand: BrandColors
  publishStatus: 'DRAFT' | 'PUBLISHED'
  slug: string | null
  publishedAt: string | null
  globalDirectives: string | null
  onPublish: () => Promise<{ success: boolean; error?: string; slug?: string }>
  onUnpublish: () => Promise<{ success: boolean; error?: string }>
  /** Pública URL prefix (ej. '/' para captación, '/venta/' para venta) */
  publicPrefix: string
}

export function LandingEditorV2({
  launchId,
  kind,
  initialBlocks,
  brand,
  publishStatus,
  slug,
  publishedAt,
  globalDirectives: initialDirective,
  onPublish,
  onUnpublish,
  publicPrefix,
}: Props) {
  const [blocks, setBlocks] = useState<Block[]>(initialBlocks)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [editing, setEditing] = useState<Block | null>(null)
  const [libraryOpen, setLibraryOpen] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [layoutDirty, setLayoutDirty] = useState(false)
  const [layoutSaving, setLayoutSaving] = useState(false)
  const [directive, setDirective] = useState(initialDirective ?? '')
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [flash, setFlash] = useState<string | null>(null)
  const canvasRef = useRef<HTMLDivElement | null>(null)

  const filled = blocks.length > 0
  const isPublished = publishStatus === 'PUBLISHED' && !!slug
  const publicUrl =
    slug && typeof window !== 'undefined'
      ? `${window.location.origin}${publicPrefix}${slug}`
      : slug
        ? `${publicPrefix}${slug}`
        : null

  // Auto-save layout cambios (debounced 600ms)
  useEffect(() => {
    if (!layoutDirty) return
    setLayoutSaving(true)
    const id = setTimeout(async () => {
      await saveBlocks(launchId, kind, blocks)
      setLayoutDirty(false)
      setLayoutSaving(false)
    }, 600)
    return () => clearTimeout(id)
  }, [blocks, layoutDirty, launchId, kind])

  function selectBlock(id: string) { setActiveId(id) }

  function jumpToBlock(id: string) {
    setActiveId(id)
    const el = document.getElementById(`block-${id}`)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function reorder(next: Block[]) {
    setBlocks(next)
    setLayoutDirty(true)
  }

  function toggleVisibility(id: string) {
    setBlocks(blocks.map((b) => (b.id === id ? { ...b, hidden: !b.hidden } : b)))
    setLayoutDirty(true)
  }

  function duplicate(id: string) {
    const idx = blocks.findIndex((b) => b.id === id)
    if (idx < 0) return
    const original = blocks[idx]
    const copy = newBlock(original.type)
    // Copia el data
    const next = [...blocks]
    const newBlk = { ...copy, data: JSON.parse(JSON.stringify(original.data)) } as Block
    next.splice(idx + 1, 0, newBlk)
    setBlocks(next)
    setLayoutDirty(true)
    setActiveId(newBlk.id)
  }

  function remove(id: string) {
    setBlocks(blocks.filter((b) => b.id !== id))
    setLayoutDirty(true)
  }

  function pickFromLibrary(type: BlockType) {
    startTransition(async () => {
      const res = await addBlockManually(launchId, kind, type, activeId)
      if (res.success && res.blocks) {
        setBlocks(res.blocks)
        setLayoutDirty(false)
        // El último bloque añadido es el nuevo (no necesariamente, pero suele serlo)
        const added = res.blocks.find((b) => !blocks.some((existing) => existing.id === b.id))
        if (added) {
          setActiveId(added.id)
          setEditing(added)
        }
      } else {
        setError(res.error ?? 'Error al añadir bloque')
      }
    })
  }

  function editBlock(id: string) {
    const blk = blocks.find((b) => b.id === id)
    if (blk) {
      setActiveId(id)
      setEditing(blk)
    }
  }

  function onSaveDrawer(updated: Block) {
    setBlocks(blocks.map((b) => (b.id === updated.id ? updated : b)))
    setLayoutDirty(true)
  }

  function regenerate(id: string, sectionDirective?: string) {
    setBusyId(id)
    setError(null)
    startTransition(async () => {
      const res = await regenerateOneBlock(launchId, kind, id, sectionDirective ?? null)
      setBusyId(null)
      if (res.success && res.block) {
        setBlocks((prev) => prev.map((b) => (b.id === id ? res.block! : b)))
      } else {
        setError(res.error ?? 'Error al regenerar')
      }
    })
  }

  function generateAll() {
    setError(null)
    startTransition(async () => {
      const res = await generateAllBlocks(launchId, kind)
      if (res.success && res.blocks) {
        setBlocks(res.blocks)
        setLayoutDirty(false)
      } else {
        setError(res.error ?? 'Error al generar')
      }
    })
  }

  function applyDirective() {
    setError(null); setFlash(null)
    startTransition(async () => {
      const res = await applyGlobalDirective(launchId, kind, directive)
      if (res.success) {
        setFlash('Directivas aplicadas. Landing regenerada.')
        setTimeout(() => window.location.reload(), 600)
      } else {
        setError(res.error ?? 'Error al aplicar directivas')
      }
    })
  }

  function publish() {
    setError(null)
    startTransition(async () => {
      const res = await onPublish()
      if (res.success) window.location.reload()
      else setError(res.error ?? 'Error al publicar')
    })
  }

  function unpublish() {
    setError(null)
    startTransition(async () => {
      const res = await onUnpublish()
      if (res.success) window.location.reload()
      else setError(res.error ?? 'Error al despublicar')
    })
  }

  function copyUrl() {
    if (publicUrl) {
      navigator.clipboard.writeText(publicUrl)
      setFlash('URL copiada')
      setTimeout(() => setFlash(null), 1500)
    }
  }

  return (
    <div className="space-y-4">
      {/* Top bar — directiva + publicación */}
      <div className="rounded-[14px] border border-neutral-200 bg-cream shadow-[0_1px_3px_rgba(36, 75, 75,0.04)]">
        <div className="flex flex-wrap items-center gap-3 border-b border-neutral-200 bg-salvaje-deep px-5 py-3">
          <div className="flex flex-1 items-center gap-2.5">
            <span className="text-base">✦</span>
            <input
              type="text"
              value={directive}
              onChange={(e) => setDirective(e.target.value)}
              placeholder="Pídele a la IA: paleta más cálida · más urgencia · acortar copy…"
              disabled={pending}
              className="flex-1 bg-transparent text-[13.5px] text-cream placeholder:text-cream/45 focus:outline-none"
              onKeyDown={(e) => {
                if (e.key === 'Enter') applyDirective()
              }}
            />
            <button type="button" onClick={applyDirective} disabled={pending || !filled} className="rounded-md border border-cream/30 bg-cream/15 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.06em] text-cream hover:bg-cream/25 disabled:opacity-50">
              {pending ? 'Aplicando…' : 'Aplicar'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 px-5 py-3">
          <div className="flex flex-1 items-center gap-3">
            <span className={`flex h-8 w-8 items-center justify-center rounded-full text-base ${isPublished ? 'bg-status-green-bg text-status-green' : filled ? 'bg-sand text-neutral-500' : 'bg-neutral-100 text-neutral-300'}`}>
              {isPublished ? (kind === 'venta' ? '🛒' : '🌍') : filled ? '⏸' : '○'}
            </span>
            <div className="min-w-0">
              <div className="text-[12px] font-bold uppercase tracking-upper text-neutral-500">
                {isPublished ? 'Publicada' : filled ? 'Borrador listo' : 'Sin generar'}
              </div>
              <div className="mt-0.5 truncate text-[12.5px] text-neutral-700">
                {isPublished && publicUrl ? (
                  <span className="font-mono text-salvaje-deep">{publicUrl.replace(/^https?:\/\//, '')}</span>
                ) : isPublished ? 'Sin URL' : filled ? 'Pulsa Publicar para activar la URL pública' : 'Genera la landing para empezar'}
                {publishedAt && isPublished && (
                  <span className="ml-2 text-[11px] text-neutral-400">desde {new Date(publishedAt).toLocaleDateString('es-ES')}</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!filled && (
              <button type="button" onClick={generateAll} disabled={pending} className="btn-primary">
                {pending ? 'Generando…' : `✦ Generar ${kind === 'venta' ? 'venta' : 'captación'} con IA`}
              </button>
            )}
            {filled && !isPublished && (
              <button type="button" onClick={publish} disabled={pending} className="btn-primary">
                {pending ? 'Publicando…' : '🌍 Publicar'}
              </button>
            )}
            {isPublished && (
              <>
                <button type="button" onClick={copyUrl} className="act-btn">📋 Copiar</button>
                {publicUrl && <a href={publicUrl} target="_blank" rel="noopener noreferrer" className="act-btn">↗ Abrir</a>}
                <button type="button" onClick={unpublish} disabled={pending} className="act-btn">{pending ? '…' : 'Despublicar'}</button>
              </>
            )}
          </div>
        </div>

        <AnimatePresence>
          {(error || flash) && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
              className={`px-5 py-2 text-[12px] ${error ? 'border-t border-status-red/30 bg-status-red-bg text-status-red' : 'border-t border-status-green/30 bg-status-green-bg text-status-green'}`}>
              {error ?? flash}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {!filled ? (
        <div className="rounded-[14px] border border-dashed border-neutral-200 bg-cream p-10 text-center shadow-[0_1px_3px_rgba(36, 75, 75,0.04)]">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-salvaje-faint text-[20px]">
            {kind === 'venta' ? '🛒' : '✦'}
          </div>
          <h2 className="text-[16px] font-black text-salvaje-deep">
            Aún no hay landing de {kind}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-[13px] text-neutral-500">
            Pulsa <strong>Generar con IA</strong> arriba para construir el esqueleto. Luego puedes mover, duplicar, ocultar y editar cada bloque.
          </p>
        </div>
      ) : (
        <div className="flex items-start gap-4">
          <BlocksRail
            blocks={blocks}
            activeId={activeId}
            headerLabel={`Bloques · ${kind === 'venta' ? 'Venta' : 'Captación'}`}
            onSelect={jumpToBlock}
            onReorder={reorder}
            onToggleVisibility={toggleVisibility}
            onDuplicate={duplicate}
            onRemove={remove}
            onOpenLibrary={() => setLibraryOpen(true)}
          />
          <div className="min-w-0 flex-1">
            {layoutSaving && (
              <div className="mb-2 text-[11px] font-bold text-neutral-400">Guardando layout…</div>
            )}
            <BlocksCanvas
              ref={canvasRef}
              blocks={blocks}
              brand={brand}
              activeId={activeId}
              busyId={busyId}
              onSelectBlock={selectBlock}
              onEditBlock={editBlock}
              onRegenerateBlock={regenerate}
            />
          </div>
        </div>
      )}

      <BlockDrawer block={editing} onClose={() => setEditing(null)} onSave={onSaveDrawer} />
      <BlockLibrary open={libraryOpen} kind={kind} onClose={() => setLibraryOpen(false)} onPick={pickFromLibrary} />
    </div>
  )
}
