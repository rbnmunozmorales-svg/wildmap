'use client'

import { useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { updateNode } from '../services/emailFlow'
import { generarVariantesAsunto } from '../prompts/asuntos'
import { generarCuerpoEmail } from '../prompts/cuerpo'
import { RichTextEditor } from './RichTextEditor'
import { EMAIL_VARIABLES, type EmailNode, type EmailPhase } from '../types'

interface Props {
  open: boolean
  node: EmailNode | null
  phase: EmailPhase
  onClose: () => void
}

/**
 * Editor individual de un email. Se abre como drawer derecho al hacer click
 * en un SendNode del canvas. Layout en 2 columnas:
 *   · Izquierda: Subject + Preview + body (textarea HTML) + botón ✦ IA
 *   · Derecha: 3 acordeones — Configuración / Adjuntos / Variables
 */
export function EmailEditor({ open, node, phase, onClose }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [subject, setSubject] = useState('')
  const [preview, setPreview] = useState('')
  const [body, setBody] = useState('')
  const [fromName, setFromName] = useState('')
  const [fromEmail, setFromEmail] = useState('')
  const [aiOpen, setAiOpen] = useState(false)
  const [aiVariants, setAiVariants] = useState<Array<{ subject: string; preview: string; pattern: string }> | null>(null)
  const [aiBusy, setAiBusy] = useState<null | string>(null)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  // Sync state cuando cambia el nodo
  useEffect(() => {
    if (!node) return
    setSubject(node.subject ?? '')
    setPreview(node.preview_text ?? '')
    setBody(node.body_html ?? '')
    setFromName(node.from_name ?? '')
    setFromEmail(node.from_email ?? '')
    setError(null)
    setSaved(false)
    setAiVariants(null)
    setAiOpen(false)
  }, [node])

  // ESC cierra
  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open || !node) return null

  function persist() {
    if (!node) return
    setError(null)
    setSaved(false)
    startTransition(async () => {
      const res = await updateNode({
        id: node.id,
        subject,
        preview_text: preview,
        body_html: body,
        from_name: fromName || null,
        from_email: fromEmail || null,
      })
      if (res.success) {
        setSaved(true)
        setTimeout(() => setSaved(false), 2000)
        router.refresh()
      } else {
        setError(res.error ?? 'Error al guardar')
      }
    })
  }

  /**
   * Inserta {{variable}} al final del cuerpo (el editor TipTap maneja el
   * cursor internamente — no podemos manipular selectionStart como en un
   * textarea, así que se añade al final como compromiso simple).
   */
  function insertVariable(key: string) {
    const placeholder = ` {{${key}}}`
    setBody((prev) => prev + placeholder)
  }

  // ─── AI helpers ─────────────────────────────────────────────────────────
  async function aiGenerateBody() {
    setAiBusy('body')
    setError(null)
    const res = await generarCuerpoEmail({
      subject: subject || 'Email del lanzamiento',
      preview: preview || '',
      phase,
      function_brief:
        'Genera el cuerpo respetando la metodología, en línea con el asunto y la fase.',
    })
    setAiBusy(null)
    if (res.success && res.body_html) setBody(res.body_html)
    else setError(res.error ?? 'Error al generar')
  }

  async function aiVariantsSubject() {
    setAiBusy('subject')
    setError(null)
    const res = await generarVariantesAsunto({
      current_subject: subject,
      body_excerpt: stripHtml(body),
      phase,
    })
    setAiBusy(null)
    if (res.success && res.variants) setAiVariants(res.variants)
    else setError(res.error ?? 'Error al generar variantes')
  }

  async function aiImproveSelection() {
    // Con el editor rich-text, la selección se gestiona dentro del propio
    // editor. Para v1 simplemente regeneramos el cuerpo entero como
    // "Generar email completo". Iteración futura: integrar selección TipTap.
    await aiGenerateBody()
  }

  return (
    <>
      <div onClick={onClose} className="fixed inset-0 z-40 bg-black/30 backdrop-blur-[2px]" />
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
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-salvaje-mid">
                Email · {phaseLabel(phase)}
              </p>
              <h2 className="text-[18px] font-black leading-tight text-salvaje-deep">
                {subject || 'Sin asunto'}
              </h2>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {saved && (
              <span className="text-[11px] font-bold text-status-green">✓ Guardado</span>
            )}
            <button
              type="button"
              onClick={persist}
              disabled={isPending}
              className="rounded-md bg-salvaje-deep px-3.5 py-2 text-[12px] font-bold text-cream hover:bg-salvaje-mid disabled:opacity-50"
            >
              {isPending ? 'Guardando…' : 'Guardar cambios'}
            </button>
          </div>
        </header>

        {error && (
          <div className="border-b border-status-red/30 bg-status-red-bg px-6 py-2 text-[12px] text-status-red">
            {error}
          </div>
        )}

        {/* 2 columns */}
        <div className="flex flex-1 overflow-hidden">
          {/* Izquierda — editor */}
          <section className="flex-1 overflow-y-auto p-6">
            <Field label="Asunto">
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Esto no te lo esperabas pero…"
                className="w-full rounded-[10px] border border-neutral-200 bg-cream px-3 py-2.5 text-[18px] font-black text-neutral-900 focus:border-salvaje-deep focus:outline-none"
              />
            </Field>
            <Field label="Vista previa (preheader)">
              <input
                type="text"
                value={preview}
                onChange={(e) => setPreview(e.target.value)}
                placeholder="El texto que verán en bandeja de entrada"
                className="w-full rounded-[10px] border border-neutral-200 bg-cream px-3 py-2 text-[12.5px] text-neutral-700 focus:border-salvaje-deep focus:outline-none"
              />
            </Field>

            <Field label="Cuerpo del email">
              {/* Botón ✦ IA arriba a la derecha del editor */}
              <div className="mb-1 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => setAiOpen((o) => !o)}
                  className="flex items-center gap-1 rounded-md bg-salvaje-deep px-2.5 py-1 text-[11px] font-bold text-cream hover:bg-salvaje-mid"
                >
                  ✦ IA
                </button>
              </div>
              <RichTextEditor
                value={body}
                onChange={setBody}
                placeholder="Hola {{nombre_lead}}, …"
              />
            </Field>

            {/* AI panel */}
            {aiOpen && (
              <div className="mt-3 rounded-[12px] border border-salvaje-pale bg-salvaje-faint p-3">
                <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.1em] text-salvaje-mid">
                  Generar con IA
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <AiBtn busy={aiBusy === 'body'} onClick={aiGenerateBody}>
                    Generar email completo
                  </AiBtn>
                  <AiBtn busy={aiBusy === 'subject'} onClick={aiVariantsSubject}>
                    3 variantes de asunto
                  </AiBtn>
                  <AiBtn busy={aiBusy === 'improve'} onClick={aiImproveSelection}>
                    Mejorar selección
                  </AiBtn>
                </div>
                {aiVariants && (
                  <div className="mt-3 space-y-1.5">
                    {aiVariants.map((v, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          setSubject(v.subject)
                          setPreview(v.preview)
                          setAiVariants(null)
                        }}
                        className="block w-full rounded-md border border-neutral-200 bg-cream px-3 py-2 text-left text-[12px] hover:border-salvaje-deep"
                      >
                        <span className="font-bold text-neutral-900">{v.subject}</span>
                        <span className="ml-2 text-[10px] uppercase tracking-[0.06em] text-salvaje-mid">
                          {v.pattern}
                        </span>
                        <p className="mt-0.5 text-[11px] text-neutral-500">{v.preview}</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Derecha — paneles colapsables */}
          <section className="w-[300px] flex-shrink-0 overflow-y-auto border-l border-neutral-200 bg-off-white">
            <Accordion title="Configuración del correo" defaultOpen>
              <Field label="Nombre del remitente">
                <input
                  type="text"
                  value={fromName}
                  onChange={(e) => setFromName(e.target.value)}
                  placeholder="Tu nombre"
                  className={inputCls}
                />
              </Field>
              <Field label="Dirección de envío">
                <input
                  type="email"
                  value={fromEmail}
                  onChange={(e) => setFromEmail(e.target.value)}
                  placeholder="hola@tudominio.com"
                  className={inputCls}
                />
              </Field>
              <p className="text-[10.5px] text-neutral-400">
                Si dejas vacío se usa la dirección global de la cuenta.
              </p>
            </Accordion>

            <Accordion title="Adjuntos">
              <div className="rounded-md border-2 border-dashed border-neutral-200 bg-cream py-6 text-center text-[11px] text-neutral-400">
                Arrastra un archivo aquí
                <br />
                <span className="text-[10px]">(disponible próximamente)</span>
              </div>
            </Accordion>

            <Accordion title="Variables de personalización" defaultOpen>
              <div className="space-y-1">
                {EMAIL_VARIABLES.map((v) => (
                  <div
                    key={v.key}
                    className="flex items-center justify-between gap-2 rounded-md border border-neutral-200 bg-cream px-2.5 py-1.5"
                  >
                    <div className="min-w-0 flex-1">
                      <code className="text-[11px] font-bold text-salvaje-deep">
                        {`{{${v.key}}}`}
                      </code>
                      <p className="truncate text-[10px] text-neutral-500">{v.label}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => insertVariable(v.key)}
                      className="rounded-md border border-neutral-200 bg-cream px-2 py-0.5 text-[10px] font-bold text-neutral-700 hover:border-salvaje-deep hover:text-salvaje-deep"
                    >
                      + Insertar
                    </button>
                  </div>
                ))}
              </div>
            </Accordion>
          </section>
        </div>
      </aside>
    </>
  )
}

// ─── helpers UI ─────────────────────────────────────────────────────────────

const inputCls =
  'w-full rounded-[10px] border border-neutral-200 bg-cream px-2.5 py-1.5 text-[12.5px] focus:border-salvaje-deep focus:outline-none'

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="mb-3 block">
      <span className="mb-1 block text-[10px] font-bold uppercase tracking-[0.1em] text-neutral-400">
        {label}
      </span>
      {children}
    </label>
  )
}

function AiBtn({
  children,
  onClick,
  busy,
}: {
  children: React.ReactNode
  onClick: () => void
  busy: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className="rounded-md border border-salvaje-pale bg-cream px-3 py-1.5 text-[11px] font-bold text-salvaje-deep hover:bg-salvaje-faint disabled:opacity-50"
    >
      {busy ? 'Generando…' : children}
    </button>
  )
}

function Accordion({
  title,
  children,
  defaultOpen = false,
}: {
  title: string
  children: React.ReactNode
  defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="border-b border-neutral-200 last:border-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left"
      >
        <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-salvaje-mid">
          {title}
        </span>
        <span className="text-[10px] text-neutral-400">{open ? '▾' : '▸'}</span>
      </button>
      {open && <div className="space-y-2 px-4 pb-4">{children}</div>}
    </div>
  )
}

function phaseLabel(p: EmailPhase): string {
  return {
    pre_event: 'Calentamiento',
    event: 'Días del evento',
    cart_open: 'Carrito abierto',
    close: 'Cierre',
  }[p]
}

function stripHtml(html: string): string {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/g, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
