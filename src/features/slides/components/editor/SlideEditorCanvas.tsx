'use client'

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { TEMPLATES, imageTransformStyle } from '../../types'
import type {
  ElementOverride,
  ImageOverride,
  Slide,
  SlideEditorOverrides,
  SlideTemplate,
} from '../../types'
import { updateSlideEditor } from '../../services/deckCRUD'
import { FloatingToolbar } from './FloatingToolbar'

/**
 * Editor de slide in-place estilo Canva.
 *
 * Stage interno fijo a 1280×720, escalado al contenedor real con
 * `transform: scale(calc(100cqw / 1280px))` (mismo truco que SlideCanvas).
 * Esto hace que las posiciones absolutas de los elementos sean estables
 * sin importar el tamaño de la ventana.
 *
 * Tres elementos editables:
 *   1. background  — color de fondo (botón en esquina inferior derecha)
 *   2. title       — texto + estilo + posición (drag)
 *   3. body        — texto + estilo + posición (drag)
 *   4. image       — posición/tamaño (drag) — solo si hay image_url
 *
 * Persistencia: cualquier cambio dispara `updateSlideEditor` con un patch
 * parcial. El server hace deep-merge sobre el JSON existente.
 */

const CANVAS_W = 1280
const CANVAS_H = 720

interface ElementPos {
  x: number
  y: number
  w: number
  h: number
}

type ElementKey = 'title' | 'body' | 'image'

interface Props {
  slide: Slide
  template: SlideTemplate
  brandAccent: string
  brandFont?: string
  /** Llamado tras cualquier cambio persistido — el parent suele hacer router.refresh(). */
  onChange?: () => void
}

