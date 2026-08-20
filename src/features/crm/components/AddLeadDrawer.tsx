'use client'

import { useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { addLeadManually } from '../services/leadsService'
import type { PipelineStage } from '../types/lead'
import { STAGE_COLOR_CLASSES } from '../types/lead'

interface Props {
  open: boolean
  stages: PipelineStage[]
  onClose: () => void
}

/**
 * Drawer para crear un lead manualmente (estilo "Add Contact" de GoHighLevel).
 * Se abre desde el botón "Añadir lead" de la toolbar. Al guardar, refresca
 * la tabla y ya aparece la fila nueva.
 */
export function AddLeadDrawer({ open, stages, onClose }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [value, setValue] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState('')
  const [stageId, setStageId] = useState<string>('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setName('')
      setEmail('')
      setPhone('')
      setValue('')
      setTags([])
      setTagInput('')
      setNotes('')
      setError(null)
      setStageId(stages[0]?.id ?? '')
    }
  }, [open, stages])

  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  function addTag() {
    const t = tagInput.trim()
    if (!t || tags.includes(t)) {
      setTagInput('')
      return
    }
    setTags([...tags, t])
    setTagInput('')
  }

  function submit() {
    setError(null)
    startTransition(async () => {
      const res = await addLeadManually({
        full_name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        value: value ? Number(value) : undefined,
        tags: tags.length > 0 ? tags : undefined,
        notes: notes.trim() || undefined,
        stageId: stageId || undefined,
      })
      if (res.success) {
        onClose()
        router.refresh()
      } else {
        setError(res.error ?? 'Error al crear el lead')
      }
    })
  }

  return (
    <>
      <div onClick={onClose} className="fixed inset-0 z-40 bg-black/30 backdrop-blur-[2px]" />
      <aside className="fixed right-0 top-0 z-50 flex h-screen w-full max-w-[440px] flex-col overflow-hidden bg-cream shadow-[-8px_0_32px_rgba(0,0,0,0.12)]">
        <header className="flex items-center justify-between border-b border-neutral-200 px-6 py-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-salvaje-mid">
              Nuevo lead
            </p>
            <h2 className="text-[18px] font-black text-salvaje-deep">Añadir contacto</h2>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-md text-[16px] text-neutral-500 hover:bg-sand hover:text-salvaje-deep"
          >
            ✕
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-6">
          <Field label="Nombre completo *">
            <input
              type="text"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ana López"
              className={inputCls}
            />
          </Field>
          <Field label="Email *">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ana@example.com"
              className={inputCls}
            />
          </Field>
          <Field label="Teléfono">
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+34 600 000 000"
              className={inputCls}
            />
          </Field>
          <Field label="Etapa del pipeline">
            <select
              value={stageId}
              onChange={(e) => setStageId(e.target.value)}
              className={inputCls}
            >
              {stages.length === 0 && <option value="">Sin pipeline</option>}
              {stages.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            {stageId && (
              <div className="mt-1.5">
                {(() => {
                  const stage = stages.find((s) => s.id === stageId)
                  if (!stage) return null
                  const cls = STAGE_COLOR_CLASSES[stage.color]
                  return (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] ${cls.pill}`}
                    >
                      {stage.name}
                    </span>
                  )
                })()}
              </div>
            )}
          </Field>
          <Field label="Valor del deal (€)">
            <input
              type="number"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="0"
              className={inputCls}
            />
          </Field>
          <Field label="Etiquetas">
            <div className="mb-1.5 flex flex-wrap gap-1.5">
              {tags.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-1 rounded-full border border-salvaje-pale bg-salvaje-faint px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.04em] text-salvaje-deep"
                >
                  {t}
                  <button
                    type="button"
                    onClick={() => setTags(tags.filter((x) => x !== t))}
                    className="text-[12px] hover:text-salvaje-mid"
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
                placeholder="Lead caliente, VIP…"
                className={inputCls}
              />
              <button
                type="button"
                onClick={addTag}
                className="rounded-md border border-neutral-200 bg-cream px-2.5 py-1.5 text-[11px] font-bold text-neutral-700 hover:border-salvaje-deep"
              >
                +
              </button>
            </div>
          </Field>
          <Field label="Notas">
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
              placeholder="Contexto inicial, dónde lo conociste…"
              className={inputCls}
            />
          </Field>

          {error && (
            <p className="mt-2 rounded-[10px] border border-status-red/30 bg-status-red-bg px-3 py-2 text-[12px] text-status-red">
              {error}
            </p>
          )}
        </div>

        <footer className="flex items-center justify-end gap-2 border-t border-neutral-200 px-6 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-neutral-200 bg-cream px-3 py-2 text-[12px] font-bold text-neutral-700 hover:border-salvaje-deep"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={!name.trim() || !email.trim() || isPending}
            className="rounded-md bg-salvaje-deep px-4 py-2 text-[12px] font-bold text-cream hover:bg-salvaje-mid disabled:opacity-50"
          >
            {isPending ? 'Creando…' : 'Crear lead'}
          </button>
        </footer>
      </aside>
    </>
  )
}

const inputCls =
  'w-full rounded-[10px] border border-neutral-200 bg-cream px-2.5 py-2 text-[12.5px] text-neutral-900 focus:border-salvaje-deep focus:outline-none'

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="mb-3.5 block">
      <span className="mb-1 block text-[10px] font-bold uppercase tracking-[0.1em] text-neutral-400">
        {label}
      </span>
      {children}
    </label>
  )
}
