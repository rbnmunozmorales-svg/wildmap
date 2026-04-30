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
  ExtraElement,
  ImageOverride,
  Slide,
  SlideBackground,
  SlideEditorOverrides,
  SlideTemplate,
} from '../../types'
import { updateSlideEditor, uploadSlideAsset } from '../../services/deckCRUD'
import { type ToolbarStyle } from './EditorToolbar'
import { BackgroundPanel } from './BackgroundPanel'
import { ShapeRenderer } from './ShapeRenderer'
import { VideoRenderer } from './VideoRenderer'
import { ResizeHandles } from './ResizeHandles'
import { getResolvedTheme, type ResolvedTheme } from '../../themes'
import { ThemeDecorations } from '../themes/ThemeDecorations'

/**
 * Editor canvas estilo Canva — V2 (2026-04-29).
 *
 * Diferencias vs V1:
 *   · contentEditable en lugar de <textarea> → estilos parciales por
 *     selección (B/I/U/S, color, fuente, tamaño aplican a la palabra
 *     seleccionada, no al bloque entero).
 *   · Toolbar separada (EditorToolbar) — fija arriba, no flotante.
 *   · Soporte para elementos `extras` (text/image añadidos por el +).
 *   · Background con solid / gradient / image.
 *   · Z-index, duplicar y eliminar a nivel elemento.
 */

const CANVAS_W = 1280
const CANVAS_H = 720

interface ElementPos {
  x: number
  y: number
  w: number
  h: number
}

type SelectedRef =
  | null
  | { kind: 'title' }
  | { kind: 'body' }
  | { kind: 'image' }
  | { kind: 'extra'; id: string }

interface Props {
  slide: Slide
  template: SlideTemplate
  brandAccent: string
  brandFont?: string
  /** V6 (paso 4) — color secundario y theme_id para temificar el stage. */
  brandSecondary?: string
  themeId?: import('../../themes').ThemeId | null
  /** Logo del usuario para decoración logoCorner del tema. */
  logoUrl?: string | null
  /** Total de slides — para footerBar/numberBadge del tema. */
  slideTotal?: number
  onChange?: () => void
  /**
   * `expose` — el canvas le da al parent acceso a los handlers de
   * toolbar (selección + acciones) para que el parent pueda renderizar
   * la toolbar fuera del canvas pero conectada al estado interno.
   */
  expose?: (api: CanvasApi) => void
}

export interface CanvasApi {
  selected: SelectedRef
  selectedKind: 'text' | 'image' | null
  toolbarStyle: ToolbarStyle
  applyStyle: (patch: ToolbarStyle) => void
  duplicate: () => void
  remove: () => void
  bringFront: () => void
  sendBack: () => void
  canDelete: boolean
  addText: () => void
  addImage: () => void
  bg: SlideBackground | undefined
  setBg: (bg: SlideBackground | undefined) => void
  // V3 — usados por la sidebar lateral en lugar del menú "+" antiguo:
  addImageFromUrl: (url: string, credit?: string) => void
  addShape: (shape: 'rect' | 'circle' | 'line' | 'arrow' | 'star') => void
  addVideoFromUrl: (url: string) => void
  addTextPreset: (preset: 'title' | 'subtitle' | 'body') => void
  changeLayout: (layout: Slide['layout']) => void
  uploadAsset: (file: File) => Promise<string | null>
  // V4 — controles específicos para imagen seleccionada:
  /** Opacidad 0-1 del extra seleccionado. */
  selectedOpacity: number
  setSelectedOpacity: (n: number) => void
  /** Reemplaza el `src` del extra imagen seleccionado por uno nuevo. */
  replaceSelectedImage: () => void
  /** True si el extra seleccionado está en modo "Recortar". */
  isCropMode: boolean
  /** Activa/desactiva el modo recortar para el extra seleccionado. */
  toggleCropMode: () => void
}

