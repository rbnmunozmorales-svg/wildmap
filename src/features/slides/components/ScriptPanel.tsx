'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { updateSlide, removeSlideImage } from '../services/deckCRUD'
import { refinarGuionSlide } from '../services/generateDeck'
import { regenerateSlideImage } from '../services/generateImage'
import { regenerateSlideCreatorImage } from '../services/regenerateCreatorImage'
import { RichTextEditor } from '@/features/email/components/RichTextEditor'
import type { Slide } from '../types'
import { PHASE_BADGE, PHASE_LABELS } from '../types'

interface Props {
  slide: Slide | null
  onClose: () => void
}

/**
 * Panel lateral derecho (~380px) con el guión del slide seleccionado.
 * Layout en secciones:
 *   · Header: nº + función + badge de fase
 *   · "Lo que ve la audiencia" (audience_text editable inline)
 *   · "Guión del presentador" (script_text editable)
 *   · "Duración estimada"
 *   · "Indicaciones de dirección" (texto granate, editable)
 *   · "✦ Refinar con IA"
 */
export function ScriptPanel({ slide, onClose }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [audienceText, setAudienceText] = useState('')
  const [scriptText, setScriptText] = useState('')
  const [duration, setDuration] = useState('')
  const [direction, setDirection] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [savedAt, setSavedAt] = useState(0)
  const [refining, setRefining] = useState(false)
  const [refineDirective, setRefineDirective] = useState('')
  const [showRefine, setShowRefine] = useState(false)
  const [imageBusy, setImageBusy] = useState<null | 'regen' | 'upload' | 'remove'>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  /**
   * Edición de campos rich-text. Por defecto se muestran como preview
   * formateado (lo que verá la audiencia / lo que dice el presentador).
   * Click en "Editar" abre el editor TipTap.
   */
  const [editingAudience, setEditingAudience] = useState(false)
  const [editingScript, setEditingScript] = useState(false)

  useEffect(() => {
    if (!slide) return
    setAudienceText(slide.audience_text ?? '')
    setScriptText(slide.script_text ?? '')
    setDuration(slide.duration_estimate ?? '~2 min')
    setDirection(slide.direction_notes ?? '')
    setError(null)
  }, [slide])

  if (!slide) return null

  const phaseBadge = PHASE_BADGE[slide.phase]

  function persist(patch: Parameters<typeof updateSlide>[0]) {
    setError(null)
    startTransition(async () => {
      const res = await updateSlide(patch)
      if (res.success) {
        setSavedAt(Date.now())
        router.refresh()
      } else {
        setError(res.error ?? 'Error al guardar')
      }
    })
  }

  async function handleRefine() {
    if (!slide) return
    setRefining(true)
    setError(null)
    const res = await refinarGuionSlide(slide.id, refineDirective.trim() || undefined)
    setRefining(false)
    if (res.success) {
      setShowRefine(false)
      setRefineDirective('')
      router.refresh()
    } else {
      setError(res.error ?? 'Error al refinar')
    }
  }

  async function handleRegenerateImage() {
    if (!slide) return
    setImageBusy('regen')
    setError(null)
    // Smart router: image-to-image del creador (con forceRegen) si aplica;
    // si no, IA genérica. Comparte criterio con SlideFullscreen.
    const creatorRes = await regenerateSlideCreatorImage(slide.id)
    if (creatorRes.success) {
      setImageBusy(null)
      router.refresh()
      return
    }
    if (
      creatorRes.error &&
      /no usa imagen-a-imagen|No aplicable/i.test(creatorRes.error)
    ) {
      const res = await regenerateSlideImage(slide.id)
      setImageBusy(null)
      if (res.success) router.refresh()
      else setError(res.error ?? 'No se pudo regenerar la imagen')
      return
    }
    setImageBusy(null)
    if (creatorRes.silent) {
      console.warn('[ScriptPanel] silent regen failure:', creatorRes.error)
      setError(
        `Sin créditos para generar imagen. ${creatorRes.error ?? ''} Recarga créditos en OpenRouter / fal.ai e intenta de nuevo.`
      )
      return
    }
    setError(creatorRes.error ?? 'No se pudo regenerar la imagen')
  }

  async function handleRemoveImage() {
    if (!slide) return
    if (!confirm('¿Quitar la imagen de este slide?')) return
    setImageBusy('remove')
    setError(null)
    const res = await removeSlideImage(slide.id)
    setImageBusy(null)
    if (res.success) router.refresh()
    else setError(res.error ?? 'No se pudo quitar la imagen')
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (!slide) return
    const file = e.target.files?.[0]
    if (!file) return
    setImageBusy('upload')
    setError(null)
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('slideId', slide.id)
      const resp = await fetch('/api/slides/image-upload', { method: 'POST', body: fd })
      const json = (await resp.json().catch(() => ({}))) as { ok?: boolean; error?: string }
      if (!resp.ok || !json.ok) {
        setError(json.error ?? `Error HTTP ${resp.status}`)
      } else {
        router.refresh()
      }
    } finally {
      setImageBusy(null)
      // reset input para permitir re-subir el mismo file
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const showSaved = Date.now() - savedAt < 2000

  return (
    <aside className="sticky top-0 flex h-screen w-[380px] flex-shrink-0 flex-col overflow-hidden border-l border-neutral-200 bg-cream">
      {/* Header */}
      <header className="border-b border-neutral-200 bg-cream px-5 py-3">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] font-bold text-neutral-400">
            {String(slide.position).padStart(2, '0')}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-md text-[14px] text-neutral-500 hover:bg-sand"
            title="Cerrar"
          >
            ✕
          </button>
        </div>
        <h3 className="mt-1 text-[16px] font-black text-salvaje-deep">
          {slide.function_label}
        </h3>
        <div className="mt-2 flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.06em] ${phaseBadge.pill}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${phaseBadge.bar}`} />
            {PHASE_LABELS[slide.phase]}
          </span>
          {showSaved && (
            <span className="text-[10px] font-bold text-status-green">✓ Guardado</span>
          )}
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-5">
        {error && (
          <div className="mb-3 rounded-[10px] border border-status-red/30 bg-status-red-bg px-3 py-2 text-[12px] text-status-red">
            {error}
          </div>
        )}

        <Section label="Imagen del slide">
          <div className="overflow-hidden rounded-[10px] border border-neutral-200 bg-cream">
            {slide.image_url ? (
              <div className="relative aspect-[16/9] bg-black">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={slide.image_url}
                  alt="Imagen del slide"
                  className="absolute inset-0 h-full w-full object-cover"
                />
              </div>
            ) : (
              <div className="flex aspect-[16/9] items-center justify-center bg-sand text-[11px] text-neutral-400">
                Sin imagen
              </div>
            )}
            <div className="flex flex-wrap gap-1 p-2">
              <button
                type="button"
                onClick={handleRegenerateImage}
                disabled={imageBusy !== null}
                className="rounded-md border border-neutral-200 bg-cream px-2.5 py-1 text-[11px] font-bold text-neutral-700 hover:border-salvaje-deep hover:text-salvaje-deep disabled:opacity-50"
                title="Regenerar imagen con IA"
              >
                {imageBusy === 'regen' ? 'Regenerando…' : '↻ Regenerar imagen'}
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={imageBusy !== null}
                className="rounded-md border border-neutral-200 bg-cream px-2.5 py-1 text-[11px] font-bold text-neutral-700 hover:border-salvaje-deep hover:text-salvaje-deep disabled:opacity-50"
              >
                {imageBusy === 'upload' ? 'Subiendo…' : '↑ Subir mi imagen'}
              </button>
              {slide.image_url && (
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  disabled={imageBusy !== null}
                  className="ml-auto rounded-md border border-neutral-200 bg-cream px-2.5 py-1 text-[11px] font-bold text-status-red hover:bg-status-red-bg disabled:opacity-50"
                  title="Quitar imagen"
                >
                  {imageBusy === 'remove' ? 'Quitando…' : '🗑 Quitar'}
                </button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                hidden
                onChange={handleFileChange}
              />
            </div>
          </div>
        </Section>

        <Section
          label="Lo que ve la audiencia"
          action={
            !editingAudience && (
              <button
                type="button"
                onClick={() => setEditingAudience(true)}
                className="text-[10px] font-bold uppercase tracking-[0.06em] text-salvaje-deep hover:text-salvaje-mid"
              >
                ✎ Editar
              </button>
            )
          }
        >
          {editingAudience ? (
            <>
              <RichTextEditor
                value={audienceText}
                onChange={setAudienceText}
                placeholder="Texto del slide…"
              />
              <div className="mt-2 flex justify-end gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setAudienceText(slide.audience_text ?? '')
                    setEditingAudience(false)
                  }}
                  className="rounded-md border border-neutral-200 bg-cream px-3 py-1 text-[11px] font-bold text-neutral-700 hover:border-salvaje-deep"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (audienceText !== slide.audience_text) {
                      persist({ id: slide.id, audience_text: audienceText })
                    }
                    setEditingAudience(false)
                  }}
                  className="rounded-md bg-salvaje-deep px-3 py-1 text-[11px] font-bold text-cream hover:bg-salvaje-mid"
                >
                  Guardar
                </button>
              </div>
            </>
          ) : audienceText.trim() ? (
            <div
              className="rt-editor rounded-[10px] border border-neutral-200 bg-cream px-3 py-2.5"
              // dangerouslySetInnerHTML está acotado a HTML que produce nuestra
              // propia IA o que ya pasó por TipTap (sanitizado al editar).
              dangerouslySetInnerHTML={{ __html: audienceText }}
            />
          ) : (
            <p className="rounded-[10px] border border-dashed border-neutral-200 bg-cream px-3 py-4 text-center text-[11.5px] text-neutral-400">
              Sin contenido. Pulsa <strong>✎ Editar</strong> para añadir texto.
            </p>
          )}
        </Section>

        <Section
          label="Guión del presentador"
          action={
            !editingScript && (
              <button
                type="button"
                onClick={() => setEditingScript(true)}
                className="text-[10px] font-bold uppercase tracking-[0.06em] text-salvaje-deep hover:text-salvaje-mid"
              >
                ✎ Editar
              </button>
            )
          }
        >
          {editingScript ? (
            <>
              <RichTextEditor
                value={scriptText}
                onChange={setScriptText}
                placeholder="Lo que dice el presentador en directo…"
              />
              <div className="mt-2 flex justify-end gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setScriptText(slide.script_text ?? '')
                    setEditingScript(false)
                  }}
                  className="rounded-md border border-neutral-200 bg-cream px-3 py-1 text-[11px] font-bold text-neutral-700 hover:border-salvaje-deep"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (scriptText !== slide.script_text) {
                      persist({ id: slide.id, script_text: scriptText })
                    }
                    setEditingScript(false)
                  }}
                  className="rounded-md bg-salvaje-deep px-3 py-1 text-[11px] font-bold text-cream hover:bg-salvaje-mid"
                >
                  Guardar
                </button>
              </div>
            </>
          ) : scriptText.trim() ? (
            <div
              className="rt-editor rounded-[10px] border border-neutral-200 bg-cream px-3 py-2.5 text-[12.5px]"
              dangerouslySetInnerHTML={{ __html: htmlOrPlain(scriptText) }}
            />
          ) : (
            <p className="rounded-[10px] border border-dashed border-neutral-200 bg-cream px-3 py-4 text-center text-[11.5px] text-neutral-400">
              Sin guión. Pulsa <strong>✎ Editar</strong> o <strong>✦ Refinar con IA</strong>.
            </p>
          )}
        </Section>

        <Section label="Duración estimada">
          <input
            type="text"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            onBlur={() => duration !== (slide.duration_estimate ?? '') && persist({ id: slide.id, duration_estimate: duration })}
            placeholder="~2 min"
            className="w-full rounded-full border border-neutral-200 bg-cream px-3 py-1 text-[11.5px] font-mono text-neutral-700 focus:border-salvaje-deep focus:outline-none"
          />
        </Section>

        <Section label="Indicaciones de dirección">
          <textarea
            value={direction}
            onChange={(e) => setDirection(e.target.value)}
            onBlur={() => direction !== (slide.direction_notes ?? '') && persist({ id: slide.id, direction_notes: direction })}
            rows={3}
            placeholder="[Pausa dramática] [Mirar a cámara] …"
            className="w-full rounded-[10px] border border-salvaje-pale/60 bg-salvaje-faint px-2.5 py-2 text-[12px] font-bold leading-[1.5] text-salvaje-deep focus:border-salvaje-deep focus:outline-none"
          />
        </Section>

        <button
          type="button"
          onClick={() => setShowRefine((s) => !s)}
          disabled={isPending || refining}
          className="mt-2 w-full rounded-[10px] bg-salvaje-deep px-3 py-2 text-[12px] font-bold text-cream hover:bg-salvaje-mid disabled:opacity-50"
        >
          {refining ? 'Refinando…' : '✦ Refinar con IA'}
        </button>

        {showRefine && (
          <div className="mt-2 rounded-[10px] border border-salvaje-pale bg-salvaje-faint p-3">
            <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-salvaje-mid">
              Directiva opcional
            </p>
            <input
              type="text"
              value={refineDirective}
              onChange={(e) => setRefineDirective(e.target.value)}
              placeholder="Más urgencia · más cercano · más corto…"
              className="w-full rounded-md border border-neutral-200 bg-cream px-2.5 py-1.5 text-[12px] focus:border-salvaje-deep focus:outline-none"
            />
            <button
              type="button"
              onClick={handleRefine}
              disabled={refining}
              className="mt-2 w-full rounded-md bg-salvaje-deep px-3 py-1.5 text-[11px] font-bold text-cream hover:bg-salvaje-mid disabled:opacity-50"
            >
              {refining ? 'Refinando…' : 'Aplicar'}
            </button>
          </div>
        )}
      </div>
    </aside>
  )
}

function Section({
  label,
  children,
  action,
}: {
  label: string
  children: React.ReactNode
  action?: React.ReactNode
}) {
  return (
    <div className="mb-4">
      <div className="mb-1 flex items-center justify-between gap-2">
        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-salvaje-mid">
          {label}
        </p>
        {action}
      </div>
      {children}
    </div>
  )
}

/**
 * El script_text generado por la IA puede venir como texto plano (sin
 * etiquetas) en cuyo caso lo envolvemos en <p> para que se vea con espacio
 * entre párrafos cuando se renderiza con .rt-editor.
 */
function htmlOrPlain(s: string): string {
  if (/<\w+/.test(s)) return s // ya tiene etiquetas
  return s
    .split(/\n{2,}/)
    .map((p) => `<p>${p.replace(/\n/g, '<br/>')}</p>`)
    .join('\n')
}