export function SlideEditorCanvas({
  slide,
  template,
  brandAccent,
  brandFont,
  onChange,
}: Props) {
  const [editor, setEditor] = useState<SlideEditorOverrides>(
    slide.editor ?? {}
  )
  const [selected, setSelected] = useState<ElementKey | null>(null)
  const [editingText, setEditingText] = useState<ElementKey | null>(null)
  const [draftText, setDraftText] = useState<string>('')
  const [bgPanelOpen, setBgPanelOpen] = useState(false)

  // Anchor de la toolbar — recalculado tras el render del elemento
  const [toolbarAnchor, setToolbarAnchor] = useState<{
    top: number
    left: number
  } | null>(null)

  const stageRef = useRef<HTMLDivElement>(null)
  const elementRefs = useRef<Record<ElementKey, HTMLDivElement | null>>({
    title: null,
    body: null,
    image: null,
  })

  // Re-sincronizar editor cuando cambia el slide (navegación con flechas)
  useEffect(() => {
    setEditor(slide.editor ?? {})
    setSelected(null)
    setEditingText(null)
  }, [slide.id, slide.editor])

  const tplMeta = TEMPLATES.find((t) => t.key === template) ?? TEMPLATES[0]
  const theme = tplMeta.theme
  const accent = brandAccent || theme.accent
  const layout = slide.layout ?? 'text_only'

  const { titleText, bodyText } = useMemo(() => {
    return extractTitleAndBody(slide.audience_text)
  }, [slide.audience_text])

  // Posiciones DEFAULT por layout (se usan cuando no hay override de
  // posición). Tomado del cálculo aproximado de cada layout en
  // SlideCanvas — no son píxel-perfect pero están "en su sitio" cuando
  // el usuario empieza a arrastrar y refinar.
  const defaults = useMemo(
    () => layoutDefaults(layout),
    [layout]
  )

  const titlePos: ElementPos = mergePos(defaults.title, editor.title)
  const bodyPos: ElementPos = mergePos(defaults.body, editor.body)
  const imagePos: ElementPos = mergePos(defaults.image, editor.image)

  const bgColor =
    editor.bg?.color ??
    (layout === 'image_full_overlay' && slide.image_url ? '#000000' : theme.background)

  const titleColor =
    layout === 'image_full_overlay' && slide.image_url
      ? '#FFFFFF'
      : theme.title
  const bodyColor =
    layout === 'image_full_overlay' && slide.image_url
      ? 'rgba(255,255,255,0.85)'
      : theme.body

  // ─── Persistencia con debounce ─────────────────────────────────────────
  const pendingPatch = useRef<SlideEditorOverrides>({})
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const flushPatch = useCallback(async () => {
    const patch = pendingPatch.current
    pendingPatch.current = {}
    if (Object.keys(patch).length === 0) return
    const res = await updateSlideEditor(slide.id, patch)
    if (res.success) onChange?.()
  }, [slide.id, onChange])

  const queuePatch = useCallback(
    (patch: SlideEditorOverrides, immediate = false) => {
      // Aplicación local optimista — UI no espera al server
      setEditor((prev) => mergeShallow(prev, patch))
      pendingPatch.current = mergeShallow(pendingPatch.current, patch)
      if (debounceTimer.current) clearTimeout(debounceTimer.current)
      if (immediate) {
        flushPatch()
      } else {
        debounceTimer.current = setTimeout(flushPatch, 350)
      }
    },
    [flushPatch]
  )

  // Flush pendiente al desmontar / cambiar de slide
  useEffect(() => {
    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current)
        flushPatch()
      }
    }
  }, [slide.id, flushPatch])

  // ─── Posicionar la floating toolbar ────────────────────────────────────
  useEffect(() => {
    if (!selected || editingText === selected) {
      setToolbarAnchor(null)
      return
    }
    const el = elementRefs.current[selected]
    const stage = stageRef.current
    if (!el || !stage) return
    // Coordenadas relativas al stage (que el editor canvas usa para posicionar
    // la toolbar). El stage ya está en su CSS box, así que basta con
    // getBoundingClientRect respecto al stage.
    const elRect = el.getBoundingClientRect()
    const stageRect = stage.getBoundingClientRect()
    setToolbarAnchor({
      top: elRect.top - stageRect.top,
      left: elRect.left - stageRect.left,
    })
  }, [selected, editingText, editor, layout, slide.id])

  // ─── Drag handler común para title/body/image ──────────────────────────
  function startDrag(
    e: React.PointerEvent<HTMLDivElement>,
    key: ElementKey,
    currentPos: ElementPos
  ) {
    if (editingText === key) return // no arrastrar en modo edición
    e.preventDefault()
    e.stopPropagation()
    setSelected(key)
    const stage = stageRef.current
    if (!stage) return

    // Factor de escala stage→pantalla — leído en tiempo real porque el
    // contenedor puede haber cambiado de tamaño desde el último render.
    const stageRect = stage.getBoundingClientRect()
    const scale = stageRect.width / CANVAS_W
    const startScreenX = e.clientX
    const startScreenY = e.clientY
    const startCanvasX = currentPos.x
    const startCanvasY = currentPos.y

    const elRef = elementRefs.current[key]
    if (elRef) {
      try {
        elRef.setPointerCapture(e.pointerId)
      } catch {}
    }

    function onMove(ev: PointerEvent) {
      const dxCanvas = (ev.clientX - startScreenX) / scale
      const dyCanvas = (ev.clientY - startScreenY) / scale
      const nextX = clamp(startCanvasX + dxCanvas, 0, CANVAS_W - 40)
      const nextY = clamp(startCanvasY + dyCanvas, 0, CANVAS_H - 40)
      // Aplicación local sin commit a BD durante el drag (solo al soltar)
      setEditor((prev) => {
        const subkey = key === 'image' ? 'image' : key
        const sub = (prev[subkey] ?? {}) as ElementOverride | ImageOverride
        return { ...prev, [subkey]: { ...sub, x: nextX, y: nextY } }
      })
    }

    function onUp(ev: PointerEvent) {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      const dxCanvas = (ev.clientX - startScreenX) / scale
      const dyCanvas = (ev.clientY - startScreenY) / scale
      const nextX = clamp(startCanvasX + dxCanvas, 0, CANVAS_W - 40)
      const nextY = clamp(startCanvasY + dyCanvas, 0, CANVAS_H - 40)
      // Si apenas se movió, considerar el evento como "click" → permitir
      // edición de texto al doble click manejado aparte.
      if (Math.abs(dxCanvas) < 2 && Math.abs(dyCanvas) < 2) return
      // Guardar posición final (immediate, no debounce — el usuario soltó)
      queuePatch({ [key]: { x: nextX, y: nextY } } as SlideEditorOverrides, true)
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
  }

  // ─── Edición in-place de texto ──────────────────────────────────────────
  function beginEditText(key: 'title' | 'body') {
    setSelected(key)
    setEditingText(key)
    setDraftText(
      (editor[key]?.text as string | undefined) ??
        (key === 'title' ? titleText : bodyText)
    )
  }

  function commitText(key: 'title' | 'body') {
    const original = key === 'title' ? titleText : bodyText
    const wasOverridden = editor[key]?.text !== undefined
    if (draftText.trim() === original.trim() && !wasOverridden) {
      // Nada cambió y no había override → nada que persistir
      setEditingText(null)
      return
    }
    queuePatch({ [key]: { text: draftText } } as SlideEditorOverrides, true)
    setEditingText(null)
  }

  function cancelEditText() {
    setEditingText(null)
  }

  // ─── Handlers para la FloatingToolbar ──────────────────────────────────
  function handleStylePatch(key: 'title' | 'body', patch: Partial<ElementOverride>) {
    queuePatch({ [key]: patch } as SlideEditorOverrides)
  }

  // ─── Render ────────────────────────────────────────────────────────────
  return (
    <div className="relative h-full w-full">
      <div
        ref={stageRef}
        className="relative w-full overflow-hidden rounded-[14px] shadow-[0_24px_64px_rgba(0,0,0,0.5)]"
        style={{
          paddingBottom: '56.25%',
          containerType: 'inline-size',
          background: bgColor,
        }}
        onMouseDown={() => {
          // Click en el fondo del stage = deseleccionar
          if (editingText === null) setSelected(null)
        }}
      >
        <div className="absolute inset-0">
          {/* Inner canvas a tamaño fijo escalado por CSS al ancho del stage */}
          <div
            className="relative"
            style={{
              width: CANVAS_W,
              height: CANVAS_H,
              transformOrigin: 'top left',
              transform: `scale(calc(100cqw / ${CANVAS_W}px))`,
            }}
          >
            {/* Imagen (si la slide la tiene) */}
            {slide.image_url && (
              <ImageElement
                slide={slide}
                pos={imagePos}
                selected={selected === 'image'}
                onSelect={() => setSelected('image')}
                onDragStart={(e) => startDrag(e, 'image', imagePos)}
                refSetter={(el) => {
                  elementRefs.current.image = el
                }}
              />
            )}

            {/* Overlay oscuro para image_full_overlay */}
            {layout === 'image_full_overlay' && slide.image_url && (
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(0,0,0,0.30) 0%, rgba(0,0,0,0.65) 100%)',
                }}
              />
            )}

            {/* Title */}
            <TextElement
              elementKey="title"
              pos={titlePos}
              override={editor.title}
              defaultColor={titleColor}
              defaultFont={brandFont ?? 'Inter'}
              defaultFontSize={defaults.title.fontSize}
              defaultBold
              text={
                editor.title?.text ??
                (titleText || slide.function_label)
              }
              isSelected={selected === 'title'}
              isEditing={editingText === 'title'}
              draftText={draftText}
              onSelect={() => setSelected('title')}
              onBeginEdit={() => beginEditText('title')}
              onDraftChange={setDraftText}
              onCommit={() => commitText('title')}
              onCancel={cancelEditText}
              onDragStart={(e) => startDrag(e, 'title', titlePos)}
              refSetter={(el) => {
                elementRefs.current.title = el
              }}
              accent={accent}
            />

            {/* Body */}
            {(editor.body?.text !== undefined ||
              bodyText ||
              editor.body?.x !== undefined) && (
              <TextElement
                elementKey="body"
                pos={bodyPos}
                override={editor.body}
                defaultColor={bodyColor}
                defaultFont={brandFont ?? 'Inter'}
                defaultFontSize={defaults.body.fontSize}
                text={editor.body?.text ?? bodyText}
                isSelected={selected === 'body'}
                isEditing={editingText === 'body'}
                draftText={draftText}
                onSelect={() => setSelected('body')}
                onBeginEdit={() => beginEditText('body')}
                onDraftChange={setDraftText}
                onCommit={() => commitText('body')}
                onCancel={cancelEditText}
                onDragStart={(e) => startDrag(e, 'body', bodyPos)}
                refSetter={(el) => {
                  elementRefs.current.body = el
                }}
                accent={accent}
              />
            )}

            {/* Barra accent */}
            <div
              className="pointer-events-none absolute bottom-0 left-0 right-0"
              style={{ height: 6, background: accent, zIndex: 5 }}
            />
          </div>
        </div>

        {/* Floating toolbar (overlay sobre el stage, fuera del scaler) */}
        {selected !== null &&
          selected !== 'image' &&
          editingText !== selected &&
          toolbarAnchor && (
            <FloatingToolbar
              value={(editor[selected] as ElementOverride) ?? {}}
              defaultColor={selected === 'title' ? titleColor : bodyColor}
              defaultFontFamily={brandFont ?? 'Inter'}
              anchorTop={toolbarAnchor.top}
              anchorLeft={toolbarAnchor.left}
              onChange={(patch) => handleStylePatch(selected, patch)}
              onClose={() => setSelected(null)}
            />
          )}

        {/* Botón color de fondo de slide (esquina inferior derecha) */}
        <BgColorButton
          value={editor.bg?.color ?? theme.background}
          onChange={(color) => queuePatch({ bg: { color } })}
          onClear={() => queuePatch({ bg: undefined as unknown as { color: string } })}
          open={bgPanelOpen}
          onToggle={() => setBgPanelOpen((s) => !s)}
        />
      </div>
    </div>
  )
}