export function SlideEditorCanvas({
  slide,
  template,
  brandAccent,
  brandFont,
  brandSecondary,
  themeId,
  logoUrl,
  slideTotal,
  onChange,
  expose,
}: Props) {
  const [editor, setEditor] = useState<SlideEditorOverrides>(slide.editor ?? {})

  // V6 (paso 4): tema resuelto del editor. Solo lo usamos para el
  // BACKGROUND del stage y las decoraciones overlay — no tocamos la
  // posición/estilo de los elementos editables (que viven en
  // editor.title/body/extras y son del usuario).
  const editorResolvedTheme: ResolvedTheme | null = themeId
    ? getResolvedTheme(themeId, brandAccent, brandSecondary ?? brandAccent)
    : null
  const [selected, setSelected] = useState<SelectedRef>(null)
  const [editingTextRef, setEditingTextRef] = useState<SelectedRef>(null)
  const [bgPanelOpen, setBgPanelOpen] = useState(false)
  const [selectionStyle, setSelectionStyle] = useState<ToolbarStyle>({})
  /**
   * ID del extra que está actualmente en modo "Recortar". Solo uno a la
   * vez. El toolbar ofrece toggle vía `cropMode` flag de imageControls.
   */
  const [croppingId, setCroppingId] = useState<string | null>(null)

  const stageRef = useRef<HTMLDivElement>(null)
  const elementRefs = useRef<Record<string, HTMLDivElement | null>>({})

  /**
   * Guardamos el último Range válido dentro de un contentEditable
   * para poder restaurarlo si el focus se pierde por un instante
   * (por ejemplo, click en un input numérico de la toolbar).
   * El patrón estándar de editores rich-text.
   */
  const lastRangeRef = useRef<Range | null>(null)
  const lastEditableElRef = useRef<HTMLElement | null>(null)

  /**
   * Reset DURO del estado SOLO cuando el usuario cambia de slide
   * (slide.id distinto). NO se dispara cuando slide.editor cambia
   * — porque cada vez que el usuario aplica un estilo via toolbar,
   * el flujo es:
   *   1. execCommand muta el DOM
   *   2. queuePatch → setEditor (optimista) → re-render
   *   3. flushPatch → server → router.refresh()
   *   4. slide.editor llega ACTUALIZADO desde el server
   *   5. ↑ AQUÍ antes el useEffect se disparaba porque slide.editor
   *        estaba en deps → setSelected(null) → "selecciona un
   *        elemento" justo después de cada click en la toolbar.
   *
   * El estado local `editor` es la fuente de verdad durante edición
   * — el server confirma lo que ya teníamos optimista, no necesitamos
   * re-sincronizar.
   */
  useEffect(() => {
    setEditor(slide.editor ?? {})
    setSelected(null)
    setEditingTextRef(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slide.id])

  const tplMeta = TEMPLATES.find((t) => t.key === template) ?? TEMPLATES[0]
  const theme = tplMeta.theme
  const accent = brandAccent || theme.accent
  const layout = slide.layout ?? 'text_only'

  const { titleText, bodyText } = useMemo(
    () => extractTitleAndBody(slide.audience_text),
    [slide.audience_text]
  )

  const defaults = useMemo(() => layoutDefaults(layout), [layout])

  const titlePos = mergePos(defaults.title, editor.title)
  const bodyPos = mergePos(defaults.body, editor.body)
  const imagePos = mergePos(defaults.image, editor.image)

  const titleColor =
    layout === 'image_full_overlay' && slide.image_url ? '#FFFFFF' : theme.title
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
      setEditor((prev) => mergeOverrides(prev, patch))
      pendingPatch.current = mergeOverrides(pendingPatch.current, patch)
      if (debounceTimer.current) clearTimeout(debounceTimer.current)
      if (immediate) {
        flushPatch()
      } else {
        debounceTimer.current = setTimeout(flushPatch, 350)
      }
    },
    [flushPatch]
  )

  useEffect(() => {
    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current)
        flushPatch()
      }
    }
  }, [slide.id, flushPatch])

  // ─── Selection (texto seleccionado dentro de contentEditable) ──────────
  // Captura el estilo computado del nodo padre del caret/selection para
  // que la toolbar refleje lo que aplica AL FRAGMENTO seleccionado, no al
  // elemento entero. Si no hay selección dentro de un contentEditable,
  // cae al estilo de elemento.
  useEffect(() => {
    function onSelChange() {
      const sel = window.getSelection()
      if (!sel || sel.rangeCount === 0) return
      const range = sel.getRangeAt(0)
      const anchor = range.startContainer
      const el =
        anchor.nodeType === Node.ELEMENT_NODE
          ? (anchor as Element)
          : anchor.parentElement
      if (!el) return
      const editable = el.closest('[data-slide-editable="true"]') as HTMLElement | null
      if (!editable) return

      // Guardar el rango y el editable para poder restaurarlos si el
      // focus se pierde momentáneamente (p.ej. al teclear en el input
      // numérico de tamaño en la toolbar). Sin este save/restore, el
      // execCommand operaría sobre nada porque el navegador colapsa
      // la selección al perder focus.
      lastRangeRef.current = range.cloneRange()
      lastEditableElRef.current = editable

      const cs = window.getComputedStyle(el)
      const fw = parseInt(cs.fontWeight)
      const decor = cs.textDecorationLine || ''
      setSelectionStyle({
        color: rgbToHex(cs.color) ?? cs.color,
        fontFamily: cs.fontFamily.split(',')[0].replace(/['"]/g, '').trim(),
        fontSize: parseInt(cs.fontSize),
        bold: fw >= 600 || cs.fontWeight === 'bold',
        italic: cs.fontStyle === 'italic',
        underline: decor.includes('underline'),
        strike: decor.includes('line-through'),
      })
    }
    document.addEventListener('selectionchange', onSelChange)
    return () => document.removeEventListener('selectionchange', onSelChange)
  }, [])

  // ─── Drag handler ──────────────────────────────────────────────────────
  function startDrag(
    e: React.PointerEvent<HTMLDivElement>,
    ref: SelectedRef,
    currentPos: ElementPos
  ) {
    if (!ref) return
    if (
      editingTextRef &&
      ref.kind === editingTextRef.kind &&
      (ref.kind !== 'extra' ||
        (editingTextRef.kind === 'extra' && ref.id === editingTextRef.id))
    ) {
      return // si está editando, no arrastrar
    }
    e.preventDefault()
    e.stopPropagation()
    setSelected(ref)
    const stage = stageRef.current
    if (!stage) return

    const stageRect = stage.getBoundingClientRect()
    const scale = stageRect.width / CANVAS_W
    const startSx = e.clientX
    const startSy = e.clientY
    const startCx = currentPos.x
    const startCy = currentPos.y

    let moved = false

    function onMove(ev: PointerEvent) {
      const dx = (ev.clientX - startSx) / scale
      const dy = (ev.clientY - startSy) / scale
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) moved = true
      const nx = clamp(startCx + dx, 0, CANVAS_W - 40)
      const ny = clamp(startCy + dy, 0, CANVAS_H - 40)
      setEditor((prev) => applyPositionLocal(prev, ref, { x: nx, y: ny }))
    }

    function onUp(ev: PointerEvent) {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      if (!moved) return
      const dx = (ev.clientX - startSx) / scale
      const dy = (ev.clientY - startSy) / scale
      const nx = clamp(startCx + dx, 0, CANVAS_W - 40)
      const ny = clamp(startCy + dy, 0, CANVAS_H - 40)
      queuePatch(buildPositionPatch(ref, { x: nx, y: ny }, editor), true)
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
  }

  // ─── Toolbar API ───────────────────────────────────────────────────────
  const selectedKind: 'text' | 'image' | null = (() => {
    if (!selected) return null
    if (selected.kind === 'image') return 'image'
    if (selected.kind === 'extra') {
      const ex = (editor.extras ?? []).find((e) => e.id === selected.id)
      if (!ex) return null
      // Solo 'text' tiene controles de fuente/color/etc.
      // Image, shape y video se tratan como "no-text" para la toolbar.
      if (ex.kind === 'text') return 'text'
      return 'image'
    }
    return 'text'
  })()

  /**
   * Aplica un resize a la posición/tamaño del elemento seleccionado.
   * Validamos que sea seleccionable (extra, image, title, body) y
   * persistimos vía queuePatch immediate al soltar.
   */
  function applyResize(
    next: { x: number; y: number; w: number; h: number },
    ref: SelectedRef,
    immediate: boolean
  ) {
    if (!ref) return
    const patch: SlideEditorOverrides = {}
    if (ref.kind === 'title') patch.title = { ...next }
    else if (ref.kind === 'body') patch.body = { ...next }
    else if (ref.kind === 'image') patch.image = { ...next }
    else if (ref.kind === 'extra') {
      const updated = (editor.extras ?? []).map((e) =>
        e.id === ref.id ? { ...e, ...next } : e
      )
      patch.extras = updated
    }
    queuePatch(patch, immediate)
  }

  function getOverrideForSelected(): ElementOverride | undefined {
    if (!selected) return undefined
    if (selected.kind === 'title') return editor.title
    if (selected.kind === 'body') return editor.body
    if (selected.kind === 'extra') {
      const ex = (editor.extras ?? []).find((e) => e.id === selected.id)
      return ex
    }
    return undefined
  }

  /** Estilo "computado" que recibe la toolbar — mezcla element-level
   *  override con el estilo del fragmento seleccionado (si lo hay). */
  const toolbarStyle: ToolbarStyle = useMemo(() => {
    const ov = getOverrideForSelected() ?? {}
    const defaultColor =
      selected?.kind === 'title'
        ? titleColor
        : selected?.kind === 'body'
          ? bodyColor
          : '#1F2937'
    const defaultSize =
      selected?.kind === 'title'
        ? defaults.title.fontSize
        : selected?.kind === 'body'
          ? defaults.body.fontSize
          : (ov as ExtraElement).fontSize ?? 24
    const base: ToolbarStyle = {
      fontFamily: ov.fontFamily ?? brandFont ?? 'Inter',
      fontSize: ov.fontSize ?? defaultSize,
      color: ov.color ?? defaultColor,
      bgColor: ov.bg,
      bold: ov.bold,
      italic: ov.italic,
      underline: ov.underline,
      strike: ov.strike,
      align: ov.align,
      case: ov.case,
      lineHeight: ov.lineHeight,
      listStyle: ov.listStyle,
      shadow: ov.shadow,
    }
    // Si hay selección de texto NO COLAPSADA dentro de un editable, el
    // estilo computado del fragmento seleccionado manda sobre los
    // element-level. Esto hace que la toolbar refleje fielmente lo que
    // está bajo el caret (B/I/U se ponen activos cuando seleccionas
    // texto en negrita, etc.).
    const sel = window.getSelection()
    if (
      editingTextRef &&
      sel &&
      sel.rangeCount > 0 &&
      !sel.getRangeAt(0).collapsed
    ) {
      return {
        ...base,
        ...selectionStyle,
      }
    }
    return base
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, editor, brandFont, editingTextRef, selectionStyle, titleColor, bodyColor, defaults])

  function applyStyle(patch: ToolbarStyle) {
    if (!selected) {
      // No deberíamos estar aquí — la toolbar ya se deshabilita sin
      // selección. Pero por si acaso, aviso en consola.
      console.warn('[SlideEditor] applyStyle llamado sin elemento seleccionado')
      return
    }

    // ─── Restaurar la selección si el focus se perdió ───
    // Si el último range guardado existe Y el editable sigue en el DOM,
    // restauramos la selección antes de ejecutar execCommand. Esto cubre
    // el caso de que el usuario interactúe con un input (color picker
    // hex, tamaño numérico) que momentáneamente roba el focus.
    const editableEl = lastEditableElRef.current
    let hasTextSelection = false
    if (editingTextRef && lastRangeRef.current && editableEl?.isConnected) {
      try {
        editableEl.focus()
        const sel = window.getSelection()
        if (sel) {
          sel.removeAllRanges()
          sel.addRange(lastRangeRef.current)
          hasTextSelection = !lastRangeRef.current.collapsed
        }
      } catch (e) {
        console.warn('[SlideEditor] no se pudo restaurar selección', e)
      }
    }

    // ─── Estilos que pueden aplicarse a la SELECCIÓN ───
    if (hasTextSelection && editableEl) {
      try {
        document.execCommand('styleWithCSS', false, 'true')
      } catch {}
      if (patch.color !== undefined) execCmd('foreColor', patch.color)
      if (patch.bgColor !== undefined) execCmd('hiliteColor', patch.bgColor)
      if (patch.bold !== undefined) execCmd('bold')
      if (patch.italic !== undefined) execCmd('italic')
      if (patch.underline !== undefined) execCmd('underline')
      if (patch.strike !== undefined) execCmd('strikeThrough')
      if (patch.fontFamily !== undefined) execCmd('fontName', patch.fontFamily)
      if (patch.fontSize !== undefined) wrapSelectionFontSize(patch.fontSize)
      if (patch.align === 'left') execCmd('justifyLeft')
      if (patch.align === 'center') execCmd('justifyCenter')
      if (patch.align === 'right') execCmd('justifyRight')
      if (patch.align === 'justify') execCmd('justifyFull')
      if (patch.listStyle === 'bullet') execCmd('insertUnorderedList')
      if (patch.listStyle === 'number') execCmd('insertOrderedList')

      // Persistir el HTML actual (post-execCommand)
      const html = editableEl.innerHTML
      persistHtmlForSelected(html)
      return
    }

    // ─── Sin selección de texto → aplicar a nivel ELEMENTO ───
    const elementPatch = toElementOverridePatch(patch)
    if (Object.keys(elementPatch).length === 0) return
    applyOverridePatchToSelected(elementPatch)
  }

  function persistHtmlForSelected(html: string) {
    if (!selected) return
    if (selected.kind === 'title') {
      queuePatch({ title: { html } })
    } else if (selected.kind === 'body') {
      queuePatch({ body: { html } })
    } else if (selected.kind === 'extra') {
      const next = (editor.extras ?? []).map((e) =>
        e.id === selected.id ? { ...e, html } : e
      )
      queuePatch({ extras: next })
    }
  }

  function applyOverridePatchToSelected(patch: ElementOverride) {
    if (!selected) return
    if (selected.kind === 'title') {
      queuePatch({ title: patch })
    } else if (selected.kind === 'body') {
      queuePatch({ body: patch })
    } else if (selected.kind === 'extra') {
      const next = (editor.extras ?? []).map((e) =>
        e.id === selected.id ? ({ ...e, ...patch } as ExtraElement) : e
      )
      queuePatch({ extras: next })
    }
  }

  // ─── Acciones de elemento ──────────────────────────────────────────────
  function duplicate() {
    if (!selected) return
    if (selected.kind === 'image') return // imagen del layout no se duplica
    const newId = `e_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
    const ex = (editor.extras ?? [])

    if (selected.kind === 'title' || selected.kind === 'body') {
      const ov = (selected.kind === 'title' ? editor.title : editor.body) ?? {}
      const pos = selected.kind === 'title' ? titlePos : bodyPos
      const html =
        ov.html ??
        `<p>${escapeHtml(
          ov.text ?? (selected.kind === 'title' ? titleText : bodyText)
        )}</p>`
      const dup: ExtraElement = {
        id: newId,
        kind: 'text',
        x: pos.x + 20,
        y: pos.y + 20,
        w: pos.w,
        h: pos.h,
        z: highestZ(ex) + 1,
        html,
        color: ov.color,
        fontFamily: ov.fontFamily,
        fontSize: ov.fontSize,
        bold: ov.bold,
        italic: ov.italic,
        underline: ov.underline,
        strike: ov.strike,
        align: ov.align,
        case: ov.case,
        lineHeight: ov.lineHeight,
        listStyle: ov.listStyle,
        shadow: ov.shadow,
      }
      const next = [...ex, dup]
      queuePatch({ extras: next }, true)
      setSelected({ kind: 'extra', id: newId })
      return
    }

    if (selected.kind === 'extra') {
      const orig = ex.find((e) => e.id === selected.id)
      if (!orig) return
      const dup: ExtraElement = {
        ...orig,
        id: newId,
        x: orig.x + 20,
        y: orig.y + 20,
        z: highestZ(ex) + 1,
      }
      const next = [...ex, dup]
      queuePatch({ extras: next }, true)
      setSelected({ kind: 'extra', id: newId })
    }
  }

  function remove() {
    if (!selected) return
    if (selected.kind === 'extra') {
      const next = (editor.extras ?? []).filter((e) => e.id !== selected.id)
      queuePatch({ extras: next }, true)
      setSelected(null)
    }
    // title / body / image no se pueden borrar — son slots fijos
  }

  function bringFront() {
    if (!selected) return
    if (selected.kind !== 'extra') {
      // Para title/body/image, mover su z-index hacia adelante
      const top = highestZ(editor.extras ?? []) + 1
      applyOverridePatchToSelected({ z: top } as ElementOverride)
      return
    }
    const top = highestZ(editor.extras ?? []) + 1
    const next = (editor.extras ?? []).map((e) =>
      e.id === selected.id ? { ...e, z: top } : e
    )
    queuePatch({ extras: next }, true)
  }

  function sendBack() {
    if (!selected) return
    if (selected.kind !== 'extra') {
      applyOverridePatchToSelected({ z: -1 } as ElementOverride)
      return
    }
    const next = (editor.extras ?? []).map((e) =>
      e.id === selected.id ? { ...e, z: -1 } : e
    )
    queuePatch({ extras: next }, true)
  }

  function addText() {
    const newId = `e_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
    const ex = editor.extras ?? []
    const newExtra: ExtraElement = {
      id: newId,
      kind: 'text',
      x: 240,
      y: 320,
      w: 800,
      h: 80,
      z: highestZ(ex) + 1,
      html: '<p>Escribe aquí…</p>',
      color: theme.title,
      fontFamily: brandFont ?? 'Inter',
      fontSize: 32,
      align: 'center',
    }
    queuePatch({ extras: [...ex, newExtra] }, true)
    setSelected({ kind: 'extra', id: newId })
  }

  /** Legacy: el menú "+" antiguo abría modal. Ahora el sidebar lo
   *  hace todo, pero mantenemos `addImage` en la API para compat —
   *  ahora simplemente dispara un upload sintético via input file. */
  function addImage() {
    // Crea un input file invisible y lo dispara. El sidebar suele
    // usar uploadAsset + addImageFromUrl directamente.
    if (typeof document === 'undefined') return
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/png,image/jpeg,image/webp,image/svg+xml'
    input.onchange = async () => {
      const f = input.files?.[0]
      if (!f) return
      const fd = new FormData()
      fd.append('file', f)
      const res = await uploadSlideAsset(slide.id, fd)
      if (res.url) addImageFromUrl(res.url)
    }
    input.click()
  }

  function addImageFromUrl(url: string, credit?: string) {
    const newId = `i_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
    const ex = editor.extras ?? []
    const newExtra: ExtraElement = {
      id: newId,
      kind: 'image',
      x: 200,
      y: 200,
      w: 400,
      h: 300,
      z: highestZ(ex) + 1,
      src: url,
      credit,
    }
    queuePatch({ extras: [...ex, newExtra] }, true)
    setSelected({ kind: 'extra', id: newId })
  }

  function addShape(shape: 'rect' | 'circle' | 'line' | 'arrow' | 'star') {
    const newId = `s_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
    const ex = editor.extras ?? []
    const isLine = shape === 'line' || shape === 'arrow'
    const newExtra: ExtraElement = {
      id: newId,
      kind: 'shape',
      shapeKind: shape,
      x: isLine ? 240 : 440,
      y: isLine ? 360 : 240,
      w: isLine ? 800 : 400,
      h: isLine ? 8 : shape === 'circle' ? 400 : 240,
      z: highestZ(ex) + 1,
      fillColor: accent,
      strokeColor: 'transparent',
      strokeWidth: isLine ? 6 : 0,
      cornerRadius: shape === 'rect' ? 8 : 0,
    }
    queuePatch({ extras: [...ex, newExtra] }, true)
    setSelected({ kind: 'extra', id: newId })
  }

  /** Legacy compat — el sidebar usa addVideoFromUrl directamente. */
  function addVideo() {
    const url = typeof window !== 'undefined' ? window.prompt('Pega URL de YouTube/Vimeo:') : null
    if (url) addVideoFromUrl(url)
  }

  function addVideoFromUrl(url: string) {
    const newId = `v_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
    const ex = editor.extras ?? []
    const newExtra: ExtraElement = {
      id: newId,
      kind: 'video',
      x: 240,
      y: 140,
      w: 800,
      h: 450, // 16:9
      z: highestZ(ex) + 1,
      videoUrl: url,
    }
    queuePatch({ extras: [...ex, newExtra] }, true)
    setSelected({ kind: 'extra', id: newId })
  }

  // ─── Exponer API al parent ─────────────────────────────────────────────
  useEffect(() => {
    expose?.({
      selected,
      selectedKind,
      toolbarStyle,
      applyStyle,
      duplicate,
      remove,
      bringFront,
      sendBack,
      canDelete: selected?.kind === 'extra',
      addText,
      addImage,
      bg: editor.bg,
      setBg: (bg) => {
        if (bg === undefined) {
          // borrar bg (volver al default del template)
          queuePatch({ bg: undefined as unknown as SlideBackground }, true)
        } else {
          queuePatch({ bg }, true)
        }
      },
      addImageFromUrl: (url, credit) => addImageFromUrl(url, credit),
      addShape: (s) => addShape(s),
      addVideoFromUrl: (url) => addVideoFromUrl(url),
      addTextPreset: (preset) => {
        const newId = `e_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
        const ex = editor.extras ?? []
        const presetMap = {
          title: { fontSize: 64, bold: true, html: '<p>Tu título</p>' },
          subtitle: {
            fontSize: 32,
            bold: false,
            html: '<p>Tu subtítulo</p>',
          },
          body: {
            fontSize: 18,
            bold: false,
            html: '<p>Tu texto de párrafo aquí. Doble click para editar.</p>',
          },
        }
        const cfg = presetMap[preset]
        const newExtra: ExtraElement = {
          id: newId,
          kind: 'text',
          x: 240,
          y: 280,
          w: 800,
          h: preset === 'title' ? 100 : preset === 'subtitle' ? 60 : 80,
          z: highestZ(ex) + 1,
          color: theme.title,
          fontFamily: brandFont ?? 'Inter',
          align: 'center',
          ...cfg,
        }
        queuePatch({ extras: [...ex, newExtra] }, true)
        setSelected({ kind: 'extra', id: newId })
      },
      changeLayout: async (newLayout) => {
        const { updateSlide } = await import('../../services/deckCRUD')
        await updateSlide({ id: slide.id, layout: newLayout })
        onChange?.()
      },
      uploadAsset: async (file) => {
        const fd = new FormData()
        fd.append('file', file)
        const res = await uploadSlideAsset(slide.id, fd)
        return res.url
      },
      // V4 — opacity y replace para extras imagen
      selectedOpacity: (() => {
        if (!selected || selected.kind !== 'extra') return 1
        const ex = (editor.extras ?? []).find((e) => e.id === selected.id)
        return ex?.opacity ?? 1
      })(),
      setSelectedOpacity: (n) => {
        if (!selected || selected.kind !== 'extra') return
        const next = (editor.extras ?? []).map((e) =>
          e.id === selected.id ? { ...e, opacity: clamp(n, 0, 1) } : e
        )
        queuePatch({ extras: next })
      },
      isCropMode:
        croppingId !== null &&
        selected?.kind === 'extra' &&
        selected.id === croppingId,
      toggleCropMode: () => {
        if (!selected || selected.kind !== 'extra') return
        setCroppingId((prev) => (prev === selected.id ? null : selected.id))
      },
      replaceSelectedImage: () => {
        if (!selected || selected.kind !== 'extra') return
        if (typeof document === 'undefined') return
        const input = document.createElement('input')
        input.type = 'file'
        input.accept = 'image/png,image/jpeg,image/webp,image/svg+xml'
        input.onchange = async () => {
          const f = input.files?.[0]
          if (!f) return
          const fd = new FormData()
          fd.append('file', f)
          const res = await uploadSlideAsset(slide.id, fd)
          if (!res.url || !selected || selected.kind !== 'extra') return
          const id = selected.id
          const next = (editor.extras ?? []).map((e) =>
            e.id === id ? { ...e, src: res.url ?? e.src } : e
          )
          queuePatch({ extras: next }, true)
        }
        input.click()
      },
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, selectedKind, toolbarStyle, editor, croppingId])

  // ─── Background CSS ────────────────────────────────────────────────────
  const bgCss = computeBgCss(editor.bg, theme.background, layout, slide.image_url)

  // ─── Render ────────────────────────────────────────────────────────────
  // Combinamos title/body/extras en una lista ordenada por z-index para
  // respetar las capas (bring to front / send back).
  const layered = useMemo(() => {
    type Item =
      | { z: number; render: () => React.ReactNode; key: string }
    const items: Item[] = []
    items.push({
      key: 'title',
      z: editor.title?.z ?? 1,
      render: () =>
        renderTextElement({
          key: 'title',
          ref: { kind: 'title' },
          pos: titlePos,
          override: editor.title,
          defaultColor: titleColor,
          defaultFont: brandFont ?? 'Inter',
          defaultFontSize: defaults.title.fontSize,
          defaultBold: true,
          fallbackText: titleText || slide.function_label,
        }),
    })
    if (editor.body?.html || editor.body?.text || bodyText) {
      items.push({
        key: 'body',
        z: editor.body?.z ?? 1,
        render: () =>
          renderTextElement({
            key: 'body',
            ref: { kind: 'body' },
            pos: bodyPos,
            override: editor.body,
            defaultColor: bodyColor,
            defaultFont: brandFont ?? 'Inter',
            defaultFontSize: defaults.body.fontSize,
            defaultBold: false,
            fallbackText: bodyText,
          }),
      })
    }
    for (const ex of editor.extras ?? []) {
      items.push({
        key: ex.id,
        z: ex.z ?? 0,
        render: () => renderExtra(ex),
      })
    }
    items.sort((a, b) => a.z - b.z)
    return items
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor, titlePos, bodyPos, defaults, theme, brandFont, slide.image_url])

  // ─── Helpers de render ──────────────────────────────────────────────────
  function renderTextElement(opts: {
    key: string
    ref: SelectedRef
    pos: ElementPos
    override: ElementOverride | undefined
    defaultColor: string
    defaultFont: string
    defaultFontSize: number
    defaultBold: boolean
    fallbackText: string
  }) {
    const { key, ref, pos, override, defaultColor, defaultFont, defaultFontSize, defaultBold, fallbackText } = opts
    const isSelected = isSameRef(selected, ref)
    const isEditing = isSameRef(editingTextRef, ref)
    return (
      <TextElement
        key={key}
        elemKey={key}
        pos={pos}
        override={override ?? {}}
        defaultColor={defaultColor}
        defaultFont={defaultFont}
        defaultFontSize={defaultFontSize}
        defaultBold={defaultBold}
        fallbackText={fallbackText}
        isSelected={isSelected}
        isEditing={isEditing}
        accent={accent}
        onSelect={() => setSelected(ref)}
        onBeginEdit={() => {
          setSelected(ref)
          setEditingTextRef(ref)
        }}
        onEndEdit={(html) => {
          persistHtmlForSelectedRef(ref, html)
          setEditingTextRef(null)
        }}
        onDragStart={(e) => startDrag(e, ref, pos)}
        refSetter={(el) => {
          elementRefs.current[key] = el
        }}
      />
    )
  }

  function persistHtmlForSelectedRef(ref: SelectedRef, html: string) {
    if (!ref) return
    if (ref.kind === 'title') queuePatch({ title: { html } })
    else if (ref.kind === 'body') queuePatch({ body: { html } })
    else if (ref.kind === 'extra') {
      const next = (editor.extras ?? []).map((e) =>
        e.id === ref.id ? { ...e, html } : e
      )
      queuePatch({ extras: next })
    }
  }

  function renderExtra(ex: ExtraElement) {
    const ref: SelectedRef = { kind: 'extra', id: ex.id }
    const isSelected = isSameRef(selected, ref)
    const isEditing = isSameRef(editingTextRef, ref)
    if (ex.kind === 'text') {
      return (
        <TextElement
          key={ex.id}
          elemKey={ex.id}
          pos={{ x: ex.x, y: ex.y, w: ex.w, h: ex.h }}
          override={extraToOverride(ex)}
          defaultColor={ex.color ?? theme.title}
          defaultFont={ex.fontFamily ?? brandFont ?? 'Inter'}
          defaultFontSize={ex.fontSize ?? 32}
          defaultBold={ex.bold ?? false}
          fallbackText="Nuevo texto"
          isSelected={isSelected}
          isEditing={isEditing}
          accent={accent}
          onSelect={() => setSelected(ref)}
          onBeginEdit={() => {
            setSelected(ref)
            setEditingTextRef(ref)
          }}
          onEndEdit={(html) => {
            const next = (editor.extras ?? []).map((e) =>
              e.id === ex.id ? { ...e, html } : e
            )
            queuePatch({ extras: next })
            setEditingTextRef(null)
          }}
          onDragStart={(e) =>
            startDrag(e, ref, { x: ex.x, y: ex.y, w: ex.w, h: ex.h })
          }
          refSetter={(el) => {
            elementRefs.current[ex.id] = el
          }}
        />
      )
    }
    // Image / shape / video — todos comparten el mismo wrapper draggable
    // con resize handles cuando están seleccionados. El contenido cambia
    // según `kind`.
    //
    // CRÍTICO: overflow: visible para que los ResizeHandles (que se
    // posicionan en -7px desde los bordes) sean visibles. El image
    // recorta su contenido vía `object-fit: cover` que NO requiere
    // overflow:hidden en el wrapper.
    const isCropping = croppingId === ex.id
    return (
      <div
        key={ex.id}
        ref={(el) => {
          elementRefs.current[ex.id] = el
        }}
        style={{
          position: 'absolute',
          left: ex.x,
          top: ex.y,
          width: ex.w,
          height: ex.h,
          cursor: isCropping ? 'default' : 'move',
          outline: isSelected ? `2px solid ${accent}` : '2px solid transparent',
          outlineOffset: 2,
          overflow: 'visible',
          opacity: ex.opacity ?? 1,
        }}
        onPointerDown={(e) => {
          if (isCropping) return // en modo crop no se arrastra
          setSelected(ref)
          startDrag(e, ref, { x: ex.x, y: ex.y, w: ex.w, h: ex.h })
        }}
      >
        {ex.kind === 'image' && ex.src && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={ex.src}
            alt=""
            draggable={false}
            className="block h-full w-full object-cover"
            style={{
              pointerEvents: 'none',
              // Aplicar crop como clip-path inset SOLO cuando NO está en
              // modo crop (en modo crop mostramos imagen completa para
              // que el usuario pueda ajustar el área visible).
              clipPath: ex.cropInset && !isCropping
                ? `inset(${ex.cropInset.top}% ${ex.cropInset.right}% ${ex.cropInset.bottom}% ${ex.cropInset.left}%)`
                : 'none',
            }}
          />
        )}
        {ex.kind === 'shape' && <ShapeRenderer ex={ex} />}
        {ex.kind === 'video' && <VideoRenderer ex={ex} />}

        {/* Overlay de modo Recortar — máscara oscura + handles para
            ajustar el inset. Solo activo si croppingId === ex.id. */}
        {isCropping && ex.kind === 'image' && (
          <CropOverlay
            ex={ex}
            scale={getStageScale()}
            onCropChange={(inset) => {
              const next = (editor.extras ?? []).map((e) =>
                e.id === ex.id ? { ...e, cropInset: inset } : e
              )
              setEditor((prev) => ({ ...prev, extras: next }))
            }}
            onCropEnd={(inset) => {
              const next = (editor.extras ?? []).map((e) =>
                e.id === ex.id ? { ...e, cropInset: inset } : e
              )
              queuePatch({ extras: next }, true)
            }}
          />
        )}

        {isSelected && !isCropping && (
          <ResizeHandles
            pos={{ x: ex.x, y: ex.y, w: ex.w, h: ex.h }}
            scale={getStageScale()}
            // En este branch ex.kind es image|shape|video (text tiene
            // su propio render con TextElement). Para todos: corners
            // LOCK aspect ratio por defecto. Shift modifier libera.
            lockCornersByDefault={true}
            onResize={(next) => {
              // Update local optimista sin commit (durante el drag)
              setEditor((prev) => {
                const updated = (prev.extras ?? []).map((e) =>
                  e.id === ex.id ? { ...e, ...next } : e
                )
                return { ...prev, extras: updated }
              })
            }}
            onResizeEnd={(next) => {
              applyResize(next, ref, true)
            }}
          />
        )}
      </div>
    )
  }

  /** Factor canvas/pantalla actual — leído live para resize correcto. */
  function getStageScale(): number {
    const stage = stageRef.current
    if (!stage) return 1
    const rect = stage.getBoundingClientRect()
    if (rect.width === 0) return 1
    return rect.width / CANVAS_W
  }

  // V6 paso 4: si hay tema, su background reemplaza al template legacy.
  // Solo se aplica si el usuario NO ha definido un bg custom en
  // editor.bg (los user overrides siempre ganan).
  const themedBgCss: React.CSSProperties = editor.bg
    ? bgCss
    : editorResolvedTheme
      ? { background: editorResolvedTheme.colors.background }
      : bgCss

  return (
    <div className="relative h-full w-full">
      <div
        ref={stageRef}
        className="relative w-full overflow-hidden rounded-[14px] shadow-[0_24px_64px_rgba(0,0,0,0.5)]"
        style={{
          paddingBottom: '56.25%',
          containerType: 'inline-size',
          ...themedBgCss,
        }}
        onMouseDown={() => {
          if (editingTextRef === null) setSelected(null)
        }}
      >
        <div className="absolute inset-0">
          <div
            className="relative"
            style={{
              width: CANVAS_W,
              height: CANVAS_H,
              transformOrigin: 'top left',
              transform: `scale(calc(100cqw / ${CANVAS_W}px))`,
            }}
          >
            {/* V6 paso 4: decoraciones del tema (asterisk, arco, vertical
                text, etc.) renderizadas debajo de los elementos editables
                pero encima del background. Solo se ven si hay themeId. */}
            {editorResolvedTheme && (
              <ThemeDecorations
                theme={editorResolvedTheme}
                slidePosition={slide.position}
                slideTotal={slideTotal}
                slideTitle={slide.audience_text?.replace(/<[^>]+>/g, ' ').trim().slice(0, 80)}
                logoUrl={logoUrl}
              />
            )}
            {/* Imagen del layout (NO modificable como elemento extra,
                pero sí seleccionable y arrastrable) */}
            {slide.image_url && (
              <ImageElement
                slide={slide}
                pos={imagePos}
                selected={selected?.kind === 'image'}
                onSelect={() => setSelected({ kind: 'image' })}
                onDragStart={(e) => startDrag(e, { kind: 'image' }, imagePos)}
                refSetter={(el) => {
                  elementRefs.current['image'] = el
                }}
              />
            )}

            {layout === 'image_full_overlay' && slide.image_url && (
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(0,0,0,0.30) 0%, rgba(0,0,0,0.65) 100%)',
                }}
              />
            )}

            {layered.map((item) => item.render())}

            <div
              className="pointer-events-none absolute bottom-0 left-0 right-0"
              style={{ height: 6, background: accent, zIndex: 5 }}
            />
          </div>
        </div>

        {/* Botón "Fondo" — único elemento overlay sobre la slide.
            El menú "+" antiguo y los modales (Image/Video) los reemplaza
            la sidebar lateral renderizada por SlideFullscreen. */}
        <BgButton
          bg={editor.bg}
          themeBg={theme.background}
          open={bgPanelOpen}
          onToggle={() => setBgPanelOpen((s) => !s)}
        />
        {bgPanelOpen && (
          <BackgroundPanel
            value={editor.bg ?? { type: 'solid', color: theme.background }}
            onChange={(bg) => queuePatch({ bg }, true)}
            onClear={() => queuePatch({ bg: undefined as unknown as SlideBackground }, true)}
            onUpload={async (file) => {
              const fd = new FormData()
              fd.append('file', file)
              const res = await uploadSlideAsset(slide.id, fd)
              return res.url
            }}
            onClose={() => setBgPanelOpen(false)}
          />
        )}
      </div>
    </div>
  )
}

