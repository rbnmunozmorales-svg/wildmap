'use client'

import { useCallback, useEffect, useMemo, useReducer, useState, useTransition } from 'react'
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  DragOverlay,
} from '@dnd-kit/core'
import { Library } from './Library'
import { PropertiesPanel } from './Properties'
import { EditorCanvas } from './EditorCanvas'
import {
  ELEMENT_REGISTRY,
  newSection,
  newRow,
  newColumn,
  V2_BLOCK_REGISTRY,
} from './registry'
import { uid, type Page, type PageNode, type Element, type ElementType, type Row, type Column, type Section } from './schema'
import { newBlock as newV2Block } from '../v2/blockRegistry'
import type { BlockType as V2BlockType } from '../v2/schema'
import type { BrandColors } from '../components/landingTheme'
import { savePageV3 } from './service'
import { generateAllV3, regenerateMethodNodeV3, regenerateElementV3, applyGlobalDirectiveV3 } from './aiV3'

interface Props {
  launchId: string
  kind: 'captacion' | 'venta'
  initialPage: Page
  brand: BrandColors
  publishStatus: 'DRAFT' | 'PUBLISHED'
  slug: string | null
  publishedAt: string | null
  globalDirectives: string | null
  onPublish: () => Promise<{ success: boolean; error?: string; slug?: string }>
  onUnpublish: () => Promise<{ success: boolean; error?: string }>
}

// ─── Reducer con undo/redo ──────────────────────────────────────────────────

interface HistoryState {
  past: Page[]
  current: Page
  future: Page[]
}

type HistoryAction =
  | { type: 'set'; page: Page }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'reset'; page: Page }

const HISTORY_LIMIT = 50

function historyReducer(state: HistoryState, action: HistoryAction): HistoryState {
  switch (action.type) {
    case 'set': {
      if (action.page === state.current) return state
      const past = [...state.past, state.current].slice(-HISTORY_LIMIT)
      return { past, current: action.page, future: [] }
    }
    case 'undo': {
      if (state.past.length === 0) return state
      const previous = state.past[state.past.length - 1]
      const past = state.past.slice(0, -1)
      return { past, current: previous, future: [state.current, ...state.future] }
    }
    case 'redo': {
      if (state.future.length === 0) return state
      const next = state.future[0]
      const future = state.future.slice(1)
      return { past: [...state.past, state.current], current: next, future }
    }
    case 'reset':
      return { past: [], current: action.page, future: [] }
  }
}