// ─── Sub-componentes ────────────────────────────────────────────────────────

function TextElement({
  elementKey,
  pos,
  override,
  defaultColor,
  defaultFont,
  defaultFontSize,
  defaultBold,
  text,
  isSelected,
  isEditing,
  draftText,
  onSelect,
  onBeginEdit,
  onDraftChange,
  onCommit,
  onCancel,
  onDragStart,
  refSetter,
  accent,
}: {
  elementKey: 'title' | 'body'
  pos: ElementPos
  override: ElementOverride | undefined
  defaultColor: string
  defaultFont: string
  defaultFontSize: number
  defaultBold?: boolean
  text: string
  isSelected: boolean
  isEditing: boolean
  draftText: string
  onSelect: () => void
  onBeginEdit: () => void
  onDraftChange: (s: string) => void
  onCommit: () => void
  onCancel: () => void
  onDragStart: (e: React.PointerEvent<HTMLDivElement>) => void
  refSetter: (el: HTMLDivElement | null) => void
  accent: string
}) {
  const ov = override ?? {}
  const color = ov.color ?? defaultColor
  const bg = ov.bg
  const fontFamily = ov.fontFamily ?? defaultFont
  const fontSize = ov.fontSize ?? defaultFontSize
  const bold = ov.bold ?? defaultBold ?? false
  const italic = ov.italic ?? false
  const underline = ov.underline ?? false
  const align = ov.align ?? 'left'
  const tx = ov.case ?? 'none'

  const textTransform: React.CSSProperties['textTransform'] =
    tx === 'upper'
      ? 'uppercase'
      : tx === 'lower'
        ? 'lowercase'
        : tx === 'capitalize'
          ? 'capitalize'
          : 'none'

  const baseStyle: React.CSSProperties = {
    position: 'absolute',
    left: pos.x,
    top: pos.y,
    width: pos.w,
    minHeight: pos.h,
    color,
    background: bg ?? 'transparent',
    fontFamily: `'${fontFamily}', sans-serif`,
    fontSize,
    fontWeight: bold ? 900 : elementKey === 'title' ? 700 : 400,
    fontStyle: italic ? 'italic' : 'normal',
    textDecoration: underline ? 'underline' : 'none',
    textAlign: align,
    textTransform,
    lineHeight: elementKey === 'title' ? 1.1 : 1.5,
    padding: bg ? '8px 14px' : '0',
    borderRadius: bg ? 6 : 0,
    cursor: isEditing ? 'text' : 'move',
    userSelect: isEditing ? 'text' : 'none',
    outline: isSelected
      ? `2px solid ${accent}`
      : '2px solid transparent',
    outlineOffset: 4,
    transition: 'outline-color 0.15s ease',
  }

  return (
    <div
      ref={refSetter}
      style={baseStyle}
      onPointerDown={(e) => {
        if (isEditing) return
        onSelect()
        onDragStart(e)
      }}
      onDoubleClick={(e) => {
        e.stopPropagation()
        onBeginEdit()
      }}
    >
      {isEditing ? (
        <textarea
          autoFocus
          value={draftText}
          onChange={(e) => onDraftChange(e.target.value)}
          onBlur={onCommit}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault()
              onCancel()
            }
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
              e.preventDefault()
              onCommit()
            }
          }}
          onPointerDown={(e) => e.stopPropagation()}
          style={{
            display: 'block',
            width: '100%',
            background: 'transparent',
            border: 'none',
            outline: 'none',
            resize: 'none',
            color: 'inherit',
            font: 'inherit',
            fontWeight: 'inherit',
            fontStyle: 'inherit',
            textDecoration: 'inherit',
            textAlign: 'inherit',
            textTransform: 'inherit',
            lineHeight: 'inherit',
            minHeight: pos.h,
          }}
        />
      ) : (
        <div style={{ whiteSpace: 'pre-wrap' }}>{text}</div>
      )}
    </div>
  )
}