// ─── Sub-componentes ────────────────────────────────────────────────────────

function TextElement({
  elemKey,
  pos,
  override,
  defaultColor,
  defaultFont,
  defaultFontSize,
  defaultBold,
  fallbackText,
  isSelected,
  isEditing,
  accent,
  onSelect,
  onBeginEdit,
  onEndEdit,
  onDragStart,
  refSetter,
}: {
  elemKey: string
  pos: ElementPos
  override: ElementOverride
  defaultColor: string
  defaultFont: string
  defaultFontSize: number
  defaultBold: boolean
  fallbackText: string
  isSelected: boolean
  isEditing: boolean
  accent: string
  onSelect: () => void
  onBeginEdit: () => void
  onEndEdit: (html: string) => void
  onDragStart: (e: React.PointerEvent<HTMLDivElement>) => void
  refSetter: (el: HTMLDivElement | null) => void
}) {
  const editableRef = useRef<HTMLDivElement | null>(null)
  const [bounceKey, setBounceKey] = useState(0)

  // Inicializar contenido del contentEditable solo cuando cambia el HTML
  // de origen (slide nuevo, undo, etc.). NO en cada render — re-renderizar
  // el innerHTML mientras el usuario escribe rompe el caret.
  const initialHtml = override.html ?? wrapTextAsHtml(override.text ?? fallbackText)
  useEffect(() => {
    if (!editableRef.current) return
    // CRÍTICO: durante edición activa el DOM ES la fuente de verdad —
    // el usuario está tipeando o execCommand acaba de mutarlo. Re-setear
    // innerHTML aquí destruiría los nodos del DOM, perdiendo la selección
    // y el caret. Esto solo se ejecuta cuando el componente se monta, se
    // cambia de slide (bounceKey↑), o el usuario sale de edit mode.
    if (isEditing) return
    if (editableRef.current.innerHTML !== initialHtml) {
      editableRef.current.innerHTML = initialHtml
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialHtml, bounceKey, isEditing])

  // Cuando entramos en modo edición, focus + select all si no hay selección
  useEffect(() => {
    if (isEditing && editableRef.current) {
      editableRef.current.focus()
    }
  }, [isEditing])

  const color = override.color ?? defaultColor
  const bg = override.bg
  const fontFamily = override.fontFamily ?? defaultFont
  const fontSize = override.fontSize ?? defaultFontSize
  const bold = override.bold ?? defaultBold
  const italic = override.italic ?? false
  const underline = override.underline ?? false
  const strike = override.strike ?? false
  const align = override.align ?? 'left'
  const tx = override.case ?? 'none'
  const lineHeight = override.lineHeight ?? 1.4
  const listStyle = override.listStyle ?? 'none'
  const shadow = override.shadow ?? false

  const decoration =
    underline && strike
      ? 'underline line-through'
      : underline
        ? 'underline'
        : strike
          ? 'line-through'
          : 'none'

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
    // Si bold explícito → 900. Si no, depende del defaultBold del elemento:
    // title default 700 (semi-heavy), body default 400 (regular).
    fontWeight: bold ? 900 : defaultBold ? 700 : 400,
    fontStyle: italic ? 'italic' : 'normal',
    textDecoration: decoration,
    textAlign: align,
    textTransform,
    lineHeight,
    padding: bg ? '8px 14px' : '0',
    borderRadius: bg ? 6 : 0,
    cursor: isEditing ? 'text' : 'move',
    userSelect: isEditing ? 'text' : 'none',
    outline: isSelected
      ? `2px solid ${accent}`
      : '2px solid transparent',
    outlineOffset: 4,
    transition: 'outline-color 0.15s ease',
    textShadow: shadow ? '0 2px 6px rgba(0,0,0,0.4)' : 'none',
    listStylePosition: 'inside' as const,
  }

  return (
    <div
      ref={(el) => {
        editableRef.current = el
        refSetter(el)
      }}
      data-slide-element={elemKey}
      data-slide-editable={isEditing ? 'true' : 'false'}
      contentEditable={isEditing}
      suppressContentEditableWarning
      style={{
        ...baseStyle,
        // CSS especial para listas dentro de contentEditable
        ...(listStyle === 'bullet' ? { paddingLeft: 24 } : {}),
        ...(listStyle === 'number' ? { paddingLeft: 32 } : {}),
      }}
      onPointerDown={(e) => {
        if (isEditing) return
        onSelect()
        onDragStart(e)
      }}
      onDoubleClick={(e) => {
        e.stopPropagation()
        onBeginEdit()
      }}
      onClick={(e) => {
        if (!isEditing) e.stopPropagation()
      }}
      onBlur={() => {
        if (isEditing && editableRef.current) {
          onEndEdit(editableRef.current.innerHTML)
          setBounceKey((k) => k + 1)
        }
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          ;(e.target as HTMLElement).blur()
        }
      }}
    />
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

function BgButton({
  bg,
  themeBg,
  open,
  onToggle,
}: {
  bg: SlideBackground | undefined
  themeBg: string
  open: boolean
  onToggle: () => void
}) {
  // Preview del bg actual en el botón
  const previewStyle: React.CSSProperties = {
    background: bgPreviewCss(bg, themeBg),
  }
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        onToggle()
      }}
      className={`absolute bottom-3 right-3 z-30 flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-bold shadow-lg backdrop-blur transition ${
        open
          ? 'border-white bg-black text-white'
          : 'border-white/40 bg-black/60 text-white hover:bg-black/80'
      }`}
      title="Color de fondo de la slide"
    >
      <span
        className="h-3 w-3 rounded-full border border-white/40"
        style={previewStyle}
      />
      Fondo
    </button>
  )
}

