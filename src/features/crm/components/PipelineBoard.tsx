'use client'

import { useEffect, useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  DndContext,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  DragOverlay,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import { LeadDetailDrawer } from './LeadDetailDrawer'
import { AddLeadDrawer } from './AddLeadDrawer'
import { CreatePipelineModal } from './CreatePipelineModal'
import { updateLeadStage } from '../services/leadsService'
import type { Lead, Pipeline, PipelineStage } from '../types/lead'
import { STAGE_COLOR_CLASSES, daysInStage, formatSource } from '../types/lead'

interface Props {
  pipelines: Pipeline[]
  activePipelineId: string
  stages: PipelineStage[]
  leads: Lead[]
}

/**
 * Board kanban estilo GoHighLevel Opportunities.
 *
 *   ┌──────── Toolbar ────────┐
 *   │ Pipeline ▾   + Pipeline │
 *   │                + Lead   │
 *   ├──────────────────────────┤
 *   │ ┌─Stage─┐ ┌─Stage─┐ ...  │
 *   │ │ card  │ │ card  │      │
 *   │ │ card  │ │ +     │      │
 *   │ └───────┘ └───────┘      │
 *   └──────────────────────────┘
 *
 * Funcionalidad:
 *  · Drag entre columnas con @dnd-kit/core (PointerSensor, distance 5px).
 *  · Optimistic update visual + persist a updateLeadStage.
 *  · Click en card → mismo LeadDetailDrawer que en la tabla.
 *  · Botón "+" en cada columna para añadir lead directo en ese stage.
 *  · Selector de pipeline arriba (si hay más de uno) + "Nuevo pipeline".
 */
export function PipelineBoard({
  pipelines,
  activePipelineId,
  stages,
  leads,
}: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [optimistic, setOptimistic] = useState(leads)
  const [activeDrag, setActiveDrag] = useState<Lead | null>(null)
  const [openLead, setOpenLead] = useState<Lead | null>(null)
  const [showAdd, setShowAdd] = useState(false)
  const [addStageId, setAddStageId] = useState<string | null>(null)
  const [showCreatePipeline, setShowCreatePipeline] = useState(false)
  /** Buscador frontend — filtra cards visibles por nombre o email. */
  const [searchQuery, setSearchQuery] = useState('')

  // Re-sincroniza el estado optimista cuando llega data nueva del server
  useEffect(() => setOptimistic(leads), [leads])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  )

  /**
   * Agrupado en memoria stage_id → leads, aplicando el filtro de búsqueda.
   * Las columnas siempre se renderizan (aunque queden vacías) — sólo se
   * ocultan los cards que no coincidan.
   */
  const byStage = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const m = new Map<string, Lead[]>()
    for (const s of stages) m.set(s.id, [])
    for (const l of optimistic) {
      if (!l.stage_id || !m.has(l.stage_id)) continue
      if (q) {
        const matches =
          l.full_name.toLowerCase().includes(q) ||
          l.email.toLowerCase().includes(q)
        if (!matches) continue
      }
      m.get(l.stage_id)!.push(l)
    }
    return m
  }, [stages, optimistic, searchQuery])

  // Total filtrado para el contador del buscador
  const filteredTotal = useMemo(
    () => Array.from(byStage.values()).reduce((acc, arr) => acc + arr.length, 0),
    [byStage]
  )

  function handleDragStart(e: DragStartEvent) {
    const id = String(e.active.id)
    if (id.startsWith('lead:')) {
      const leadId = id.slice('lead:'.length)
      setActiveDrag(optimistic.find((l) => l.id === leadId) ?? null)
    }
  }

  function handleDragEnd(e: DragEndEvent) {
    setActiveDrag(null)
    const { active, over } = e
    if (!over) return
    const activeId = String(active.id)
    const overId = String(over.id)
    if (!activeId.startsWith('lead:') || !overId.startsWith('stage:')) return

    const leadId = activeId.slice('lead:'.length)
    const stageId = overId.slice('stage:'.length)
    const lead = optimistic.find((l) => l.id === leadId)
    if (!lead || lead.stage_id === stageId) return

    // Optimistic move
    setOptimistic((prev) =>
      prev.map((l) => (l.id === leadId ? { ...l, stage_id: stageId } : l))
    )

    // Persist
    startTransition(async () => {
      const res = await updateLeadStage({ id: leadId, stageId })
      if (!res.success) {
        // Rollback
        setOptimistic((prev) =>
          prev.map((l) => (l.id === leadId ? { ...l, stage_id: lead.stage_id } : l))
        )
      }
      router.refresh()
    })
  }

  function changePipeline(id: string) {
    const url = new URL(window.location.href)
    url.searchParams.set('pipeline', id)
    router.push(url.pathname + url.search, { scroll: false })
  }

  const activePipeline = pipelines.find((p) => p.id === activePipelineId) ?? null

  return (
    <>
      {/* ─── Toolbar ─── */}
      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-[14px] border border-neutral-200 bg-cream p-3">
        {/* Pipeline selector */}
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-neutral-400">
            Pipeline
          </span>
          {pipelines.length > 1 ? (
            <select
              value={activePipelineId}
              onChange={(e) => changePipeline(e.target.value)}
              className="rounded-[10px] border border-neutral-200 bg-off-white px-2.5 py-2 text-[13px] font-bold text-salvaje-deep focus:border-salvaje-deep focus:outline-none"
            >
              {pipelines.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          ) : (
            <span className="rounded-[10px] border border-neutral-200 bg-off-white px-3 py-1.5 text-[13px] font-bold text-salvaje-deep">
              {activePipeline?.name ?? '—'}
            </span>
          )}
        </div>

        {/* Buscador frontend (mismo look que /crm/leads) */}
        <div className="relative min-w-[260px] flex-1">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[14px] text-neutral-400">
            ⌕
          </span>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar lead por nombre o email…"
            className="w-full rounded-[10px] border border-neutral-200 bg-off-white py-2 pl-9 pr-3 text-[13px] text-neutral-900 placeholder:text-neutral-400 focus:border-salvaje-deep focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded px-1.5 py-0.5 text-[10px] font-bold text-neutral-400 hover:text-salvaje-deep"
              title="Limpiar búsqueda"
            >
              ✕
            </button>
          )}
        </div>
        {searchQuery && (
          <span className="text-[11px] font-bold text-neutral-500">
            {filteredTotal} resultado{filteredTotal === 1 ? '' : 's'}
          </span>
        )}

        <span className="ml-auto" />

        <button
          type="button"
          onClick={() => setShowCreatePipeline(true)}
          className="rounded-[10px] border border-neutral-200 bg-cream px-3 py-2 text-[12px] font-bold text-neutral-700 hover:border-salvaje-deep hover:text-salvaje-deep"
        >
          + Nuevo pipeline
        </button>
        <button
          type="button"
          onClick={() => {
            setAddStageId(stages[0]?.id ?? null)
            setShowAdd(true)
          }}
          className="rounded-[10px] bg-salvaje-deep px-3.5 py-2 text-[12px] font-bold text-cream hover:bg-salvaje-mid"
        >
          + Añadir lead
        </button>
      </div>

      {/* ─── Board ─── */}
      <DndContext
        sensors={sensors}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setActiveDrag(null)}
      >
        <div className="flex gap-3 overflow-x-auto pb-4">
          {stages.map((stage) => (
            <StageColumn
              key={stage.id}
              stage={stage}
              leads={byStage.get(stage.id) ?? []}
              onAddLead={() => {
                setAddStageId(stage.id)
                setShowAdd(true)
              }}
              onClickLead={setOpenLead}
              dimmed={isPending}
            />
          ))}
        </div>

        <DragOverlay dropAnimation={null}>
          {activeDrag && <LeadCardGhost lead={activeDrag} />}
        </DragOverlay>
      </DndContext>

      {/* Drawers */}
      <LeadDetailDrawer
        open={openLead !== null}
        lead={openLead}
        pipeline={activePipeline}
        stages={stages}
        onClose={() => setOpenLead(null)}
      />
      <AddLeadDrawer
        open={showAdd}
        stages={
          // Forzar que el stage por defecto sea el seleccionado
          addStageId
            ? [stages.find((s) => s.id === addStageId)!, ...stages.filter((s) => s.id !== addStageId)]
            : stages
        }
        onClose={() => {
          setShowAdd(false)
          setAddStageId(null)
        }}
      />
      <CreatePipelineModal
        open={showCreatePipeline}
        onClose={() => setShowCreatePipeline(false)}
      />
    </>
  )
}

