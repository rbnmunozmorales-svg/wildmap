'use client'

import { useState, useTransition } from 'react'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { LeadDetailDrawer } from './LeadDetailDrawer'
import { AddLeadDrawer } from './AddLeadDrawer'
import { ImportLeadsWizard } from './ImportLeadsWizard'
import { LeadsToolbar } from './LeadsToolbar'
import { BulkActionsBar } from './BulkActionsBar'
import { exportLeadsCSV } from '../services/leadsService'
import type {
  Lead,
  LegacyLeadStatus,
  Pipeline,
  PipelineStage,
} from '../types/lead'
import {
  STAGE_COLOR_CLASSES,
  daysInStage,
  formatSource,
} from '../types/lead'

/** Columnas visibles configurables (clon GHL column picker). */
export type LeadColumnKey =
  | 'name'
  | 'email'
  | 'phone'
  | 'tags'
  | 'source'
  | 'stage'
  | 'value'
  | 'created'
  | 'lastActivity'

const ALL_COLUMNS: Array<{ key: LeadColumnKey; label: string; default: boolean }> = [
  { key: 'name', label: 'Nombre', default: true },
  { key: 'email', label: 'Email', default: true },
  { key: 'phone', label: 'Teléfono', default: true },
  { key: 'tags', label: 'Etiquetas', default: true },
  { key: 'source', label: 'Fuente', default: true },
  { key: 'stage', label: 'Estado pipeline', default: true },
  { key: 'value', label: 'Valor', default: false },
  { key: 'created', label: 'Fecha creación', default: true },
  { key: 'lastActivity', label: 'Última actividad', default: true },
]

interface Props {
  initialQuery: string
  initialStatus: LegacyLeadStatus | 'ALL'
  initialSource: string
  initialTag: string
  leads: Lead[]
  total: number
  page: number
  pageSize: number
  pipeline: Pipeline | null
  stages: PipelineStage[]
  allTags: string[]
  allSources: string[]
}

/**
 * Shell que orquesta toda la vista CRM · Leads:
 *  - Toolbar (search · filtros · column picker · Add · Import · Export)
 *  - Tabla con multi-select + click fila → drawer detalle
 *  - Bulk actions bar flotante cuando hay selección
 *  - Drawers: detalle, add manual, import CSV
 *
 * Click en cualquier fila → mismo `LeadDetailDrawer` que abre el kanban.
 * Mover stage en el drawer → se refleja inmediatamente en la tabla.
 */