// ─── Crop Overlay ───────────────────────────────────────────────────────────

/**
 * Overlay del modo "Recortar" — máscara oscura alrededor del área visible
 * + 4 handles en las esquinas del área de recorte para ajustarla. La
 * imagen completa se ve durante el modo (el clip-path está deshabilitado
 * temporalmente). Al salir del modo se aplica el clip definitivo.
 */
function CropOverlay({
  ex,
  scale,
  onCropChange,
  onCropEnd,
}: {
  ex: ExtraElement
  scale: number
  onCropChange: (inset: NonNullable<ExtraElement['cropInset']>) => void
  onCropEnd: (inset: NonNullable<ExtraElement['cropInset']>) => void
}) {
  const inset = ex.cropInset ?? { top: 0, right: 0, bottom: 0, left: 0 }
  // Convertir % a px del bounding box (sistema canvas)
  const w = ex.w
  const h = ex.h
  const cropX = (inset.left / 100) * w
  const cropY = (inset.top / 100) * h
  const cropW = w - cropX - (inset.right / 100) * w
  const cropH = h - cropY - (inset.bottom / 100) * h

  function dragHandle(corner: 'tl' | 'tr' | 'bl' | 'br', e: React.PointerEvent) {
    e.preventDefault()
    e.stopPropagation()
    const startSx = e.clientX
    const startSy = e.clientY
    const start = { ...inset }

    function move(ev: PointerEvent) {
      const dxPct = ((ev.clientX - startSx) / scale / w) * 100
      const dyPct = ((ev.clientY - startSy) / scale / h) * 100
      let { top, right, bottom, left } = start
      if (corner === 'tl' || corner === 'tr') top = clampPct(start.top + dyPct, 0, 90 - start.bottom)
      if (corner === 'bl' || corner === 'br') bottom = clampPct(start.bottom - dyPct, 0, 90 - start.top)
      if (corner === 'tl' || corner === 'bl') left = clampPct(start.left + dxPct, 0, 90 - start.right)
      if (corner === 'tr' || corner === 'br') right = clampPct(start.right - dxPct, 0, 90 - start.left)
      onCropChange({ top, right, bottom, left })
    }
    function up() {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      onCropEnd(inset) // se llamará con el último inset escrito
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }

  // Tamaño de los crop handles (en unidades canvas)
  const HSIZE = 16
  const handleStyle: React.CSSProperties = {
    position: 'absolute',
    width: HSIZE,
    height: HSIZE,
    background: '#FFFFFF',
    border: '3px solid #000000',
    boxSizing: 'border-box',
    zIndex: 41,
  }

  return (
    <>
      {/* 4 máscaras oscuras alrededor del crop rectangle */}
      <div
        className="pointer-events-none absolute"
        style={{
          left: 0,
          top: 0,
          width: w,
          height: cropY,
          background: 'rgba(0,0,0,0.55)',
          zIndex: 39,
        }}
      />
      <div
        className="pointer-events-none absolute"
        style={{
          left: 0,
          top: cropY + cropH,
          width: w,
          height: h - (cropY + cropH),
          background: 'rgba(0,0,0,0.55)',
          zIndex: 39,
        }}
      />
      <div
        className="pointer-events-none absolute"
        style={{
          left: 0,
          top: cropY,
          width: cropX,
          height: cropH,
          background: 'rgba(0,0,0,0.55)',
          zIndex: 39,
        }}
      />
      <div
        className="pointer-events-none absolute"
        style={{
          left: cropX + cropW,
          top: cropY,
          width: w - (cropX + cropW),
          height: cropH,
          background: 'rgba(0,0,0,0.55)',
          zIndex: 39,
        }}
      />

      {/* Borde del crop rectangle */}
      <div
        className="pointer-events-none absolute"
        style={{
          left: cropX,
          top: cropY,
          width: cropW,
          height: cropH,
          border: '2px solid #FFFFFF',
          zIndex: 40,
        }}
      />

      {/* 4 handles en las esquinas del crop area */}
      <div
        onPointerDown={(e) => dragHandle('tl', e)}
        style={{ ...handleStyle, left: cropX - HSIZE / 2, top: cropY - HSIZE / 2, cursor: 'nwse-resize' }}
      />
      <div
        onPointerDown={(e) => dragHandle('tr', e)}
        style={{ ...handleStyle, left: cropX + cropW - HSIZE / 2, top: cropY - HSIZE / 2, cursor: 'nesw-resize' }}
      />
      <div
        onPointerDown={(e) => dragHandle('bl', e)}
        style={{ ...handleStyle, left: cropX - HSIZE / 2, top: cropY + cropH - HSIZE / 2, cursor: 'nesw-resize' }}
      />
      <div
        onPointerDown={(e) => dragHandle('br', e)}
        style={{ ...handleStyle, left: cropX + cropW - HSIZE / 2, top: cropY + cropH - HSIZE / 2, cursor: 'nwse-resize' }}
      />
    </>
  )
}

function clampPct(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v))
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function isSameRef(a: SelectedRef, b: SelectedRef): boolean {
  if (!a || !b) return false
  if (a.kind !== b.kind) return false
  if (a.kind === 'extra' && b.kind === 'extra') return a.id === b.id
  return true
}

