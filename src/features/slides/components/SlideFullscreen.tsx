'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { SlideCanvas } from './SlideCanvas'
import { updateSlide, removeSlideImage } from '../services/deckCRUD'
import { refinarGuionSlide } from '../services/generateDeck'
import { regenerateSlideImage } from '../services/generateImage'
import { regenerateSlideCreatorImage } from '../services/regenerateCreatorImage'
import { RichTextEditor } from '@/features/email/components/RichTextEditor'
import type { Slide, SlideTemplate } from '../types'
import { PHASE_BADGE, PHASE_LABELS } from '../types'

interface Props {
  open: boolean
  slides: Slide[]
  initialSlideId: string | null
  template: SlideTemplate
  brandAccent: string
  onClose: () => void
}

/**
 * Vista de edición a pantalla completa (estilo Canva / Gamma).
 *  · Backdrop oscuro semitransparente
 *  · Slide en grande centrado 16:9
 *  · Flechas izq/dcha para navegar
 *  · Header con número + función + fase
 *  · Panel lateral derecho con campos editables
 *  · Tira de miniaturas abajo para saltar
 *  · Atajos: Esc cerrar · ← / → navegar
 */
export function SlideFullscreen({
  open,
  slides,
  initialSlideId,
  template,
  brandAccent,
  onClose,
}: Props) {
  const router = useRouter()
  const [, startTransition] = useTransition()
  const [currentId, setCurrentId] = useState<string | null>(initialSlideId)

  // Re-sincronizar cuando se abre con otro slide
  useEffect(() => {
    if (open) setCurrentId(initialSlideId)
  }, [open, initialSlideId])

  const idx = slides.findIndex((s) => s.id === currentId)
  const current = idx >= 0 ? slides[idx] : null

  function go(delta: number) {
    if (slides.length === 0) return
    const next = (idx + delta + slides.length) % slides.length
    setCurrentId(slides[next].id)
  }

  // Atajos de teclado
  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      // Si el foco está en un input/textarea/contenteditable, no navegar
      const target = e.target as HTMLElement | null
      const isEditing =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable
      if (e.key === 'Escape') {
        onClose()
        return
      }
      if (isEditing) return
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        go(-1)
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        go(1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, idx, slides.length])

  if (!open || !current) return null

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/85 backdrop-blur-sm">
      {/* Header */}
      <Header slide={current} idx={idx} total={slides.length} onClose={onClose} />

      {/* Body: flecha + canvas + flecha + panel */}
      <div className="flex flex-1 items-stretch overflow-hidden">
        {/* Flecha izquierda */}
        <NavArrow dir="left" onClick={() => go(-1)} />

        {/* Canvas central — imagen editable estilo Canva en modo fullscreen */}
        <div className="flex flex-1 items-center justify-center overflow-hidden p-6">
          <div className="w-full max-w-[1280px] overflow-hidden rounded-[14px] shadow-[0_24px_64px_rgba(0,0,0,0.5)]">
            <SlideCanvas
              slide={current}
              template={template}
              brandAccent={brandAccent}
              scale="full"
              editableImage
              onImageTransformChange={(t) => {
                startTransition(async () => {
                  await updateSlide({
                    id: current.id,
                    image_scale: t.scale,
                    image_position_x: t.positionX,
                    image_position_y: t.positionY,
                  })
                  router.refresh()
                })
              }}
            />
          </div>
        </div>

        {/* Flecha derecha */}
        <NavArrow dir="right" onClick={() => go(1)} />

        {/* Panel lateral derecho */}
        <SidePanel
          key={current.id} /* reset estados al cambiar slide */
          slide={current}
          onRefresh={() => router.refresh()}
          startTransition={startTransition}
        />
      </div>

      {/* Tira de miniaturas inferior (estilo Canva) */}
      <Thumbnails
        slides={slides}
        template={template}
        brandAccent={brandAccent}
        currentId={currentId}
        onPick={setCurrentId}
      />
    </div>
  )
}