export function LeadsTableShell({
  initialQuery,
  initialStatus,
  initialSource,
  initialTag,
  leads,
  total,
  page,
  pageSize,
  pipeline,
  stages,
  allTags,
  allSources,
}: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const [openLead, setOpenLead] = useState<Lead | null>(null)
  const [showAdd, setShowAdd] = useState(false)
  const [showImport, setShowImport] = useState(false)
  const [showColumns, setShowColumns] = useState(false)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [visibleCols, setVisibleCols] = useState<Set<LeadColumnKey>>(
    () => new Set(ALL_COLUMNS.filter((c) => c.default).map((c) => c.key))
  )
  const [, startTransition] = useTransition()
  const [exporting, setExporting] = useState(false)

  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  function toggleSelect(id: string) {
    const next = new Set(selected)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setSelected(next)
  }

  function toggleSelectAll() {
    if (selected.size === leads.length) setSelected(new Set())
    else setSelected(new Set(leads.map((l) => l.id)))
  }

  function toggleCol(c: LeadColumnKey) {
    const next = new Set(visibleCols)
    if (next.has(c)) next.delete(c)
    else next.add(c)
    setVisibleCols(next)
  }

  function goToPage(p: number) {
    const params = new URLSearchParams(searchParams.toString())
    if (p <= 1) params.delete('page')
    else params.set('page', String(p))
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`, { scroll: false })
    })
  }

  async function handleExport() {
    setExporting(true)
    try {
      const res = await exportLeadsCSV()
      if (!res.success || !res.csv) return
      const blob = new Blob([res.csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = res.filename ?? 'leads.csv'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } finally {
      setExporting(false)
    }
  }

  return (
    <>
      <LeadsToolbar
        initialQuery={initialQuery}
        initialStatus={initialStatus}
        initialSource={initialSource}
        initialTag={initialTag}
        allTags={allTags}
        allSources={allSources}
        onAdd={() => setShowAdd(true)}
        onImport={() => setShowImport(true)}
        onExport={handleExport}
        exporting={exporting}
        onToggleColumns={() => setShowColumns((s) => !s)}
      />

      {/* Column picker inline */}
      {showColumns && (
        <div className="mb-3 rounded-[14px] border border-neutral-200 bg-cream p-3">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.1em] text-neutral-500">
            Columnas visibles
          </p>
          <div className="flex flex-wrap gap-1.5">
            {ALL_COLUMNS.map((c) => {
              const on = visibleCols.has(c.key)
              return (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => toggleCol(c.key)}
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold transition-colors ${
                    on
                      ? 'border-salvaje-deep bg-salvaje-faint text-salvaje-deep'
                      : 'border-neutral-200 bg-cream text-neutral-500 hover:border-salvaje-deep'
                  }`}
                >
                  {on ? '✓ ' : ''}
                  {c.label}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {leads.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="overflow-hidden rounded-[14px] border border-neutral-200 bg-cream shadow-[0_1px_3px_rgba(36, 75, 75,0.04)]">
          <table className="w-full border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-neutral-200 bg-sand text-left text-[10px] font-bold uppercase tracking-[0.1em] text-neutral-500">
                <th className="w-10 px-3 py-3">
                  <input
                    type="checkbox"
                    checked={selected.size > 0 && selected.size === leads.length}
                    onChange={toggleSelectAll}
                    className="h-3.5 w-3.5 rounded border-neutral-300 accent-salvaje-deep"
                  />
                </th>
                {visibleCols.has('name') && <th className="px-3 py-3">Nombre</th>}
                {visibleCols.has('email') && <th className="px-3 py-3">Email</th>}
                {visibleCols.has('phone') && <th className="px-3 py-3">Teléfono</th>}
                {visibleCols.has('tags') && <th className="px-3 py-3">Etiquetas</th>}
                {visibleCols.has('source') && <th className="px-3 py-3">Fuente</th>}
                {visibleCols.has('stage') && <th className="px-3 py-3">Estado pipeline</th>}
                {visibleCols.has('value') && <th className="px-3 py-3 text-right">Valor</th>}
                {visibleCols.has('created') && <th className="px-3 py-3">Creación</th>}
                {visibleCols.has('lastActivity') && (
                  <th className="px-3 py-3">Última actividad</th>
                )}
              </tr>
            </thead>
            <tbody>
              {leads.map((lead) => {
                const stage = stages.find((s) => s.id === lead.stage_id)
                const stageCls = stage ? STAGE_COLOR_CLASSES[stage.color] : null
                const isSelected = selected.has(lead.id)
                return (
                  <tr
                    key={lead.id}
                    onClick={() => setOpenLead(lead)}
                    className={`group cursor-pointer border-b border-neutral-200 transition-colors last:border-0 ${
                      isSelected ? 'bg-salvaje-faint/40' : 'hover:bg-off-white'
                    }`}
                  >
                    <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelect(lead.id)}
                        className="h-3.5 w-3.5 rounded border-neutral-300 accent-salvaje-deep"
                      />
                    </td>
                    {visibleCols.has('name') && (
                      <td className="px-3 py-3 font-bold text-neutral-900 group-hover:text-salvaje-deep">
                        {lead.full_name}
                      </td>
                    )}
                    {visibleCols.has('email') && (
                      <td className="px-3 py-3 text-neutral-700">{lead.email}</td>
                    )}
                    {visibleCols.has('phone') && (
                      <td className="px-3 py-3 font-mono text-[12px] text-neutral-500">
                        {lead.phone ?? '—'}
                      </td>
                    )}
                    {visibleCols.has('tags') && (
                      <td className="px-3 py-3">
                        {lead.tags.length === 0 ? (
                          <span className="text-[11px] text-neutral-300">—</span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {lead.tags.slice(0, 2).map((t) => (
                              <span
                                key={t}
                                className="rounded-full border border-salvaje-pale bg-salvaje-faint px-1.5 py-0.5 text-[10px] font-bold text-salvaje-deep"
                              >
                                {t}
                              </span>
                            ))}
                            {lead.tags.length > 2 && (
                              <span className="text-[10px] text-neutral-400">
                                +{lead.tags.length - 2}
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                    )}
                    {visibleCols.has('source') && (
                      <td className="px-3 py-3 text-[12px] text-neutral-700">
                        {formatSource(lead.source)}
                      </td>
                    )}
                    {visibleCols.has('stage') && (
                      <td className="px-3 py-3">
                        {stage && stageCls ? (
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.04em] ${stageCls.pill}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${stageCls.bar}`} />
                            {stage.name}
                          </span>
                        ) : (
                          <span className="text-[11px] text-neutral-300">Sin etapa</span>
                        )}
                      </td>
                    )}
                    {visibleCols.has('value') && (
                      <td className="px-3 py-3 text-right font-mono text-[12px] text-neutral-700">
                        {lead.value != null ? `${lead.value.toLocaleString('es-ES')}€` : '—'}
                      </td>
                    )}
                    {visibleCols.has('created') && (
                      <td className="px-3 py-3 font-mono text-[11.5px] uppercase tracking-[0.04em] text-neutral-500">
                        {fmtDate(lead.created_at)}
                      </td>
                    )}
                    {visibleCols.has('lastActivity') && (
                      <td className="px-3 py-3 text-[12px] text-neutral-500">
                        {lead.last_activity_at
                          ? `${daysInStage(lead)}d`
                          : '—'}
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Paginación */}
      {totalPages > 1 && (
        <div className="mt-3 flex items-center justify-between text-[12px] text-neutral-500">
          <span>
            Página {page} de {totalPages} · {total} leads
          </span>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => goToPage(page - 1)}
              disabled={page <= 1}
              className="rounded-[8px] border border-neutral-200 bg-cream px-3 py-1.5 font-bold text-neutral-700 hover:border-salvaje-deep disabled:opacity-30"
            >
              ← Anterior
            </button>
            <button
              type="button"
              onClick={() => goToPage(page + 1)}
              disabled={page >= totalPages}
              className="rounded-[8px] border border-neutral-200 bg-cream px-3 py-1.5 font-bold text-neutral-700 hover:border-salvaje-deep disabled:opacity-30"
            >
              Siguiente →
            </button>
          </div>
        </div>
      )}

      {/* Bulk action bar (aparece cuando hay selección) */}
      {selected.size > 0 && (
        <BulkActionsBar
          selectedIds={Array.from(selected)}
          stages={stages}
          onClear={() => setSelected(new Set())}
        />
      )}

      {/* Drawers */}
      <LeadDetailDrawer
        open={openLead !== null}
        lead={openLead}
        pipeline={pipeline}
        stages={stages}
        onClose={() => setOpenLead(null)}
      />
      <AddLeadDrawer
        open={showAdd}
        stages={stages}
        onClose={() => setShowAdd(false)}
      />
      <ImportLeadsWizard
        open={showImport}
        onClose={() => setShowImport(false)}
      />
    </>
  )
}

function EmptyState() {
  return (
    <div className="rounded-[14px] border border-dashed border-neutral-200 bg-cream p-10 text-center">
      <div className="mb-2 text-[40px]">◉</div>
      <h3 className="text-[16px] font-black text-salvaje-deep">
        Aún no tienes leads
      </h3>
      <p className="mx-auto mt-1 max-w-md text-[13px] text-neutral-500">
        Cuando publiques tu landing de captación los leads que rellenen el
        formulario aparecerán aquí. También puedes añadirlos manualmente o
        importar desde CSV con los botones de arriba.
      </p>
    </div>
  )
}

function fmtDate(iso: string): string {
  const d = new Date(iso)
  const ms = Date.now() - d.getTime()
  const min = Math.floor(ms / 60_000)
  if (min < 60) return `Hace ${min}m`
  if (min < 60 * 24) return `Hace ${Math.floor(min / 60)}h`
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' })
}