interface DefaultLayout {
  title: ElementPos & { fontSize: number }
  body: ElementPos & { fontSize: number }
  image: ElementPos
}

function layoutDefaults(layout: Slide['layout']): DefaultLayout {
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

function applyPositionLocal(
  prev: SlideEditorOverrides,
  ref: SelectedRef,
  pos: { x: number; y: number }
): SlideEditorOverrides {
  if (!ref) return prev
  if (ref.kind === 'title') return { ...prev, title: { ...prev.title, ...pos } }
  if (ref.kind === 'body') return { ...prev, body: { ...prev.body, ...pos } }
  if (ref.kind === 'image') return { ...prev, image: { ...prev.image, ...pos } }
  if (ref.kind === 'extra') {
    const next = (prev.extras ?? []).map((e) =>
      e.id === ref.id ? { ...e, ...pos } : e
    )
    return { ...prev, extras: next }
  }
  return prev
}

function buildPositionPatch(
  ref: SelectedRef,
  pos: { x: number; y: number },
  current: SlideEditorOverrides
): SlideEditorOverrides {
  if (!ref) return {}
  if (ref.kind === 'title') return { title: pos }
  if (ref.kind === 'body') return { body: pos }
  if (ref.kind === 'image') return { image: pos }
  if (ref.kind === 'extra') {
    const next = (current.extras ?? []).map((e) =>
      e.id === ref.id ? { ...e, ...pos } : e
    )
    return { extras: next }
  }
  return {}
}

function mergeOverrides(
  a: SlideEditorOverrides,
  b: Partial<SlideEditorOverrides>
): SlideEditorOverrides {
  const out: SlideEditorOverrides = { ...a }
  for (const k of Object.keys(b) as Array<keyof SlideEditorOverrides>) {
    const v = b[k]
    if (v === undefined) continue
    if (Array.isArray(v)) {
      ;(out as Record<string, unknown>)[k] = v
      continue
    }
    if (typeof v === 'object' && v !== null) {
      const av = (a[k] ?? {}) as Record<string, unknown>
      const bv = v as Record<string, unknown>
      ;(out as Record<string, unknown>)[k] = { ...av, ...bv }
    } else {
      ;(out as Record<string, unknown>)[k] = v
    }
  }
  return out
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v))
}