export function PageEditor({
  launchId,
  kind,
  initialPage,
  brand,
  publishStatus,
  slug,
  publishedAt,
  globalDirectives: initialDirective,
  onPublish,
  onUnpublish,
}: Props) {
  const [history, dispatch] = useReducer(historyReducer, { past: [], current: initialPage, future: [] })
  const page = history.current
  const [selectedId, setSelectedId] = useState<string | null>(null)
  /** Sub-selección dentro de un MethodBlock — campo concreto (ej. "headline") */
  const [subSelection, setSubSelection] = useState<{ methodId: string; field: string } | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [aiBusy, setAiBusy] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [, startTransition] = useTransition()
  const [activeDrag, setActiveDrag] = useState<string | null>(null)
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop')
  const [directive, setDirective] = useState(initialDirective ?? '')
  const [error, setError] = useState<string | null>(null)
  const [flash, setFlash] = useState<string | null>(null)

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  // Auto-save (debounced 600ms)
  useEffect(() => {
    if (!dirty) return
    setSaving(true)
    const id = setTimeout(async () => {
      await savePageV3(launchId, kind, page)
      setDirty(false)
      setSaving(false)
    }, 600)
    return () => clearTimeout(id)
  }, [page, dirty, launchId, kind])

  // Atajos undo/redo
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const isMod = e.metaKey || e.ctrlKey
      if (!isMod) return
      if (e.key === 'z' && !e.shiftKey) {
        e.preventDefault()
        dispatch({ type: 'undo' })
        setDirty(true)
      } else if ((e.key === 'z' && e.shiftKey) || e.key === 'y') {
        e.preventDefault()
        dispatch({ type: 'redo' })
        setDirty(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const setPage = useCallback((next: Page) => {
    dispatch({ type: 'set', page: next })
    setDirty(true)
  }, [])

  const onChangeElement = useCallback((sectionId: string, rowId: string, columnId: string, element: Element) => {
    setPage(updateElement(page, sectionId, rowId, columnId, element))
  }, [page, setPage])

  const onChangeSection = useCallback((sectionId: string, patch: { padding?: import('./schema').Spacing; mobilePadding?: import('./schema').Spacing }) => {
    const next = page.map((n) => {
      if (n.id !== sectionId || n.type !== 'section') return n
      const style = n.style ?? {}
      const newStyle = patch.padding !== undefined
        ? { ...style, padding: patch.padding }
        : { ...style, mobile: { ...(style.mobile ?? {}), padding: patch.mobilePadding } }
      return { ...n, style: newStyle }
    })
    setPage(next)
  }, [page, setPage])

  const onChangeFieldStyle = useCallback((methodId: string, field: string, patch: import('./schema').FieldStyle) => {
    const next = page.map((n) => {
      if (n.id !== methodId || n.type !== 'method_block') return n
      const current = n.field_styles?.[field] ?? {}
      const merged = { ...current, ...patch }
      // Limpiar entradas vacías para no llenar el JSON
      Object.keys(merged).forEach((k) => {
        const v = (merged as Record<string, unknown>)[k]
        if (v === '' || v === undefined) delete (merged as Record<string, unknown>)[k]
      })
      return {
        ...n,
        field_styles: { ...(n.field_styles ?? {}), [field]: merged },
      }
    })
    setPage(next)
  }, [page, setPage])

  const onChangeElementStyle = useCallback((elementId: string, patch: { padding?: import('./schema').Spacing; mobilePadding?: import('./schema').Spacing }) => {
    const next = page.map((n) => {
      if (n.type !== 'section') return n
      return {
        ...n,
        rows: n.rows.map((r) => ({
          ...r,
          columns: r.columns.map((c) => ({
            ...c,
            elements: c.elements.map((e) => {
              if (e.id !== elementId) return e
              const style = e.style ?? {}
              const newStyle = patch.padding !== undefined
                ? { ...style, padding: patch.padding }
                : { ...style, mobile: { ...(style.mobile ?? {}), padding: patch.mobilePadding } }
              return { ...e, style: newStyle } as Element
            }),
          })),
        })),
      }
    })
    setPage(next)
  }, [page, setPage])

  const onDuplicate = useCallback((id: string) => {
    setPage(duplicateNode(page, id))
  }, [page, setPage])

  const onDelete = useCallback((id: string) => {
    setPage(deleteNode(page, id))
    setSelectedId(null)
  }, [page, setPage])

  const onAddRowToSection = useCallback((sectionId: string, position: 'before' | 'after' | 'end', refRowId?: string) => {
    setPage(addRowToSection(page, sectionId, position, refRowId))
  }, [page, setPage])

  const onAddColumnToRow = useCallback((rowId: string) => {
    setPage(addColumnToRow(page, rowId))
  }, [page, setPage])

  const onSplitColumn = useCallback((columnId: string) => {
    setPage(splitColumn(page, columnId))
  }, [page, setPage])

  const onAddElementToColumn = useCallback((columnId: string, type: ElementType, position: 'end' | 'before' | 'after', refElId?: string) => {
    const meta = ELEMENT_REGISTRY[type]
    if (!meta) return
    const newEl = meta.defaults()
    const next = mapColumns(page, (col) => {
      if (col.id !== columnId) return col
      if (position === 'end' || !refElId) {
        return { ...col, elements: [...col.elements, newEl] }
      }
      const idx = col.elements.findIndex((e) => e.id === refElId)
      if (idx < 0) return { ...col, elements: [...col.elements, newEl] }
      const insertAt = position === 'before' ? idx : idx + 1
      return { ...col, elements: [...col.elements.slice(0, insertAt), newEl, ...col.elements.slice(insertAt)] }
    })
    setPage(next)
    setSelectedId(newEl.id)
    setSubSelection(null)
  }, [page, setPage])

  // ─── AI ────────────────────────────────────────────────────────────────────
  const onRegenerateMethod = useCallback((nodeId: string, dir: string) => {
    setBusyId(nodeId); setError(null)
    startTransition(async () => {
      const res = await regenerateMethodNodeV3(launchId, kind, nodeId, dir)
      setBusyId(null)
      if (res.success && res.node) {
        const next = page.map((n) => (n.id === nodeId ? res.node! : n))
        dispatch({ type: 'set', page: next })
      } else setError(res.error ?? 'Error al regenerar bloque')
    })
  }, [launchId, kind, page])

  const onRegenerateElement = useCallback((elementId: string, dir: string) => {
    setBusyId(elementId); setError(null)
    startTransition(async () => {
      const res = await regenerateElementV3(launchId, kind, elementId, dir)
      setBusyId(null)
      if (res.success && res.element) {
        const next = page.map((n) => {
          if (n.type !== 'section') return n
          return {
            ...n,
            rows: n.rows.map((r) => ({
              ...r,
              columns: r.columns.map((c) => ({
                ...c,
                elements: c.elements.map((e) => (e.id === elementId ? res.element! : e)),
              })),
            })),
          }
        })
        dispatch({ type: 'set', page: next })
      } else setError(res.error ?? 'Error al regenerar elemento')
    })
  }, [launchId, kind, page])

  function generateAll() {
    setAiBusy(true); setError(null)
    startTransition(async () => {
      const res = await generateAllV3(launchId, kind)
      setAiBusy(false)
      if (res.success && res.page) {
        dispatch({ type: 'reset', page: res.page })
        setDirty(false)
      } else setError(res.error ?? 'Error al generar')
    })
  }

  function applyDirective() {
    setAiBusy(true); setError(null); setFlash(null)
    startTransition(async () => {
      const res = await applyGlobalDirectiveV3(launchId, kind, directive)
      setAiBusy(false)
      if (res.success) {
        if (res.page) dispatch({ type: 'reset', page: res.page })
        setFlash('Directiva aplicada')
        setTimeout(() => setFlash(null), 2000)
        setDirty(false)
      } else setError(res.error ?? 'Error al aplicar directiva')
    })
  }

  // ─── Publish ───────────────────────────────────────────────────────────────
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

  const isPublished = publishStatus === 'PUBLISHED' && !!slug
  const publicPrefix = kind === 'captacion' ? '/' : '/venta/'
  const publicUrl = slug && typeof window !== 'undefined'
    ? `${window.location.origin}${publicPrefix}${slug}`
    : slug ? `${publicPrefix}${slug}` : null

  function copyUrl() {
    if (publicUrl) {
      navigator.clipboard.writeText(publicUrl)
      setFlash('URL copiada')
      setTimeout(() => setFlash(null), 1500)
    }
  }


  function handleDragEnd(e: DragEndEvent) {
    setActiveDrag(null)
    const { active, over } = e
    if (!over) return
    const activeId = String(active.id)
    const overId = String(over.id)

    // Drag desde la librería: id `lib:elem:<type>` o `lib:method:<type>`
    if (activeId.startsWith('lib:')) {
      const [, libKind, typeRaw] = activeId.split(':')
      const target = parseDropId(overId)
      if (!target) return

      if (libKind === 'method') {
        const block = newV2Block(typeRaw as V2BlockType)
        const node: PageNode = { id: uid('mb'), type: 'method_block', block }
        setPage(insertPageNode(page, target, node))
        setSelectedId(node.id)
      } else if (libKind === 'elem') {
        const meta = ELEMENT_REGISTRY[typeRaw as ElementType]
        const newEl = meta.defaults()
        if (target.scope === 'col-elements') {
          setPage(insertElementInColumn(page, target, newEl))
        } else {
          // Drop entre/al-final de page → wrap en sección con 1 columna
          const section = newSection({ columns: 1 })
          section.rows = [{
            ...section.rows[0],
            columns: [{ ...section.rows[0].columns[0], elements: [newEl] }],
          }]
          setPage(insertPageNode(page, target, section))
        }
        setSelectedId(newEl.id)
      }
      return
    }

    // Drag de un nodo existente: id `node:<id>`
    if (activeId.startsWith('node:')) {
      const sourceId = activeId.slice('node:'.length)
      const target = parseDropId(overId)
      if (!target) return
      setPage(moveNode(page, sourceId, target))
    }
  }

  return (
    <DndContext
      sensors={sensors}
      onDragStart={(e) => setActiveDrag(String(e.active.id))}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveDrag(null)}
    >
      <div className="flex h-screen w-full overflow-hidden bg-neutral-100">
        {/* Panel izquierdo: Library cuando no hay selección, Properties cuando sí */}
        {selectedId ? (
          <PropertiesPanel
            page={page}
            selectedId={selectedId}
            subSelection={subSelection}
            device={device}
            onChangePage={setPage}
            onChangeFieldStyle={onChangeFieldStyle}
            onClose={() => { setSelectedId(null); setSubSelection(null) }}
            onCloseSubSelection={() => setSubSelection(null)}
            onMoveUp={(id) => setPage(moveNodeUp(page, id))}
            onMoveDown={(id) => setPage(moveNodeDown(page, id))}
            onDuplicate={onDuplicate}
            onDelete={onDelete}
          />
        ) : (
          <Library kind={kind} />
        )}

        <main className="flex-1 overflow-y-auto" onClick={() => setSelectedId(null)}>
          <Toolbar
            saving={saving}
            dirty={dirty}
            device={device}
            onDevice={setDevice}
            canUndo={history.past.length > 0}
            canRedo={history.future.length > 0}
            onUndo={() => { dispatch({ type: 'undo' }); setDirty(true) }}
            onRedo={() => { dispatch({ type: 'redo' }); setDirty(true) }}
            isPublished={isPublished}
            publicUrl={publicUrl}
            publishedAt={publishedAt}
            empty={page.length === 0}
            aiBusy={aiBusy}
            onPublish={publish}
            onUnpublish={unpublish}
            onCopyUrl={copyUrl}
            onGenerateAll={generateAll}
          />

          <div className="border-b border-neutral-200 bg-cream/50 px-4 py-2.5 backdrop-blur" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto flex max-w-[1280px] items-center gap-2.5">
              <span className="text-base">✦</span>
              <input
                type="text"
                value={directive}
                onChange={(e) => setDirective(e.target.value)}
                placeholder="Pídele a la IA: paleta más cálida · más urgencia · acortar copy…"
                disabled={aiBusy}
                className="flex-1 bg-transparent text-[13px] text-salvaje-deep placeholder:text-neutral-400 focus:outline-none"
                onKeyDown={(e) => { if (e.key === 'Enter') applyDirective() }}
              />
              <button type="button" onClick={applyDirective} disabled={aiBusy || page.length === 0}
                className="rounded-md border border-salvaje-pale bg-salvaje-faint px-3 py-1 text-[11px] font-bold uppercase tracking-[0.06em] text-salvaje-deep hover:bg-salvaje-pale disabled:opacity-50">
                {aiBusy ? 'Aplicando…' : 'Aplicar'}
              </button>
            </div>
          </div>

          {(error || flash) && (
            <div className={`px-4 py-2 text-[12px] ${error ? 'border-b border-status-red/30 bg-status-red-bg text-status-red' : 'border-b border-status-green/30 bg-status-green-bg text-status-green'}`}>
              {error ?? flash}
            </div>
          )}

          <div
            className="bg-white shadow-sm transition-all"
            style={{
              fontFamily: `'${brand.font}', Lato, sans-serif`,
              maxWidth: device === 'mobile' ? 420 : 1280,
              margin: '0 auto',
            }}
          >
            <EditorCanvas
              page={page}
              brand={brand}
              device={device}
              selectedId={selectedId}
              subSelection={subSelection}
              busyId={busyId}
              onSelect={(id) => { setSelectedId(id); setSubSelection(null) }}
              onSubSelect={(methodId, field) => { setSelectedId(methodId); setSubSelection({ methodId, field }) }}
              onChangeElement={onChangeElement}
              onChangeSection={onChangeSection}
              onChangeElementStyle={onChangeElementStyle}
              onDuplicate={onDuplicate}
              onDelete={onDelete}
              onMoveUp={(id) => setPage(moveNodeUp(page, id))}
              onMoveDown={(id) => setPage(moveNodeDown(page, id))}
              onAddRowToSection={onAddRowToSection}
              onAddColumnToRow={onAddColumnToRow}
              onSplitColumn={onSplitColumn}
              onAddElementToColumn={onAddElementToColumn}
              onRegenerateMethod={onRegenerateMethod}
              onRegenerateElement={onRegenerateElement}
            />
          </div>
        </main>

      </div>

      <DragOverlay dropAnimation={null}>
        {activeDrag && activeDrag.startsWith('lib:elem:') && (
          <DragGhost label={ELEMENT_REGISTRY[activeDrag.split(':')[2] as ElementType]?.label ?? '?'} />
        )}
        {activeDrag && activeDrag.startsWith('lib:method:') && (
          <DragGhost label={V2_BLOCK_REGISTRY[activeDrag.split(':')[2] as V2BlockType]?.label ?? '?'} />
        )}
        {activeDrag && activeDrag.startsWith('node:') && (
          <DragGhost label="Moviendo…" />
        )}
      </DragOverlay>
    </DndContext>
  )
}

// ─── Toolbar superior ───────────────────────────────────────────────────────

function Toolbar({
  saving, dirty, device, onDevice, canUndo, canRedo, onUndo, onRedo,
  isPublished, publicUrl, publishedAt, empty, aiBusy,
  onPublish, onUnpublish, onCopyUrl, onGenerateAll,
}: {
  saving: boolean
  dirty: boolean
  device: 'desktop' | 'mobile'
  onDevice: (d: 'desktop' | 'mobile') => void
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
  isPublished: boolean
  publicUrl: string | null
  publishedAt: string | null
  empty: boolean
  aiBusy: boolean
  onPublish: () => void
  onUnpublish: () => void
  onCopyUrl: () => void
  onGenerateAll: () => void
}) {
  return (
    <div className="sticky top-0 z-20 flex items-center justify-between border-b border-neutral-200 bg-white/95 px-4 py-2 backdrop-blur">
      <div className="flex items-center gap-3">
        <span className="text-[11px] uppercase tracking-[0.12em] text-neutral-400">Editor V3</span>
        <div className="flex gap-1">
          <button type="button" onClick={onUndo} disabled={!canUndo} className="rounded px-2 py-1 text-[11px] font-bold text-neutral-600 hover:bg-neutral-100 disabled:opacity-30" title="Deshacer (⌘Z)">↶</button>
          <button type="button" onClick={onRedo} disabled={!canRedo} className="rounded px-2 py-1 text-[11px] font-bold text-neutral-600 hover:bg-neutral-100 disabled:opacity-30" title="Rehacer (⌘⇧Z)">↷</button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex gap-0.5 rounded-md border border-neutral-200 p-0.5">
          <button type="button" onClick={() => onDevice('desktop')} className={`rounded px-2 py-1 text-[11px] font-bold ${device === 'desktop' ? 'bg-salvaje-deep text-cream' : 'text-neutral-600 hover:bg-neutral-100'}`} title="Vista escritorio">🖥</button>
          <button type="button" onClick={() => onDevice('mobile')} className={`rounded px-2 py-1 text-[11px] font-bold ${device === 'mobile' ? 'bg-salvaje-deep text-cream' : 'text-neutral-600 hover:bg-neutral-100'}`} title="Vista móvil">📱</button>
        </div>

        {publishedAt && isPublished && (
          <span className="hidden text-[10px] text-neutral-400 lg:inline">desde {new Date(publishedAt).toLocaleDateString('es-ES')}</span>
        )}

        <span className="text-[11px]">
          {saving ? <span className="text-neutral-400">Guardando…</span> : dirty ? <span className="text-status-orange">● Sin guardar</span> : <span className="text-status-green">✓ Guardado</span>}
        </span>

        {empty ? (
          <button type="button" onClick={onGenerateAll} disabled={aiBusy} className="rounded-md bg-salvaje-deep px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.06em] text-cream hover:bg-salvaje-mid disabled:opacity-50">
            {aiBusy ? 'Generando…' : '✦ Generar con IA'}
          </button>
        ) : !isPublished ? (
          <button type="button" onClick={onPublish} className="rounded-md bg-salvaje-deep px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.06em] text-cream hover:bg-salvaje-mid">
            🌍 Publicar
          </button>
        ) : (
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={onCopyUrl} className="rounded-md border border-neutral-200 bg-cream px-2 py-1 text-[10px] font-bold text-neutral-700 hover:bg-neutral-50" title={publicUrl ?? ''}>📋 URL</button>
            {publicUrl && <a href={publicUrl} target="_blank" rel="noopener noreferrer" className="rounded-md border border-neutral-200 bg-cream px-2 py-1 text-[10px] font-bold text-neutral-700 hover:bg-neutral-50">↗</a>}
            <button type="button" onClick={onUnpublish} className="rounded-md border border-neutral-200 bg-cream px-2 py-1 text-[10px] font-bold text-neutral-700 hover:bg-neutral-50">Despublicar</button>
          </div>
        )}
      </div>
    </div>
  )
}

function DragGhost({ label }: { label: string }) {
  return (
    <div className="rounded-lg border-2 border-salvaje-deep bg-salvaje-faint px-4 py-2 text-[11px] font-bold uppercase tracking-[0.08em] text-salvaje-deep shadow-lg">
      {label}
    </div>
  )
}

// ─── Drop ID parsing ────────────────────────────────────────────────────────

type DropTarget =
  | { scope: 'page'; position: 'start' | 'end' | 'after'; refId?: string }
  | { scope: 'section-rows'; sectionId: string; position: 'before' | 'after'; refRowId: string }
  | { scope: 'col-elements'; colId: string; position: 'before' | 'after' | 'end'; refElId?: string }

function parseDropId(id: string): DropTarget | null {
  // drop:page:start
  // drop:page:after:<nodeId>
  // drop:page:end
  // drop:section-rows:before:<rowId>:in:<sectionId>
  // drop:section-rows:after:<rowId>:in:<sectionId>
  // drop:col-elements:before:<elId>:in:<colId>
  // drop:col-elements:after:<elId>:in:<colId>
  // drop:col-elements:end::in:<colId>
  if (!id.startsWith('drop:')) return null
  const parts = id.split(':')
  // parts[0] = 'drop', parts[1] = scope
  if (parts[1] === 'page') {
    const pos = parts[2]
    if (pos === 'start') return { scope: 'page', position: 'start' }
    if (pos === 'end') return { scope: 'page', position: 'end' }
    if (pos === 'after') return { scope: 'page', position: 'after', refId: parts[3] }
  }
  if (parts[1] === 'section-rows') {
    const pos = parts[2] as 'before' | 'after'
    const refRowId = parts[3]
    const sectionId = parts[5]
    if (sectionId) return { scope: 'section-rows', sectionId, position: pos, refRowId }
  }
  if (parts[1] === 'col-elements') {
    const pos = parts[2] as 'before' | 'after' | 'end'
    const refElId = parts[3] || undefined
    const colId = parts[5]
    if (colId) return { scope: 'col-elements', colId, position: pos, refElId }
  }
  return null
}

// ─── Operaciones inmutables sobre la Page ───────────────────────────────────

function insertPageNode(page: Page, target: DropTarget, node: PageNode): Page {
  if (target.scope !== 'page') return page
  if (target.position === 'start') return [node, ...page]
  if (target.position === 'end') return [...page, node]
  if (target.position === 'after' && target.refId) {
    const idx = page.findIndex((n) => n.id === target.refId)
    if (idx < 0) return [...page, node]
    return [...page.slice(0, idx + 1), node, ...page.slice(idx + 1)]
  }
  return [...page, node]
}

function insertElementInColumn(page: Page, target: DropTarget, element: Element): Page {
  if (target.scope !== 'col-elements') return page
  return mapColumns(page, (col) => {
    if (col.id !== target.colId) return col
    if (target.position === 'end' || !target.refElId) {
      return { ...col, elements: [...col.elements, element] }
    }
    const idx = col.elements.findIndex((e) => e.id === target.refElId)
    if (idx < 0) return { ...col, elements: [...col.elements, element] }
    const insertAt = target.position === 'before' ? idx : idx + 1
    return { ...col, elements: [...col.elements.slice(0, insertAt), element, ...col.elements.slice(insertAt)] }
  })
}

function moveNode(page: Page, sourceId: string, target: DropTarget): Page {
  // Encuentra y extrae el nodo / fila / elemento por sourceId
  const found = locateAndRemove(page, sourceId)
  if (!found) return page

  const { extracted, page: pageWithoutSource } = found

  // Inserta en el target según el tipo de cosa que extrajimos
  if (extracted.kind === 'page') {
    return insertPageNode(pageWithoutSource, target, extracted.node)
  }
  if (extracted.kind === 'row') {
    if (target.scope !== 'section-rows') return page
    return mapSections(pageWithoutSource, (sec) => {
      if (sec.id !== target.sectionId) return sec
      const idx = sec.rows.findIndex((r) => r.id === target.refRowId)
      if (idx < 0) return { ...sec, rows: [...sec.rows, extracted.row] }
      const insertAt = target.position === 'before' ? idx : idx + 1
      return { ...sec, rows: [...sec.rows.slice(0, insertAt), extracted.row, ...sec.rows.slice(insertAt)] }
    })
  }
  if (extracted.kind === 'element') {
    if (target.scope !== 'col-elements') return page
    return insertElementInColumn(pageWithoutSource, target, extracted.element)
  }
  return page
}

type Extracted =
  | { kind: 'page'; node: PageNode }
  | { kind: 'row'; row: Row }
  | { kind: 'element'; element: Element }

function locateAndRemove(page: Page, id: string): { extracted: Extracted; page: Page } | null {
  // Top-level node
  const topIdx = page.findIndex((n) => n.id === id)
  if (topIdx >= 0) {
    return { extracted: { kind: 'page', node: page[topIdx] }, page: page.filter((_, i) => i !== topIdx) }
  }
  // Row
  for (let si = 0; si < page.length; si++) {
    const sec = page[si]
    if (sec.type !== 'section') continue
    const ri = sec.rows.findIndex((r) => r.id === id)
    if (ri >= 0) {
      const newRows = sec.rows.filter((_, i) => i !== ri)
      const newPage = [...page]
      newPage[si] = { ...sec, rows: newRows }
      return { extracted: { kind: 'row', row: sec.rows[ri] }, page: newPage }
    }
    // Element
    for (let ri2 = 0; ri2 < sec.rows.length; ri2++) {
      const row = sec.rows[ri2]
      for (let ci = 0; ci < row.columns.length; ci++) {
        const col = row.columns[ci]
        const ei = col.elements.findIndex((e) => e.id === id)
        if (ei >= 0) {
          const newElements = col.elements.filter((_, i) => i !== ei)
          const newCols = [...row.columns]
          newCols[ci] = { ...col, elements: newElements }
          const newRows = [...sec.rows]
          newRows[ri2] = { ...row, columns: newCols }
          const newPage = [...page]
          newPage[si] = { ...sec, rows: newRows }
          return { extracted: { kind: 'element', element: col.elements[ei] }, page: newPage }
        }
      }
    }
  }
  return null
}

function updateElement(page: Page, sectionId: string, rowId: string, columnId: string, element: Element): Page {
  return mapSections(page, (sec) => {
    if (sec.id !== sectionId) return sec
    return {
      ...sec,
      rows: sec.rows.map((row: Row) => {
        if (row.id !== rowId) return row
        return {
          ...row,
          columns: row.columns.map((col: Column) => {
            if (col.id !== columnId) return col
            return { ...col, elements: col.elements.map((e) => (e.id === element.id ? element : e)) }
          }),
        }
      }),
    }
  })
}

function duplicateNode(page: Page, id: string): Page {
  // Top-level
  const topIdx = page.findIndex((n) => n.id === id)
  if (topIdx >= 0) {
    const original = page[topIdx]
    const copy = deepCloneWithNewIds(original)
    return [...page.slice(0, topIdx + 1), copy, ...page.slice(topIdx + 1)]
  }
  // Row
  for (let si = 0; si < page.length; si++) {
    const sec = page[si]
    if (sec.type !== 'section') continue
    const ri = sec.rows.findIndex((r) => r.id === id)
    if (ri >= 0) {
      const copy = deepCloneRow(sec.rows[ri])
      const newRows = [...sec.rows.slice(0, ri + 1), copy, ...sec.rows.slice(ri + 1)]
      const newPage = [...page]
      newPage[si] = { ...sec, rows: newRows }
      return newPage
    }
    // Element
    for (let ri2 = 0; ri2 < sec.rows.length; ri2++) {
      const row = sec.rows[ri2]
      for (let ci = 0; ci < row.columns.length; ci++) {
        const col = row.columns[ci]
        const ei = col.elements.findIndex((e) => e.id === id)
        if (ei >= 0) {
          const copy = deepCloneElement(col.elements[ei])
          const newElements = [...col.elements.slice(0, ei + 1), copy, ...col.elements.slice(ei + 1)]
          const newCols = [...row.columns]
          newCols[ci] = { ...col, elements: newElements }
          const newRows = [...sec.rows]
          newRows[ri2] = { ...row, columns: newCols }
          const newPage = [...page]
          newPage[si] = { ...sec, rows: newRows }
          return newPage
        }
      }
    }
  }
  return page
}

function deleteNode(page: Page, id: string): Page {
  // Top-level
  if (page.some((n) => n.id === id)) return page.filter((n) => n.id !== id)
  return mapSections(page, (sec) => {
    // Row
    if (sec.rows.some((r) => r.id === id)) {
      return { ...sec, rows: sec.rows.filter((r) => r.id !== id) }
    }
    // Column / Element
    return {
      ...sec,
      rows: sec.rows.map((row) => {
        if (row.columns.some((c) => c.id === id)) {
          return { ...row, columns: row.columns.filter((c) => c.id !== id) }
        }
        return {
          ...row,
          columns: row.columns.map((col) => {
            if (col.elements.some((e) => e.id === id)) {
              return { ...col, elements: col.elements.filter((e) => e.id !== id) }
            }
            return col
          }),
        }
      }),
    }
  })
}

function addRowToSection(page: Page, sectionId: string, position: 'before' | 'after' | 'end', refRowId?: string): Page {
  const row = newRow(1)
  return mapSections(page, (sec) => {
    if (sec.id !== sectionId) return sec
    if (position === 'end' || !refRowId) return { ...sec, rows: [...sec.rows, row] }
    const idx = sec.rows.findIndex((r) => r.id === refRowId)
    if (idx < 0) return { ...sec, rows: [...sec.rows, row] }
    const insertAt = position === 'before' ? idx : idx + 1
    return { ...sec, rows: [...sec.rows.slice(0, insertAt), row, ...sec.rows.slice(insertAt)] }
  })
}

function addColumnToRow(page: Page, rowId: string): Page {
  return mapSections(page, (sec) => ({
    ...sec,
    rows: sec.rows.map((row) => {
      if (row.id !== rowId) return row
      const total = row.columns.reduce((acc, c) => acc + (c.style?.width ?? 12), 0)
      const remaining = Math.max(1, 12 - total)
      const newCol = newColumn(remaining)
      return { ...row, columns: [...row.columns, newCol] }
    }),
  }))
}

function splitColumn(page: Page, columnId: string): Page {
  return mapSections(page, (sec) => ({
    ...sec,
    rows: sec.rows.map((row) => {
      const idx = row.columns.findIndex((c) => c.id === columnId)
      if (idx < 0) return row
      const target = row.columns[idx]
      const oldW = target.style?.width ?? 12
      const half = Math.max(1, Math.floor(oldW / 2))
      const updated: Column = { ...target, style: { ...(target.style ?? {}), width: half } }
      const sibling: Column = newColumn(oldW - half)
      const newCols = [...row.columns.slice(0, idx), updated, sibling, ...row.columns.slice(idx + 1)]
      return { ...row, columns: newCols }
    }),
  }))
}

// ─── Helpers de inmutabilidad ──────────────────────────────────────────────

function mapSections(page: Page, fn: (s: Section) => Section): Page {
  return page.map((n) => (n.type === 'section' ? fn(n) : n))
}

function mapColumns(page: Page, fn: (c: Column) => Column): Page {
  return mapSections(page, (sec) => ({
    ...sec,
    rows: sec.rows.map((row) => ({ ...row, columns: row.columns.map(fn) })),
  }))
}

function deepCloneWithNewIds(node: PageNode): PageNode {
  if (node.type === 'method_block') {
    return { id: uid('mb'), type: 'method_block', block: { ...node.block, id: uid('b') } } as PageNode
  }
  return { ...node, id: uid('sec'), rows: node.rows.map(deepCloneRow) }
}

function deepCloneRow(row: Row): Row {
  return {
    ...row,
    id: uid('row'),
    columns: row.columns.map((col) => ({
      ...col,
      id: uid('col'),
      elements: col.elements.map(deepCloneElement),
    })),
  }
}

function deepCloneElement(el: Element): Element {
  return JSON.parse(JSON.stringify({ ...el, id: uid('el') }))
}

// Mueve un nodo (top-level, fila o elemento) +1 o -1 dentro de su array.
function shiftNode(page: Page, id: string, delta: -1 | 1): Page {
  // Top-level
  const topIdx = page.findIndex((n) => n.id === id)
  if (topIdx >= 0) {
    const j = topIdx + delta
    if (j < 0 || j >= page.length) return page
    const next = [...page]
    ;[next[topIdx], next[j]] = [next[j], next[topIdx]]
    return next
  }
  return page.map((n) => {
    if (n.type !== 'section') return n
    // Row
    const rIdx = n.rows.findIndex((r) => r.id === id)
    if (rIdx >= 0) {
      const j = rIdx + delta
      if (j < 0 || j >= n.rows.length) return n
      const rows = [...n.rows]
      ;[rows[rIdx], rows[j]] = [rows[j], rows[rIdx]]
      return { ...n, rows }
    }
    // Element / column
    return {
      ...n,
      rows: n.rows.map((row) => {
        const cIdx = row.columns.findIndex((c) => c.id === id)
        if (cIdx >= 0) {
          const j = cIdx + delta
          if (j < 0 || j >= row.columns.length) return row
          const columns = [...row.columns]
          ;[columns[cIdx], columns[j]] = [columns[j], columns[cIdx]]
          return { ...row, columns }
        }
        return {
          ...row,
          columns: row.columns.map((col) => {
            const eIdx = col.elements.findIndex((e) => e.id === id)
            if (eIdx >= 0) {
              const j = eIdx + delta
              if (j < 0 || j >= col.elements.length) return col
              const elements = [...col.elements]
              ;[elements[eIdx], elements[j]] = [elements[j], elements[eIdx]]
              return { ...col, elements }
            }
            return col
          }),
        }
      }),
    }
  })
}

function moveNodeUp(page: Page, id: string): Page { return shiftNode(page, id, -1) }
function moveNodeDown(page: Page, id: string): Page { return shiftNode(page, id, 1) }