// ─── Header ────────────────────────────────────────────────────────────────

function Header({
  slide,
  idx,
  total,
  onClose,
}: {
  slide: Slide
  idx: number
  total: number
  onClose: () => void
}) {
  const badge = PHASE_BADGE[slide.phase]
  return (
    <header className="flex items-center justify-between border-b border-white/10 px-5 py-3">
      <div className="flex items-center gap-3">
        <span className="font-mono text-[12px] font-bold text-white/70">
          {String(slide.position).padStart(2, '0')}
          <span className="mx-1 text-white/40">/</span>
          <span className="text-white/40">{String(total).padStart(2, '0')}</span>
        </span>
        <span className="text-white/40">·</span>
        <h2 className="text-[16px] font-black text-white">
          {slide.function_label}
        </h2>
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] ${badge.pill}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${badge.bar}`} />
          {PHASE_LABELS[slide.phase]}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <span className="hidden text-[10px] text-white/40 md:inline">
          ← → navegar · Esc cerrar
        </span>
        <button
          type="button"
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-[14px] text-white hover:bg-white/20"
          title="Cerrar (Esc)"
        >
          ✕
        </button>
      </div>
    </header>
  )
}

// ─── Flechas de navegación ─────────────────────────────────────────────────

function NavArrow({ dir, onClick }: { dir: 'left' | 'right'; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={dir === 'left' ? 'Slide anterior (←)' : 'Slide siguiente (→)'}
      className="flex w-12 flex-shrink-0 items-center justify-center text-white/60 hover:text-white"
    >
      <span className="text-[28px] font-black">{dir === 'left' ? '‹' : '›'}</span>
    </button>
  )
}

// ─── Panel lateral derecho ─────────────────────────────────────────────────

function SidePanel({
  slide,
  onRefresh,
  startTransition,
}: {
  slide: Slide
  onRefresh: () => void
  startTransition: (cb: () => void) => void
}) {
  const [audience, setAudience] = useState(slide.audience_text ?? '')
  const [script, setScript] = useState(slide.script_text ?? '')
  const [direction, setDirection] = useState(slide.direction_notes ?? '')
  const [editingAudience, setEditingAudience] = useState(false)
  const [editingScript, setEditingScript] = useState(false)
  const [refining, setRefining] = useState(false)
  const [imageBusy, setImageBusy] = useState<null | 'regen' | 'remove' | 'upload'>(null)
  const [error, setError] = useState<string | null>(null)
  const [savedAt, setSavedAt] = useState(0)
  const [refineDirective, setRefineDirective] = useState('')
  const [showRefine, setShowRefine] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  function persist(patch: Parameters<typeof updateSlide>[0]) {
    setError(null)
    startTransition(async () => {
      const res = await updateSlide(patch)
      if (res.success) {
        setSavedAt(Date.now())
        onRefresh()
      } else {
        setError(res.error ?? 'Error al guardar')
      }
    })
  }

  async function handleRefine() {
    setRefining(true)
    setError(null)
    const res = await refinarGuionSlide(slide.id, refineDirective.trim() || undefined)
    setRefining(false)
    if (res.success) {
      setShowRefine(false)
      setRefineDirective('')
      onRefresh()
    } else {
      setError(res.error ?? 'Error al refinar')
    }
  }

  async function handleRegenerateImage() {
    setImageBusy('regen')
    setError(null)
    // Estrategia smart:
    //   1. Probar primero la generación image-to-image del creador
    //      (forceRegen → ignora caché de Storage). Esto se aplica a
    //      slides de historia personal, claves "Historia" y cierre de
    //      poder cuando el usuario subió fotos.
    //   2. Si el slide no es elegible (testimonios, slides informativos)
    //      caemos a la generación genérica de IA (Gemini).
    const creatorRes = await regenerateSlideCreatorImage(slide.id)
    if (creatorRes.success) {
      setImageBusy(null)
      onRefresh()
      return
    }
    // Fallback a IA genérica para slides no elegibles
    if (
      creatorRes.error &&
      /no usa imagen-a-imagen|No aplicable/i.test(creatorRes.error)
    ) {
      const res = await regenerateSlideImage(slide.id)
      setImageBusy(null)
      if (res.success) onRefresh()
      else setError(res.error ?? 'No se pudo regenerar la imagen')
      return
    }
    setImageBusy(null)
    // Si todo falló incluso con fallback a OpenRouter, mostramos el error.
    // Antes silenciábamos los errores de créditos/auth (`silent: true`) pero
    // eso dejaba el botón sin ninguna respuesta — el usuario no entendía
    // si había pulsado bien o si la app estaba rota. Ahora SIEMPRE
    // mostramos algo: error completo o, si silent, mensaje específico de
    // "sin créditos" para que el admin sepa qué hacer.
    if (creatorRes.silent) {
      console.warn('[SlideFullscreen] silent regen failure:', creatorRes.error)
      setError(
        `Sin créditos para generar imagen. ${creatorRes.error ?? ''} Recarga créditos en OpenRouter / fal.ai e intenta de nuevo.`
      )
      return
    }
    setError(creatorRes.error ?? 'No se pudo regenerar la imagen')
  }

  async function handleRemoveImage() {
    if (!confirm('¿Quitar la imagen de este slide?')) return
    setImageBusy('remove')
    const res = await removeSlideImage(slide.id)
    setImageBusy(null)
    if (res.success) onRefresh()
    else setError(res.error ?? 'No se pudo quitar')
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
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
      if (!resp.ok || !json.ok) setError(json.error ?? `HTTP ${resp.status}`)
      else onRefresh()
    } finally {
      setImageBusy(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const showSaved = Date.now() - savedAt < 2000
  const layoutNeedsImage =
    slide.layout === 'hero_image_side' ||
    slide.layout === 'image_full_overlay' ||
    slide.layout === 'image_inline'

  return (
    <aside className="flex w-[400px] flex-shrink-0 flex-col border-l border-white/10 bg-cream">
      <div className="flex-1 overflow-y-auto p-4">
        {error && (
          <div className="mb-3 rounded-[10px] border border-status-red/30 bg-status-red-bg px-3 py-2 text-[12px] text-status-red">
            {error}
          </div>
        )}

        <Field
          label="Lo que ve la audiencia"
          action={
            !editingAudience ? (
              <Btn small onClick={() => setEditingAudience(true)}>
                ✎ Editar
              </Btn>
            ) : null
          }
        >
          {editingAudience ? (
            <>
              <RichTextEditor value={audience} onChange={setAudience} />
              <Row>
                <Btn ghost onClick={() => { setAudience(slide.audience_text ?? ''); setEditingAudience(false) }}>
                  Cancelar
                </Btn>
                <Btn primary onClick={() => { if (audience !== slide.audience_text) persist({ id: slide.id, audience_text: audience }); setEditingAudience(false) }}>
                  Guardar
                </Btn>
              </Row>
            </>
          ) : audience.trim() ? (
            <div
              className="rt-editor rounded-[10px] border border-neutral-200 bg-white px-3 py-2.5"
              dangerouslySetInnerHTML={{ __html: audience }}
            />
          ) : (
            <Empty>Sin contenido. ✎ Editar para añadir.</Empty>
          )}
        </Field>

        <Field
          label="Guión del presentador"
          action={
            !editingScript ? (
              <Btn small onClick={() => setEditingScript(true)}>
                ✎ Editar
              </Btn>
            ) : null
          }
        >
          {editingScript ? (
            <>
              <RichTextEditor value={script} onChange={setScript} />
              <Row>
                <Btn ghost onClick={() => { setScript(slide.script_text ?? ''); setEditingScript(false) }}>
                  Cancelar
                </Btn>
                <Btn primary onClick={() => { if (script !== slide.script_text) persist({ id: slide.id, script_text: script }); setEditingScript(false) }}>
                  Guardar
                </Btn>
              </Row>
            </>
          ) : script.trim() ? (
            <div
              className="rt-editor rounded-[10px] border border-neutral-200 bg-white px-3 py-2.5"
              dangerouslySetInnerHTML={{ __html: htmlOrPlain(script) }}
            />
          ) : (
            <Empty>Sin guión. ✎ Editar o ✦ Refinar con IA.</Empty>
          )}
        </Field>

        <Field label="Indicaciones de dirección">
          <textarea
            value={direction}
            onChange={(e) => setDirection(e.target.value)}
            onBlur={() =>
              direction !== (slide.direction_notes ?? '') &&
              persist({ id: slide.id, direction_notes: direction })
            }
            rows={3}
            placeholder="[Pausa dramática] [Mirar a cámara]…"
            className="w-full rounded-[10px] border border-garnet-pale/60 bg-garnet-faint px-2.5 py-2 text-[12px] font-bold leading-[1.5] text-garnet-deep focus:border-garnet-deep focus:outline-none"
          />
        </Field>

        <Btn
          full
          primary
          disabled={refining}
          onClick={() => setShowRefine((s) => !s)}
        >
          {refining ? 'Refinando…' : '✦ Refinar con IA'}
        </Btn>
        {showRefine && (
          <div className="mt-2 rounded-[10px] border border-garnet-pale bg-garnet-faint p-2.5">
            <input
              type="text"
              value={refineDirective}
              onChange={(e) => setRefineDirective(e.target.value)}
              placeholder="Más urgencia · más cercano · más corto…"
              className="w-full rounded-md border border-neutral-200 bg-white px-2.5 py-1.5 text-[12px] focus:border-garnet-deep focus:outline-none"
            />
            <Btn full primary disabled={refining} onClick={handleRefine} className="mt-2">
              {refining ? 'Refinando…' : 'Aplicar'}
            </Btn>
          </div>
        )}

        {layoutNeedsImage && (
          <Field label="Imagen del slide" className="mt-4">
            {slide.image_url ? (
              <div className="overflow-hidden rounded-[10px] border border-neutral-200 bg-black">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={slide.image_url}
                  alt=""
                  className="block aspect-[16/9] w-full object-cover"
                />
              </div>
            ) : (
              <div className="flex aspect-[16/9] items-center justify-center rounded-[10px] border border-dashed border-neutral-200 bg-white text-[11px] text-neutral-400">
                Sin imagen
              </div>
            )}
            <Row>
              <Btn small onClick={handleRegenerateImage} disabled={imageBusy !== null}>
                {imageBusy === 'regen' ? 'Regenerando…' : '↻ Regenerar imagen'}
              </Btn>
              <Btn small onClick={() => fileInputRef.current?.click()} disabled={imageBusy !== null}>
                {imageBusy === 'upload' ? 'Subiendo…' : '↑ Subir mi imagen'}
              </Btn>
              {slide.image_url && (
                <Btn
                  small
                  onClick={handleRemoveImage}
                  disabled={imageBusy !== null}
                  danger
                >
                  {imageBusy === 'remove' ? 'Quitando…' : '🗑'}
                </Btn>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                hidden
                onChange={handleFileUpload}
              />
            </Row>
          </Field>
        )}

        {showSaved && (
          <p className="mt-3 text-center text-[11px] font-bold text-status-green">
            ✓ Guardado
          </p>
        )}
      </div>
    </aside>
  )
}

// ─── Tira de miniaturas inferior ────────────────────────────────────────────

function Thumbnails({
  slides,
  template,
  brandAccent,
  currentId,
  onPick,
}: {
  slides: Slide[]
  template: SlideTemplate
  brandAccent: string
  currentId: string | null
  onPick: (id: string) => void
}) {
  // Barra del carrusel: fondo MUY sutil (white/5) en lugar de black/40,
  // así las miniaturas cream/blancas no se ven oscurecidas por contraste.
  // Las miniaturas inactivas se dim con `brightness-90 saturate-75` en
  // lugar de opacity-50 — la opacidad mezclaba el contenido con el fondo
  // oscuro y producía un tinte negro falso. El filter mantiene el blanco
  // como blanco, solo lo apaga ligeramente para diferenciar de la activa.
  return (
    <div className="border-t border-white/10 bg-white/5">
      <div className="flex gap-2 overflow-x-auto px-4 py-3">
        {slides.map((s) => {
          const active = s.id === currentId
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => onPick(s.id)}
              className={`group flex-shrink-0 transition-all ${
                active
                  ? 'ring-2 ring-garnet-light shadow-md scale-[1.02] rounded'
                  : 'rounded brightness-90 saturate-75 hover:brightness-100 hover:saturate-100'
              }`}
              style={{ width: 120 }}
              title={`${s.position}. ${s.function_label}`}
            >
              {/* Wrapper 16:9. Background blanco EXPLÍCITO: cualquier
                  área transparente o gap que el SlideCanvas no cubra
                  se ve como blanco — nunca como el negro de la barra
                  del fullscreen detrás. Así una slide cream se ve cream,
                  una blanca se ve blanca, y nunca aparece tinte negro.
                  Borde sutil para separar visualmente del fondo. */}
              <div
                style={{
                  position: 'relative',
                  paddingBottom: '56.25%',
                  overflow: 'hidden',
                  borderRadius: 4,
                  background: '#FFFFFF',
                  border: '1px solid rgba(255,255,255,0.15)',
                }}
              >
                <div style={{ position: 'absolute', inset: 0 }}>
                  <SlideCanvas
                    slide={s}
                    template={template}
                    brandAccent={brandAccent}
                    scale="mini"
                  />
                </div>
                <span className="absolute left-1 top-1 z-10 rounded bg-black/50 px-1 py-0.5 font-mono text-[8.5px] font-black text-white/90">
                  {String(s.position).padStart(2, '0')}
                </span>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ─── UI primitives ──────────────────────────────────────────────────────────

function Field({
  label,
  children,
  action,
  className = '',
}: {
  label: string
  children: React.ReactNode
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div className={`mb-3 ${className}`}>
      <div className="mb-1 flex items-center justify-between gap-2">
        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-garnet-mid">
          {label}
        </p>
        {action}
      </div>
      {children}
    </div>
  )
}

function Btn({
  children,
  onClick,
  small,
  primary,
  ghost,
  full,
  danger,
  disabled,
  className = '',
}: {
  children: React.ReactNode
  onClick?: () => void
  small?: boolean
  primary?: boolean
  ghost?: boolean
  full?: boolean
  danger?: boolean
  disabled?: boolean
  className?: string
}) {
  const base =
    'rounded-md text-[11px] font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
  const size = small ? 'px-2.5 py-1' : 'px-3 py-2'
  const tone = danger
    ? 'border border-neutral-200 bg-cream text-status-red hover:bg-status-red-bg'
    : primary
      ? 'bg-garnet-deep text-cream hover:bg-garnet-mid'
      : ghost
        ? 'border border-neutral-200 bg-cream text-neutral-700 hover:border-garnet-deep'
        : 'border border-neutral-200 bg-cream text-neutral-700 hover:border-garnet-deep hover:text-garnet-deep'
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`${base} ${size} ${tone} ${full ? 'w-full' : ''} ${className}`}
    >
      {children}
    </button>
  )
}

function Row({ children }: { children: React.ReactNode }) {
  return <div className="mt-2 flex flex-wrap items-center gap-1">{children}</div>
}

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-[10px] border border-dashed border-neutral-200 bg-white px-3 py-4 text-center text-[11.5px] text-neutral-400">
      {children}
    </p>
  )
}

function htmlOrPlain(s: string): string {
  if (/<\w+/.test(s)) return s
  return s
    .split(/\n{2,}/)
    .map((p) => `<p>${p.replace(/\n/g, '<br/>')}</p>`)
    .join('\n')
}