function ImageElement({
  slide,
  pos,
  selected,
  onSelect,
  onDragStart,
  refSetter,
}: {
  slide: Slide
  pos: ElementPos
  selected: boolean
  onSelect: () => void
  onDragStart: (e: React.PointerEvent<HTMLDivElement>) => void
  refSetter: (el: HTMLDivElement | null) => void
}) {
  if (!slide.image_url) return null
  return (
    <div
      ref={refSetter}
      style={{
        position: 'absolute',
        left: pos.x,
        top: pos.y,
        width: pos.w,
        height: pos.h,
        cursor: 'move',
        outline: selected ? '2px solid #FFFFFF' : '2px solid transparent',
        outlineOffset: 2,
        overflow: 'hidden',
      }}
      onPointerDown={(e) => {
        onSelect()
        onDragStart(e)
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={slide.image_url}
        alt=""
        draggable={false}
        className="block h-full w-full object-cover"
        style={{ ...imageTransformStyle(slide), pointerEvents: 'none' }}
      />
    </div>
  )
}

function BgColorButton({
  value,
  onChange,
  onClear,
  open,
  onToggle,
}: {
  value: string
  onChange: (c: string) => void
  onClear: () => void
  open: boolean
  onToggle: () => void
}) {
  const presets = [
    '#FFFFFF', '#FAFAFA', '#F4EFE6', '#F1E8DC', '#FDFAF7',
    '#0E0608', '#1F1F1F', '#0F172A', '#1E293B',
    '#7A1F2B', '#A82035', '#DC2626', '#EA580C', '#F59E0B',
    '#16A34A', '#0891B2', '#2563EB', '#7C3AED', '#DB2777',
  ]
  return (
    <div className="absolute bottom-3 right-3 z-30">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          onToggle()
        }}
        className="flex items-center gap-2 rounded-full border border-white/40 bg-black/60 px-3 py-1.5 text-[11px] font-bold text-white shadow-lg backdrop-blur hover:bg-black/80"
        title="Color de fondo de la slide"
      >
        <span
          className="h-3 w-3 rounded-full border border-white/40"
          style={{ background: value }}
        />
        Fondo
      </button>
      {open && (
        <div
          className="absolute bottom-full right-0 mb-2 w-56 rounded-md border border-neutral-200 bg-white p-2 shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="grid grid-cols-7 gap-1">
            <button
              type="button"
              onClick={onClear}
              title="Reset al color del template"
              className="flex h-6 w-6 items-center justify-center rounded border border-neutral-300 text-[12px] text-neutral-400 hover:border-garnet"
            >
              ⊘
            </button>
            {presets.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => onChange(c)}
                title={c}
                className={`h-6 w-6 rounded border-2 ${
                  value.toLowerCase() === c.toLowerCase()
                    ? 'border-garnet shadow-sm'
                    : 'border-neutral-200 hover:border-garnet/40'
                }`}
                style={{ background: c }}
              />
            ))}
          </div>
          <div className="mt-2 flex items-center gap-2">
            <input
              type="color"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              className="h-7 w-7 cursor-pointer rounded border border-neutral-200"
            />
            <input
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              className="flex-1 rounded border border-neutral-200 px-2 py-1 text-[12px] font-mono"
            />
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Helpers ────────────────────────────────────────────────────────────────

interface DefaultLayout {
  title: ElementPos & { fontSize: number }
  body: ElementPos & { fontSize: number }
  image: ElementPos
}

function layoutDefaults(layout: Slide['layout']): DefaultLayout {
  // Posiciones aproximadas en sistema 1280×720, alineadas con cómo
  // SlideCanvas renderiza cada layout. El usuario puede moverlas
  // libremente con drag — esto solo es el "starting point".
  switch (layout) {
    case 'image_full_overlay':
      return {
        title: { x: 80, y: 280, w: 1120, h: 100, fontSize: 56 },
        body: { x: 160, y: 400, w: 960, h: 80, fontSize: 22 },
        image: { x: 0, y: 0, w: CANVAS_W, h: CANVAS_H },
      }
    case 'hero_image_side':
      return {
        title: { x: 60, y: 200, w: 520, h: 200, fontSize: 48 },
        body: { x: 60, y: 420, w: 520, h: 120, fontSize: 20 },
        image: { x: 580, y: 0, w: 700, h: CANVAS_H },
      }
    case 'image_inline':
      return {
        title: { x: 80, y: 60, w: 1120, h: 100, fontSize: 44 },
        body: { x: 80, y: 180, w: 1120, h: 80, fontSize: 20 },
        image: { x: 80, y: 280, w: 1120, h: 380 },
      }
    case 'data_metrics':
      return {
        title: { x: 80, y: 60, w: 1120, h: 100, fontSize: 40 },
        body: { x: 80, y: 180, w: 1120, h: 480, fontSize: 18 },
        image: { x: 0, y: 0, w: 0, h: 0 },
      }
    case 'text_only':
    default:
      return {
        title: { x: 80, y: 220, w: 1120, h: 200, fontSize: 56 },
        body: { x: 160, y: 440, w: 960, h: 100, fontSize: 22 },
        image: { x: 0, y: 0, w: 0, h: 0 },
      }
  }
}

function mergePos(
  defaultPos: ElementPos & { fontSize?: number },
  override: ElementOverride | ImageOverride | undefined
): ElementPos {
  const ov = override ?? {}
  return {
    x: ov.x ?? defaultPos.x,
    y: ov.y ?? defaultPos.y,
    w: ov.w ?? defaultPos.w,
    h: ov.h ?? defaultPos.h,
  }
}

function mergeShallow<T extends Record<string, unknown>>(
  a: T,
  b: Partial<T>
): T {
  const out = { ...a } as Record<string, unknown>
  for (const k of Object.keys(b)) {
    const av = (a as Record<string, unknown>)[k]
    const bv = (b as Record<string, unknown>)[k]
    if (
      bv !== null &&
      typeof bv === 'object' &&
      !Array.isArray(bv) &&
      typeof av === 'object' &&
      av !== null &&
      !Array.isArray(av)
    ) {
      out[k] = { ...(av as Record<string, unknown>), ...(bv as Record<string, unknown>) }
    } else {
      out[k] = bv
    }
  }
  return out as T
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v))
}

function extractTitleAndBody(html: string): { titleText: string; bodyText: string } {
  if (!html) return { titleText: '', bodyText: '' }
  const m = html.match(/<(h1|h2|h3)[^>]*>([\s\S]*?)<\/\1>/i)
  let title = ''
  let bodyHtml = html
  if (m) {
    title = stripTags(m[2])
    bodyHtml = html.replace(m[0], '')
  } else {
    const plain = stripTags(html).trim()
    const idx = plain.indexOf('\n')
    if (idx > 0) {
      return {
        titleText: plain.slice(0, idx),
        bodyText: plain.slice(idx + 1).trim(),
      }
    }
    return { titleText: plain.split('. ')[0] ?? plain, bodyText: '' }
  }
  return { titleText: title, bodyText: stripTags(bodyHtml).trim() }
}

function stripTags(s: string): string {
  return s
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
}
