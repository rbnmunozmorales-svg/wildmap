'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { SlideCanvas } from './SlideCanvas'
import { SlideEditorCanvas, type CanvasApi } from './editor/SlideEditorCanvas'
import { EditorToolbar } from './editor/EditorToolbar'
import { NotesModal } from './editor/NotesModal'
import { EditorSidebar, type SidebarPanelId } from './editor/EditorSidebar'
import { EditorSidePanel } from './editor/EditorSidePanel'
import { ThumbnailContextMenu } from './editor/ThumbnailContextMenu'
import type { Slide, SlideTemplate } from '../types'
import { PHASE_BADGE, PHASE_LABELS } from '../types'

interface Props {
  open: boolean
  slides: Slide[]
  initialSlideId: string | null
  template: SlideTemplate
  brandAccent: string
  brandFont?: string
  /** V6 — color secundario y tema visual (opcionales, fallback legacy). */
  brandSecondary?: string
  themeId?: import('../themes').ThemeId | null
  logoUrl?: string | null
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
  brandSecondary,
  themeId,
  logoUrl,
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
                isCropMode: api.isCropMode,
                onToggleCrop: () => api.toggleCropMode(),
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
              brandSecondary={brandSecondary}
              themeId={themeId}
              logoUrl={logoUrl}
              slideTotal={slides.length}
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
        brandSecondary={brandSecondary}
        themeId={themeId}
        logoUrl={logoUrl}
        currentId={currentId}
        onPick={setCurrentId}
        onAfterMutation={(navTo) => {
          if (navTo) setCurrentId(navTo)
          router.refresh()
        }}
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
              ? 'bg-salvaje text-white hover:bg-salvaje-mid'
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
  brandSecondary,
  themeId,
  logoUrl,
  currentId,
  onPick,
  onAfterMutation,
}: {
  slides: Slide[]
  template: SlideTemplate
  brandAccent: string
  brandSecondary?: string
  themeId?: import('../themes').ThemeId | null
  logoUrl?: string | null
  currentId: string | null
  onPick: (id: string) => void
  /** Llamado tras duplicate / addAfter / delete / move. Si pasa un id,
   *  el caller debería navegar a ese slide. */
  onAfterMutation: (navTo: string | null) => void
}) {
  // Menú contextual abierto: id de la slide y posición ancla en pantalla
  const [menu, setMenu] = useState<{
    slideId: string
    isFirst: boolean
    isLast: boolean
    x: number
    y: number
  } | null>(null)

  function openMenuFromButton(
    s: Slide,
    idx: number,
    btn: HTMLButtonElement
  ) {
    const r = btn.getBoundingClientRect()
    setMenu({
      slideId: s.id,
      isFirst: idx === 0,
      isLast: idx === slides.length - 1,
      x: r.right - 8,  // ancla a la derecha del botón ···
      y: r.bottom + 4,
    })
  }

  function openMenuFromContext(
    s: Slide,
    idx: number,
    e: React.MouseEvent
  ) {
    e.preventDefault()
    setMenu({
      slideId: s.id,
      isFirst: idx === 0,
      isLast: idx === slides.length - 1,
      x: e.clientX,
      y: e.clientY,
    })
  }

  return (
    <>
      <div className="border-t border-white/10 bg-white/5">
        <div className="flex gap-2 overflow-x-auto px-4 py-3">
          {slides.map((s, idx) => {
            const active = s.id === currentId
            return (
              <ThumbnailItem
                key={s.id}
                slide={s}
                idx={idx}
                active={active}
                template={template}
                brandAccent={brandAccent}
                brandSecondary={brandSecondary}
                themeId={themeId}
                logoUrl={logoUrl}
                slideTotal={slides.length}
                onPick={() => onPick(s.id)}
                onContextMenu={(e) => openMenuFromContext(s, idx, e)}
                onOpenMenu={(btn) => openMenuFromButton(s, idx, btn)}
              />
            )
          })}
        </div>
      </div>

      {menu && (
        <ThumbnailContextMenu
          slideId={menu.slideId}
          isFirst={menu.isFirst}
          isLast={menu.isLast}
          anchorX={menu.x}
          anchorY={menu.y}
          onClose={() => setMenu(null)}
          onAction={(action) => {
            if (action.type === 'duplicate') onAfterMutation(action.newSlideId)
            else if (action.type === 'addAfter') onAfterMutation(action.newSlideId)
            else if (action.type === 'delete') onAfterMutation(action.neighborId)
            else onAfterMutation(null)
          }}
        />
      )}
    </>
  )
}

/**
 * Una miniatura individual del carrusel — wrapper con `position: relative`
 * que permite superponer el botón "···" en hover (group-hover:opacity-100)
 * y captura right-click para abrir el menú contextual.
 */
function ThumbnailItem({
  slide,
  idx,
  active,
  template,
  brandAccent,
  brandSecondary,
  themeId,
  logoUrl,
  slideTotal,
  onPick,
  onContextMenu,
  onOpenMenu,
}: {
  slide: Slide
  idx: number
  active: boolean
  template: SlideTemplate
  brandAccent: string
  brandSecondary?: string
  themeId?: import('../themes').ThemeId | null
  logoUrl?: string | null
  slideTotal?: number
  onPick: () => void
  onContextMenu: (e: React.MouseEvent) => void
  onOpenMenu: (btn: HTMLButtonElement) => void
}) {
  void idx
  return (
    <div
      className="group relative flex-shrink-0"
      style={{ width: 120 }}
      onContextMenu={onContextMenu}
    >
      <button
        type="button"
        onClick={onPick}
        className={`block w-full transition-all ${
          active
            ? 'ring-2 ring-salvaje-light shadow-md scale-[1.02] rounded'
            : 'rounded brightness-90 saturate-75 hover:brightness-100 hover:saturate-100'
        }`}
        title={`${slide.position}. ${slide.function_label}`}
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
              slide={slide}
              template={template}
              brandAccent={brandAccent}
              brandSecondary={brandSecondary}
              themeId={themeId}
              slideTotal={slideTotal}
              logoUrl={logoUrl}
            />
          </div>
          <span className="absolute left-1 top-1 z-10 rounded bg-black/50 px-1 py-0.5 font-mono text-[8.5px] font-black text-white/90">
            {String(slide.position).padStart(2, '0')}
          </span>
        </div>
      </button>

      {/* Botón "···" — solo visible en hover. preventDefault en mousedown
          para no interferir con el click del thumbnail. stopPropagation
          en click para no propagar al button del thumbnail. */}
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={(e) => {
          e.stopPropagation()
          onOpenMenu(e.currentTarget)
        }}
        title="Más opciones"
        className="absolute right-1 top-1 z-20 flex h-6 w-6 items-center justify-center rounded-full bg-white/85 text-[14px] font-bold text-neutral-700 opacity-0 backdrop-blur transition hover:bg-white group-hover:opacity-100"
        style={{ letterSpacing: 1 }}
      >
        ···
      </button>
    </div>
  )
}