// ─── Stage column ───────────────────────────────────────────────────────────

function StageColumn({
  stage,
  leads,
  onAddLead,
  onClickLead,
  dimmed,
}: {
  stage: PipelineStage
  leads: Lead[]
  onAddLead: () => void
  onClickLead: (l: Lead) => void
  dimmed: boolean
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `stage:${stage.id}` })
  const cls = STAGE_COLOR_CLASSES[stage.color]
  const totalValue = leads.reduce((acc, l) => acc + (l.value ?? 0), 0)

  return (
    <div
      ref={setNodeRef}
      className={`flex w-[300px] flex-shrink-0 flex-col rounded-[12px] border bg-cream transition-colors ${
        isOver ? 'border-salvaje-deep bg-salvaje-faint' : 'border-neutral-200'
      } ${dimmed ? 'opacity-90' : ''}`}
    >
      {/* Header con barra de color */}
      <header className="rounded-t-[12px] border-b border-neutral-200 bg-sand px-3 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className={`h-2.5 w-2.5 rounded-full ${cls.bar}`} />
            <span className="text-[12px] font-bold uppercase tracking-[0.06em] text-neutral-700">
              {stage.name}
            </span>
          </div>
          <span className="rounded-full bg-cream px-2 py-0.5 font-mono text-[10.5px] font-bold text-neutral-500">
            {leads.length}
          </span>
        </div>
        {totalValue > 0 && (
          <p className="mt-1 text-[10.5px] text-neutral-500">
            {totalValue.toLocaleString('es-ES')}€ acumulado
          </p>
        )}
      </header>

      {/* Cards */}
      <div className="flex-1 space-y-2 p-2">
        {leads.length === 0 && (
          <div className="rounded-[10px] border border-dashed border-neutral-200 bg-off-white py-6 text-center text-[10px] uppercase tracking-[0.08em] text-neutral-300">
            Vacío
          </div>
        )}
        {leads.map((l) => (
          <LeadCard key={l.id} lead={l} onClick={() => onClickLead(l)} />
        ))}
      </div>

      {/* Footer "+" para añadir directo en este stage */}
      <button
        type="button"
        onClick={onAddLead}
        className="flex items-center justify-center gap-1 border-t border-neutral-200 py-2 text-[11px] font-bold text-neutral-500 transition-colors hover:bg-salvaje-faint hover:text-salvaje-deep"
      >
        + Añadir lead
      </button>
    </div>
  )
}

