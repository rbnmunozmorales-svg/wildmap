'use client'

import { useState, useTransition } from 'react'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import {
  LEAD_STATUS_LABELS,
  formatSource,
  type LegacyLeadStatus,
} from '../types/lead'

interface Props {
  initialQuery: string
  initialStatus: LegacyLeadStatus | 'ALL'
  initialSource: string  // 'ALL' | source value
  initialTag: string     // '' = sin filtro
  allTags: string[]
  allSources: string[]
  onAdd: () => void
  onImport: () => void
  onExport: () => void
  exporting: boolean
  onToggleColumns: () => void
}

const STATUS_OPTIONS: Array<{ v: LegacyLeadStatus | 'ALL'; l: string }> = [
  { v: 'ALL', l: 'Todos los estados' },
  { v: 'NEW', l: LEAD_STATUS_LABELS.NEW },
  { v: 'CONFIRMED', l: LEAD_STATUS_LABELS.CONFIRMED },
  { v: 'PURCHASED', l: LEAD_STATUS_LABELS.PURCHASED },
  { v: 'CHURNED', l: LEAD_STATUS_LABELS.CHURNED },
]

/**
 * Barra superior estilo GoHighLevel: search + Add + Import + Export +
 * Columnas + filtros (tag, source, status). Sincroniza filtros con la query
 * string para que sean shareables.
 */
export function LeadsToolbar({
  initialQuery,
  initialStatus,
  initialSource,
  initialTag,
  allTags,
  allSources,
  onAdd,
  onImport,
  onExport,
  exporting,
  onToggleColumns,
}: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [query, setQuery] = useState(initialQuery)
  const [status, setStatus] = useState<LegacyLeadStatus | 'ALL'>(initialStatus)
  const [source, setSource] = useState(initialSource)
  const [tag, setTag] = useState(initialTag)
  const [isPending, startTransition] = useTransition()

  function applyFilter(next: { q?: string; status?: string; source?: string; tag?: string }) {
    const params = new URLSearchParams(searchParams.toString())
    const setOrDel = (k: string, v: string | undefined) => {
      if (v && v !== '' && v !== 'ALL') params.set(k, v)
      else params.delete(k)
    }
    setOrDel('q', next.q ?? query)
    setOrDel('status', next.status ?? status)
    setOrDel('source', next.source ?? source)
    setOrDel('tag', next.tag ?? tag)
    params.delete('page')
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`, { scroll: false })
    })
  }

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 rounded-[14px] border border-neutral-200 bg-cream p-3">
      {/* Búsqueda */}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          applyFilter({ q: query })
        }}
        className="relative min-w-[220px] flex-1"
      >
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[14px] text-neutral-400">
          ⌕
        </span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar por nombre, email o teléfono…"
          className="w-full rounded-[10px] border border-neutral-200 bg-off-white py-2 pl-9 pr-3 text-[13px] text-neutral-900 placeholder:text-neutral-400 focus:border-salvaje-deep focus:outline-none"
        />
      </form>

      {/* Filtro estado */}
      <select
        value={status}
        onChange={(e) => {
          const v = e.target.value as LegacyLeadStatus | 'ALL'
          setStatus(v)
          applyFilter({ status: v })
        }}
        className="rounded-[10px] border border-neutral-200 bg-off-white px-2.5 py-2 text-[12.5px] font-medium text-neutral-700 focus:border-salvaje-deep focus:outline-none"
      >
        {STATUS_OPTIONS.map((o) => (
          <option key={o.v} value={o.v}>
            {o.l}
          </option>
        ))}
      </select>

      {/* Filtro source */}
      <select
        value={source}
        onChange={(e) => {
          setSource(e.target.value)
          applyFilter({ source: e.target.value })
        }}
        className="rounded-[10px] border border-neutral-200 bg-off-white px-2.5 py-2 text-[12.5px] font-medium text-neutral-700 focus:border-salvaje-deep focus:outline-none"
      >
        <option value="ALL">Todas las fuentes</option>
        <option value="landing">Landing</option>
        <option value="crm-manual">Añadidos manual</option>
        <option value="import">Importados CSV</option>
        {allSources
          .filter((s) => s.startsWith('landing-'))
          .slice(0, 5)
          .map((s) => (
            <option key={s} value={s}>
              {formatSource(s)}
            </option>
          ))}
      </select>

      {/* Filtro tag (popover dropdown simple via select) */}
      {allTags.length > 0 && (
        <select
          value={tag}
          onChange={(e) => {
            setTag(e.target.value)
            applyFilter({ tag: e.target.value })
          }}
          className="rounded-[10px] border border-neutral-200 bg-off-white px-2.5 py-2 text-[12.5px] font-medium text-neutral-700 focus:border-salvaje-deep focus:outline-none"
        >
          <option value="">Todas las etiquetas</option>
          {allTags.map((t) => (
            <option key={t} value={t}>
              # {t}
            </option>
          ))}
        </select>
      )}

      <span className="ml-auto" />

      {/* Acciones derecha (estilo GHL) */}
      <button
        type="button"
        onClick={onToggleColumns}
        className="rounded-[10px] border border-neutral-200 bg-cream px-3 py-2 text-[12px] font-bold text-neutral-700 hover:border-salvaje-deep hover:text-salvaje-deep"
        title="Mostrar / ocultar columnas"
      >
        ⫶ Columnas
      </button>
      <button
        type="button"
        onClick={onImport}
        className="rounded-[10px] border border-neutral-200 bg-cream px-3 py-2 text-[12px] font-bold text-neutral-700 hover:border-salvaje-deep hover:text-salvaje-deep"
      >
        ↑ Importar
      </button>
      <button
        type="button"
        onClick={onExport}
        disabled={exporting}
        className="rounded-[10px] border border-neutral-200 bg-cream px-3 py-2 text-[12px] font-bold text-neutral-700 hover:border-salvaje-deep hover:text-salvaje-deep disabled:opacity-50"
      >
        ↓ Export CSV
      </button>
      <button
        type="button"
        onClick={onAdd}
        className="rounded-[10px] bg-salvaje-deep px-3.5 py-2 text-[12px] font-bold text-cream hover:bg-salvaje-mid"
      >
        + Añadir lead
      </button>

      {isPending && (
        <span className="ml-2 text-[11px] text-neutral-400">Filtrando…</span>
      )}
    </div>
  )
}
