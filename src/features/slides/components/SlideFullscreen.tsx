'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { SlideCanvas } from './SlideCanvas'
import { SlideEditorCanvas, type CanvasApi } from './editor/SlideEditorCanvas'
import { EditorToolbar } from './editor/EditorToolbar'
import { NotesModal } from './editor/NotesModal'
import { EditorSidebar, type SidebarPanelId } from './editor/EditorSidebar'
import { EditorSidePanel } from './editor/EditorSidePanel'
import type { Slide, SlideTemplate } from '../types'
import { PHASE_BADGE, PHASE_LABELS } from '../types'

interface Props {
  open: boolean
  slides: Slide[]
  initialSlideId: string | null
  template: SlideTemplate
  brandAccent: string
  brandFont?: string
  onClose: () => void
}

/**
 * Editor estilo Canva — V3 (2026-04-29).
 *  · Toolbar fija horizontal arriba del canvas (no flotante).
 *  · ContentEditable con estilos parciales por selección.
 *  · "+" añade texto / imagen como elementos extras.
 *  · Botón "Fondo" en esquina con solid / gradient / image upload.
 *  · Icono micrófono → modal con guión + dirección.
 *  · Carrusel inferior de miniaturas intacto.
 */
export function SlideFullscreen({
  open,
  slides,
  initialSlideId,
  template,
  brandAccent,
  brandFont,
  onClose,
}: Props) {
  const router = useRouter()
  const [currentId, setCurrentId] = useState<string | null>(initialSlideId)
  const [notesOpen, setNotesOpen] = useState(false)
  const [api, setApi] = useState<CanvasApi | null>(null)
  const [sidebarPanel, setSidebarPanel] = useState<SidebarPanelId | null>(null)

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

  // Atajos: ←/→ navegan, Esc cierra, ⌘D duplica
  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null
      const isEditing =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable
      if (e.key === 'Escape') {
        if (notesOpen) {
          setNotesOpen(false)
          return
        }
        if (!isEditing) onClose()
        return
      }
      if (isEditing) return
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault()
        api?.duplicate()
        return
      }
      if (e.key === 'Backspace' || e.key === 'Delete') {
        if (api?.canDelete) {
          e.preventDefault()
          api.remove()
        }
        return
      }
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
  }, [open, idx, slides.length, notesOpen, api])

  if (!open || !current) return null

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/85 backdrop-blur-sm">
      {/* Header */}
      <Header
        slide={current}
        idx={idx}
        total={slides.length}
        onClose={onClose}
        onNotes={() => setNotesOpen(true)}
      />

      {/* Toolbar fija arriba del canvas — fondo blanco propio, ocupa el
          ancho completo (no contenida en max-w-[1280px]) para que el
          look sea de barra de aplicación, no de elemento centrado. */}
      <EditorToolbar
        style={api?.toolbarStyle ?? {}}
        selectedKind={api?.selectedKind ?? null}
        onStyle={(patch) => api?.applyStyle(patch)}
        actions={{
          onDuplicate: () => api?.duplicate(),
          onDelete: () => api?.remove(),
          onBringFront: () => api?.bringFront(),
          onSendBack: () => api?.sendBack(),
          canDelete: api?.canDelete ?? false,
        }}
        imageControls={
          api && api.selectedKind === 'image'
            ? {
                opacity: api.selectedOpacity,
                onOpacityChange: (n) => api.setSelectedOpacity(n),
                onReplace: () => api.replaceSelectedImage(),
              }
            : undefined
        }
      />

      {/* Body: sidebar 72px + panel 240px (condicional) + flecha + canvas + flecha */}
      <div className="flex flex-1 items-stretch overflow-hidden">
        <EditorSidebar active={sidebarPanel} onSelect={setSidebarPanel} />
        <EditorSidePanel
          active={sidebarPanel}
          api={api}
          slideId={current.id}
          onClose={() => setSidebarPanel(null)}
        />

        <NavArrow dir="left" onClick={() => go(-1)} />

        <div
          className="flex flex-1 items-center justify-center overflow-hidden p-6"
          // Click en el espacio vacío alrededor del canvas cierra el panel
          // lateral (UX Canva — click fuera del panel/canvas lo oculta).
          onMouseDown={() => {
            if (sidebarPanel) setSidebarPanel(null)
          }}
        >
          <div className="w-full max-w-[1280px]">
            <SlideEditorCanvas
              key={current.id}
              slide={current}
              template={template}
              brandAccent={brandAccent}
              brandFont={brandFont}
              onChange={() => router.refresh()}
              expose={setApi}
            />
          </div>
        </div>

        <NavArrow dir="right" onClick={() => go(1)} />
      </div>

      {/* Tira de miniaturas inferior */}
      <Thumbnails
        slides={slides}
        template={template}
        brandAccent={brandAccent}
        currentId={currentId}
        onPick={setCurrentId}
      />

      {/* Modal de notas */}
      {notesOpen && (
        <NotesModal
          slide={current}
          onClose={() => setNotesOpen(false)}
          onRefresh={() => router.refresh()}
        />
      )}
    </div>
  )
}

// ─── Header ────────────────────────────────────────────────────────────────

function Header({
  slide,
  idx,
  total,
  onClose,
  onNotes,
}: {
  slide: Slide
  idx: number
  total: number
  onClose: () => void
  onNotes: () => void
}) {
  const badge = PHASE_BADGE[slide.phase]
  const hasNotes =
    Boolean((slide.script_text ?? '').trim()) ||
    Boolean((slide.direction_notes ?? '').trim())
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
          ← → navegar · doble click = editar · ⌘D duplica · supr borra · Esc
        </span>
        <button
          type="button"
          onClick={onNotes}
          title="Guión y dirección"
          className={`relative flex h-8 w-8 items-center justify-center rounded-full transition ${
            hasNotes
              ? 'bg-garnet text-white hover:bg-garnet-mid'
              : 'bg-white/10 text-white hover:bg-white/20'
          }`}
        >
          <span aria-hidden className="text-[14px]">🎙</span>
          {hasNotes && (
            <span className="absolute right-0.5 top-0.5 h-1.5 w-1.5 rounded-full bg-status-green" />
          )}
        </button>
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