// ─── Lead card (kanban) ────────────────────────────────────────────────────

function LeadCard({ lead, onClick }: { lead: Lead; onClick: () => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `lead:${lead.id}`,
  })
  const style: React.CSSProperties = transform
    ? {
        transform: CSS.Translate.toString(transform),
        opacity: isDragging ? 0.4 : 1,
      }
    : {}
  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={(e) => {
        // Solo abrir drawer si no estamos arrastrando
        if (!isDragging) onClick()
        e.stopPropagation()
      }}
      className="group cursor-pointer rounded-[10px] border border-neutral-200 bg-cream p-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-all hover:border-salvaje-deep hover:shadow-[0_4px_12px_rgba(36, 75, 75,0.08)]"
    >
      {/* Drag handle (toda la card es draggable, pero ⠿ es affordance) */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h4 className="truncate text-[13px] font-bold text-neutral-900 group-hover:text-salvaje-deep">
            {lead.full_name}
          </h4>
          <p className="mt-0.5 truncate text-[11px] text-neutral-500">{lead.email}</p>
        </div>
        <button
          {...listeners}
          {...attributes}
          onClick={(e) => e.stopPropagation()}
          className="flex h-6 w-6 cursor-grab items-center justify-center rounded text-[14px] text-neutral-300 opacity-0 transition-opacity group-hover:opacity-100 active:cursor-grabbing"
          title="Arrastrar"
        >
          ⠿
        </button>
      </div>

      {lead.tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {lead.tags.slice(0, 2).map((t) => (
            <span
              key={t}
              className="rounded-full border border-salvaje-pale bg-salvaje-faint px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.04em] text-salvaje-deep"
            >
              {t}
            </span>
          ))}
          {lead.tags.length > 2 && (
            <span className="text-[10px] text-neutral-400">+{lead.tags.length - 2}</span>
          )}
        </div>
      )}

      <div className="mt-2 flex items-center justify-between text-[10.5px] text-neutral-500">
        <span className="font-mono">
          {lead.value != null ? `${lead.value.toLocaleString('es-ES')}€` : '—'}
        </span>
        <span title="Días en esta etapa">{daysInStage(lead)}d</span>
      </div>

      <p className="mt-1 truncate text-[10px] text-neutral-300">
        {formatSource(lead.source)}
      </p>
    </div>
  )
}

function LeadCardGhost({ lead }: { lead: Lead }) {
  return (
    <div className="w-[280px] rotate-2 rounded-[10px] border-2 border-salvaje-deep bg-cream p-2.5 shadow-[0_8px_24px_rgba(0,0,0,0.18)]">
      <h4 className="truncate text-[13px] font-bold text-salvaje-deep">
        {lead.full_name}
      </h4>
      <p className="mt-0.5 truncate text-[11px] text-neutral-500">{lead.email}</p>
    </div>
  )
}