function highestZ(extras: ExtraElement[]): number {
  return extras.reduce((m, e) => Math.max(m, e.z ?? 0), 0)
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

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function wrapTextAsHtml(text: string): string {
  if (!text) return '<p></p>'
  if (/<[a-z][\s\S]*>/i.test(text)) return text
  const lines = text.split(/\n/).map((l) => `<p>${escapeHtml(l) || '<br/>'}</p>`)
  return lines.join('')
}

function execCmd(cmd: string, value?: string) {
  try {
    document.execCommand(cmd, false, value)
  } catch (e) {
    console.warn('execCommand failed', cmd, e)
  }
}

function wrapSelectionFontSize(px: number) {
  const sel = window.getSelection()
  if (!sel || sel.rangeCount === 0) return
  const range = sel.getRangeAt(0)
  if (range.collapsed) return
  const span = document.createElement('span')
  span.style.fontSize = `${px}px`
  try {
    span.appendChild(range.extractContents())
    range.insertNode(span)
    const newRange = document.createRange()
    newRange.selectNodeContents(span)
    sel.removeAllRanges()
    sel.addRange(newRange)
  } catch (e) {
    console.warn('wrapSelectionFontSize failed', e)
  }
}

function toElementOverridePatch(p: ToolbarStyle): ElementOverride {
  // Para aplicar a nivel ELEMENTO (no a la selección de texto). Los
  // toggles bool deben pasar como están — el caller decide si hace
  // toggle (con el valor previo) o set explícito.
  const out: ElementOverride = {}
  if (p.fontFamily !== undefined) out.fontFamily = p.fontFamily
  if (p.fontSize !== undefined) out.fontSize = p.fontSize
  if (p.color !== undefined) out.color = p.color
  if (p.bgColor !== undefined) out.bg = p.bgColor
  if (p.bold !== undefined) out.bold = p.bold
  if (p.italic !== undefined) out.italic = p.italic
  if (p.underline !== undefined) out.underline = p.underline
  if (p.strike !== undefined) out.strike = p.strike
  if (p.align !== undefined) out.align = p.align
  if (p.case !== undefined) out.case = p.case
  if (p.lineHeight !== undefined) out.lineHeight = p.lineHeight
  if (p.listStyle !== undefined) out.listStyle = p.listStyle
  if (p.shadow !== undefined) out.shadow = p.shadow
  return out
}

/**
 * Convierte "rgb(31, 41, 55)" → "#1F2937".
 * Necesario porque getComputedStyle siempre devuelve rgb(...) y la
 * toolbar muestra hex en sus pickers.
 */
function rgbToHex(rgb: string): string | null {
  const m = rgb.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/)
  if (!m) return null
  const hex = (n: string) => parseInt(n).toString(16).padStart(2, '0')
  return `#${hex(m[1])}${hex(m[2])}${hex(m[3])}`.toUpperCase()
}

