'use client'

import { useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  updateLead,
  updateLeadStage,
  deleteLead,
} from '../services/leadsService'
import { listActivitiesForLead, addNote } from '../services/activitiesService'
import type {
  Lead,
  LeadActivity,
  PipelineStage,
  Pipeline,
  ActivityKind,
} from '../types/lead'
import { formatSource, daysInStage, STAGE_COLOR_CLASSES } from '../types/lead'

interface Props {
  open: boolean
  lead: Lead | null
  pipeline: Pipeline | null
  stages: PipelineStage[]
  onClose: () => void
}

/**
 * Ficha unificada del lead estilo GoHighLevel — el MISMO componente que se
 * abre desde la tabla y desde el kanban. Layout 3 paneles:
 *
 *   ┌─────────────┬───────────────────────┬───────────────┐
 *   │  Contact    │  Conversation +       │  Tabs         │
 *   │  info       │  Activity timeline    │  (Activity /  │
 *   │  (left)     │  (center)             │   Tasks /     │
 *   │             │                       │   Notes /     │
 *   │             │                       │   Pipeline)   │
 *   └─────────────┴───────────────────────┴───────────────┘
 *
 * Drawer derecho deslizable. Cierre con backdrop, ✕ o ESC.
 */
export function LeadDetailDrawer({ open, lead, pipeline, stages, onClose }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [activities, setActivities] = useState<LeadActivity[]>([])
  const [activeTab, setActiveTab] = useState<'activity' | 'notes' | 'pipeline'>('activity')

  // Form local mirror (auto-save on blur)
  const [draftName, setDraftName] = useState('')
  const [draftEmail, setDraftEmail] = useState('')
  const [draftPhone, setDraftPhone] = useState('')
  const [draftValue, setDraftValue] = useState('')
  const [draftTags, setDraftTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState('')
  const [noteBody, setNoteBody] = useState('')
  const [error, setError] = useState<string | null>(null)
  /**
   * Mirror local del stage_id para reflejar cambios optimistas inmediatamente
   * sin esperar a que el server component vuelva a entregar el lead.
   * El "AQUÍ" se calcula desde aquí, no desde lead.stage_id directamente.
   */
  const [currentStageId, setCurrentStageId] = useState<string | null>(null)

  // Sync draft cuando cambia el lead
  useEffect(() => {
    if (!lead) return
    setDraftName(lead.full_name)
    setDraftEmail(lead.email)
    setDraftPhone(lead.phone ?? '')
    setDraftValue(lead.value != null ? String(lead.value) : '')
    setDraftTags(lead.tags ?? [])
    setCurrentStageId(lead.stage_id)
    setError(null)
  }, [lead])

  // Cargar timeline cuando se abre
  useEffect(() => {
    if (!open || !lead) return
    let alive = true
    listActivitiesForLead(lead.id)
      .then((rows) => {
        if (alive) setActivities(rows)
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [open, lead])

  // ESC para cerrar
  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open || !lead) return null

  // Resolvemos la etapa activa por el mirror local primero (optimistic UI)
  // y caemos al stage_id del prop sólo si no se ha tocado.
  const effectiveStageId = currentStageId ?? lead.stage_id
  const currentStage = stages.find((s) => s.id === effectiveStageId) ?? null
  const colorCls = currentStage ? STAGE_COLOR_CLASSES[currentStage.color] : STAGE_COLOR_CLASSES.neutral

  function persist(patch: Parameters<typeof updateLead>[0]) {
    setError(null)
    startTransition(async () => {
      const res = await updateLead(patch)
      if (!res.success) setError(res.error ?? 'Error al guardar')
      router.refresh()
    })
  }

  function moveToStage(stageId: string) {
    if (!lead) return
    // Update optimista del mirror local: el badge de "AQUÍ" y la pildora de
    // estado en el header reflejan el cambio inmediatamente.
    const previousStageId = currentStageId
    setCurrentStageId(stageId)
    startTransition(async () => {
      const res = await updateLeadStage({ id: lead.id, stageId })
      if (!res.success) {
        // Rollback si falla
        setCurrentStageId(previousStageId)
        setError(res.error ?? 'Error al mover')
        return
      }
      router.refresh()
      // Recargar timeline para ver el stage_change que añadió el trigger SQL
      const rows = await listActivitiesForLead(lead.id)
      setActivities(rows)
    })
  }

  function submitNote() {
    if (!noteBody.trim() || !lead) return
    startTransition(async () => {
      const res = await addNote({ leadId: lead.id, body: noteBody.trim() })
      if (res.success && res.activity) {
        setActivities((prev) => [res.activity!, ...prev])
        setNoteBody('')
      } else {
        setError(res.error ?? 'No se pudo añadir la nota')
      }
    })
  }

  function removeLead() {
    if (!lead) return
    if (!confirm(`¿Eliminar lead "${lead.full_name}"? Esta acción no se puede deshacer.`)) return
    startTransition(async () => {
      const res = await deleteLead(lead.id)
      if (res.success) {
        onClose()
        router.refresh()
      } else {
        setError(res.error ?? 'No se pudo eliminar')
      }
    })
  }

  function addTag() {
    if (!lead) return
    const t = tagInput.trim()
    if (!t) return
    if (draftTags.includes(t)) {
      setTagInput('')
      return
    }
    const next = [...draftTags, t]
    setDraftTags(next)
    setTagInput('')
    persist({ id: lead.id, tags: next })
  }

  function removeTag(t: string) {
    if (!lead) return
    const next = draftTags.filter((x) => x !== t)
    setDraftTags(next)
    persist({ id: lead.id, tags: next })
  }

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 z-40 bg-black/30 backdrop-blur-[2px] transition-opacity"
      />
      {/* Drawer */}
      <aside className="fixed right-0 top-0 z-50 flex h-screen w-full max-w-[1100px] flex-col overflow-hidden bg-cream shadow-[-8px_0_32px_rgba(0,0,0,0.12)]">
        {/* Header */}
        <header className="flex items-center justify-between border-b border-neutral-200 bg-cream px-6 py-3">
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-md text-[16px] text-neutral-500 hover:bg-sand hover:text-salvaje-deep"
              title="Cerrar (Esc)"
            >
              ✕
            </button>
            <div>
              <h2 className="text-[18px] font-black leading-tight text-salvaje-deep">
                {draftName || 'Sin nombre'}
              </h2>
              <p className="mt-0.5 text-[11.5px] text-neutral-500">
                {formatSource(lead.source)} ·{' '}
                {new Date(lead.created_at).toLocaleDateString('es-ES', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {currentStage && (
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.06em] ${colorCls.pill}`}
              >
                {currentStage.name} · {daysInStage(lead)}d
              </span>
            )}
            <button
              type="button"
              onClick={removeLead}
              disabled={isPending}
              className="rounded-md border border-status-red/30 bg-status-red-bg px-2.5 py-1 text-[11px] font-bold text-status-red hover:bg-status-red/20 disabled:opacity-50"
            >
              Eliminar
            </button>
          </div>
        </header>

        {error && (
          <div className="border-b border-status-red/30 bg-status-red-bg px-6 py-2 text-[12px] text-status-red">
            {error}
          </div>
        )}

        {/* 3 panels */}
        <div className="flex flex-1 overflow-hidden">
          {/* ═══════════ LEFT: Contact info ═══════════ */}
          <section className="w-[300px] flex-shrink-0 overflow-y-auto border-r border-neutral-200 bg-off-white p-5">
            <SectionLabel>Datos de contacto</SectionLabel>

            <Field label="Nombre">
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                onBlur={() => draftName !== lead.full_name && persist({ id: lead.id, full_name: draftName })}
                className={inputCls}
              />
            </Field>
            <Field label="Email">
              <input
                type="email"
                value={draftEmail}
                onChange={(e) => setDraftEmail(e.target.value)}
                onBlur={() => draftEmail !== lead.email && persist({ id: lead.id, email: draftEmail })}
                className={inputCls}
              />
            </Field>
            <Field label="Teléfono">
              <input
                type="tel"
                value={draftPhone}
                onChange={(e) => setDraftPhone(e.target.value)}
                onBlur={() =>
                  draftPhone !== (lead.phone ?? '') &&
                  persist({ id: lead.id, phone: draftPhone || null })
                }
                className={inputCls}
                placeholder="+34 600 000 000"
              />
            </Field>
            <Field label="Valor del deal (€)">
              <input
                type="number"
                value={draftValue}
                onChange={(e) => setDraftValue(e.target.value)}
                onBlur={() => {
                  const num = draftValue ? Number(draftValue) : null
                  if (num !== lead.value) persist({ id: lead.id, value: num })
                }}
                className={inputCls}
                placeholder="0"
              />
            </Field>

            <SectionLabel className="mt-5">Etiquetas</SectionLabel>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {draftTags.length === 0 && (
                <span className="text-[11px] text-neutral-400">Sin etiquetas</span>
              )}
              {draftTags.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-1 rounded-full border border-salvaje-pale bg-salvaje-faint px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.04em] text-salvaje-deep"
                >
                  {t}
                  <button
                    type="button"
                    onClick={() => removeTag(t)}
                    className="text-[12px] text-salvaje-mid hover:text-salvaje-deep"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-1">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    addTag()
                  }
                }}
                placeholder="Nueva etiqueta…"
                className={inputCls}
              />
              <button
                type="button"
                onClick={addTag}
                className="rounded-md border border-neutral-200 bg-cream px-2.5 py-1.5 text-[11px] font-bold text-neutral-700 hover:border-salvaje-deep hover:text-salvaje-deep"
              >
                +
              </button>
            </div>

            <SectionLabel className="mt-5">Origen</SectionLabel>
            <p className="rounded-[10px] border border-neutral-200 bg-cream px-3 py-2 text-[12px] text-neutral-700">
              {formatSource(lead.source)}
            </p>
          </section>

          {/* ═══════════ CENTER: Activity timeline + note input ═══════════ */}
          <section className="flex flex-1 flex-col overflow-hidden">
            <div className="flex items-center gap-2 border-b border-neutral-200 px-6 py-3">
              {(['activity', 'notes', 'pipeline'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setActiveTab(t)}
                  className={`rounded-md px-3 py-1.5 text-[12px] font-bold uppercase tracking-[0.06em] transition-colors ${
                    activeTab === t
                      ? 'bg-salvaje-faint text-salvaje-deep'
                      : 'text-neutral-500 hover:text-salvaje-deep'
                  }`}
                >
                  {t === 'activity' ? 'Actividad' : t === 'notes' ? 'Añadir nota' : 'Pipeline'}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-4">
              {activeTab === 'activity' && (
                <ActivityTimeline activities={activities} stages={stages} />
              )}

              {activeTab === 'notes' && (
                <div>
                  <textarea
                    value={noteBody}
                    onChange={(e) => setNoteBody(e.target.value)}
                    rows={6}
                    placeholder="Escribe una nota: contexto del lead, anotaciones de llamada, recordatorios…"
                    className="w-full rounded-[10px] border border-neutral-200 bg-cream px-3 py-2.5 text-[13px] text-neutral-900 focus:border-salvaje-deep focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={submitNote}
                    disabled={!noteBody.trim() || isPending}
                    className="mt-2 rounded-[10px] bg-salvaje-deep px-4 py-2 text-[12px] font-bold text-cream hover:bg-salvaje-mid disabled:opacity-50"
                  >
                    Guardar nota
                  </button>
                </div>
              )}

              {activeTab === 'pipeline' && pipeline && (
                <div>
                  <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.1em] text-neutral-500">
                    Pipeline · {pipeline.name}
                  </p>
                  <div className="flex flex-col gap-2">
                    {stages.map((s) => {
                      const cls = STAGE_COLOR_CLASSES[s.color]
                      const active = s.id === effectiveStageId
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => !active && moveToStage(s.id)}
                          disabled={active || isPending}
                          className={`flex items-center justify-between gap-3 rounded-[10px] border px-3 py-2.5 text-left transition-all ${
                            active
                              ? `${cls.pill} ring-2 ring-salvaje-deep/30`
                              : 'border-neutral-200 bg-cream text-neutral-700 hover:border-salvaje-deep'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span className={`inline-block h-2.5 w-2.5 rounded-full ${cls.bar}`} />
                            <span className="text-[13px] font-bold">{s.name}</span>
                          </div>
                          {active ? (
                            <span className="text-[10px] font-bold uppercase tracking-[0.06em]">
                              ● Aquí
                            </span>
                          ) : (
                            <span className="text-[10px] text-neutral-400">→ Mover</span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      </aside>
    </>
  )
}

// ─── Subcomponentes UI ──────────────────────────────────────────────────────

function ActivityTimeline({
  activities,
  stages,
}: {
  activities: LeadActivity[]
  stages: PipelineStage[]
}) {
  if (activities.length === 0) {
    return (
      <p className="py-12 text-center text-[12.5px] text-neutral-400">
        Aún no hay actividad para este lead.
      </p>
    )
  }
  return (
    <ul className="relative pl-5">
      <span className="absolute bottom-0 left-[8px] top-1 w-px bg-neutral-200" />
      {activities.map((a) => (
        <li key={a.id} className="relative mb-4 last:mb-0">
          <span className="absolute left-[-21px] top-1 flex h-4 w-4 items-center justify-center rounded-full border-2 border-cream bg-salvaje-deep text-[8px] font-black text-cream">
            {iconFor(a.kind)}
          </span>
          <div className="rounded-[10px] border border-neutral-200 bg-cream px-3 py-2.5">
            <p className="text-[12.5px] font-bold text-neutral-900">
              {labelFor(a, stages)}
            </p>
            {payloadDetail(a) && (
              <p className="mt-0.5 text-[11.5px] text-neutral-500">{payloadDetail(a)}</p>
            )}
            <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.06em] text-neutral-300">
              {timeAgo(a.created_at)}
            </p>
          </div>
        </li>
      ))}
    </ul>
  )
}

function iconFor(k: ActivityKind): string {
  return (
    {
      created: '✦',
      form_submit: '↓',
      stage_change: '⇄',
      tag_added: '+',
      tag_removed: '-',
      note: '✎',
      email_sent: '✉',
      email_opened: '◉',
      email_clicked: '◎',
      call_logged: '☎',
      whatsapp_sent: '◐',
      whatsapp_received: '◑',
      value_changed: '$',
      imported: '⇪',
    }[k] ?? '•'
  )
}

function labelFor(a: LeadActivity, stages: PipelineStage[]): string {
  switch (a.kind) {
    case 'created':
      return 'Lead creado'
    case 'form_submit': {
      const slug = a.payload.slug as string | undefined
      return slug ? `Registrado vía landing · ${slug}` : 'Registrado vía landing'
    }
    case 'stage_change': {
      const fromId = a.payload.from_stage_id as string | undefined
      const toId = a.payload.to_stage_id as string | undefined
      const fromName = stages.find((s) => s.id === fromId)?.name ?? '—'
      const toName = stages.find((s) => s.id === toId)?.name ?? '—'
      return `Movido: ${fromName} → ${toName}`
    }
    case 'tag_added':
      return `Etiqueta añadida: ${a.payload.tag ?? ''}`
    case 'tag_removed':
      return `Etiqueta retirada: ${a.payload.tag ?? ''}`
    case 'note':
      return 'Nota'
    case 'email_sent':
      return `Email enviado: ${a.payload.subject ?? ''}`
    case 'email_opened':
      return 'Email abierto'
    case 'email_clicked':
      return 'Email clicado'
    case 'call_logged':
      return 'Llamada registrada'
    case 'whatsapp_sent':
      return 'WhatsApp enviado'
    case 'whatsapp_received':
      return 'WhatsApp recibido'
    case 'value_changed':
      return `Valor actualizado: ${a.payload.value ?? ''}€`
    case 'imported':
      return 'Importado vía CSV'
    default:
      return 'Actividad'
  }
}

function payloadDetail(a: LeadActivity): string | null {
  if (a.kind === 'note') return (a.payload.body as string | undefined) ?? null
  if (a.kind === 'form_submit') {
    const at = a.payload.submitted_at as string | undefined
    if (at) return new Date(at).toLocaleString('es-ES')
  }
  return null
}

function timeAgo(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime()
  const min = Math.floor(ms / 60_000)
  if (min < 1) return 'Hace un momento'
  if (min < 60) return `Hace ${min} min`
  if (min < 60 * 24) return `Hace ${Math.floor(min / 60)} h`
  return new Date(iso).toLocaleDateString('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

// ─── UI primitives ──────────────────────────────────────────────────────────

const inputCls =
  'w-full rounded-[10px] border border-neutral-200 bg-cream px-2.5 py-1.5 text-[12.5px] text-neutral-900 focus:border-salvaje-deep focus:outline-none'

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="mb-2.5 block">
      <span className="mb-1 block text-[10px] font-bold uppercase tracking-[0.1em] text-neutral-400">
        {label}
      </span>
      {children}
    </label>
  )
}

function SectionLabel({
  children,
  className = '',
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <p
      className={`mb-2 text-[10px] font-bold uppercase tracking-[0.12em] text-salvaje-mid ${className}`}
    >
      {children}
    </p>
  )
}