function extraToOverride(ex: ExtraElement): ElementOverride {
  return {
    text: undefined,
    html: ex.html,
    color: ex.color,
    bg: ex.bg,
    fontFamily: ex.fontFamily,
    fontSize: ex.fontSize,
    bold: ex.bold,
    italic: ex.italic,
    underline: ex.underline,
    strike: ex.strike,
    align: ex.align,
    case: ex.case,
    lineHeight: ex.lineHeight,
    listStyle: ex.listStyle,
    shadow: ex.shadow,
  }
}

function computeBgCss(
  bg: SlideBackground | undefined,
  themeBg: string,
  layout: Slide['layout'],
  imageUrl: string | null | undefined
): React.CSSProperties {
  const fallback: React.CSSProperties = {
    background:
      layout === 'image_full_overlay' && imageUrl ? '#000000' : themeBg,
  }
  if (!bg) return fallback
  if (bg.type === 'image' && bg.imageUrl) {
    return {
      backgroundImage: `url("${bg.imageUrl}")`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
    }
  }
  if (bg.type === 'gradient' && bg.gradientFrom && bg.gradientTo) {
    return {
      background: `linear-gradient(${bg.gradientAngle ?? 135}deg, ${bg.gradientFrom}, ${bg.gradientTo})`,
    }
  }
  if (bg.color) return { background: bg.color }
  return fallback
}

function bgPreviewCss(bg: SlideBackground | undefined, themeBg: string): string {
  if (!bg) return themeBg
  if (bg.type === 'image' && bg.imageUrl) return `url("${bg.imageUrl}") center/cover`
  if (bg.type === 'gradient' && bg.gradientFrom && bg.gradientTo) {
    return `linear-gradient(${bg.gradientAngle ?? 135}deg, ${bg.gradientFrom}, ${bg.gradientTo})`
  }
  return bg.color ?? themeBg
}
