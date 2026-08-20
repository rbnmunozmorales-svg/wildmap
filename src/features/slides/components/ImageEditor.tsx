'use client'

import { useEffect, useRef, useState } from 'react'

export interface ImageTransform {
  /** Zoom multiplicativo. 1.0 = sin zoom (cover por defecto), max 4.0. */
  scale: number
  /** Pan horizontal — % del ancho del contenedor. Clamped a ±50*(scale-1). */
  positionX: number
  /** Pan vertical — % del alto del contenedor. Clamped a ±50*(scale-1). */
  positionY: number
}

interface Props {
  src: string
  initial: ImageTransform
  /**
   * `block` = el editor define su propio aspect ratio (default 16:9).
   * `fill`  = absolute inset-0 dentro del parent (que ya define el área).
   */
  mode?: 'block' | 'fill'
  aspectClass?: string
  /** Cuando el usuario sale del modo edición, persistimos el valor final. */
  onCommit: (next: ImageTransform) => void
}

const MIN_SCALE = 1.0
const MAX_SCALE = 4.0

/**
 * Editor de imagen estilo Canva con drag a 60fps.
 *
 * MODELO DE RENDER:
 *   `transform: translate(X%, Y%) scale(S)` — GPU-accelerated, will-change activo.
 *   X/Y son % del contenedor, clamped a ±50*(scale-1) para que la imagen siempre
 *   cubra el contenedor (sin bandas) — equivalente a object-cover dinámico.
 *
 * MODELO DE DRAG (clave para la suavidad):
 *   - Listeners en `window` (mousemove/up + touchmove/end con passive:false)
 *   - `e.movementX/Y` deltas frame-a-frame (no `clientX-startMx` que acumula error)
 *   - **Direct DOM mutation** vía `requestAnimationFrame` — durante el drag NO
 *     hacemos `setState`, escribimos `img.style.transform` directamente. Esto
 *     evita re-renders de React a 1000Hz y mantiene 60fps fijos.
 *   - El draft vive en `draftRef`, se sincroniza a state solo en `mouseup`/`commit`.
 */
export function ImageEditor({
  src,
  initial,
  mode = 'block',
  aspectClass = 'aspect-[16/9]',
  onCommit,
}: Props) {
  const [editing, setEditing] = useState(false)
  const [selected, setSelected] = useState(false)
  const [t, setT] = useState<ImageTransform>(initial)
  const [isDragging, setIsDragging] = useState(false)

  const wrapperRef = useRef<HTMLDivElement | null>(null)
  const imgRef = useRef<HTMLImageElement | null>(null)
  /** Working copy mutado durante drag — no triggerea re-renders. */
  const draftRef = useRef<ImageTransform>(initial)
  /** rAF batching: una pintura por frame aunque lleguen 1000 mousemoves/s. */
  const rafRef = useRef<number | null>(null)
  const isDraggingRef = useRef(false)
  const isResizingRef = useRef<{
    corner: 'nw' | 'ne' | 'sw' | 'se'
    startScale: number
    startMouseX: number
    startMouseY: number
  } | null>(null)

  // Sincroniza draft cuando cambia `initial` o `t`.
  useEffect(() => {
    draftRef.current = t
  }, [t])

  // Reset state cuando cambia la fuente (otro slide).
  useEffect(() => {
    setT(initial)
    draftRef.current = initial
    setEditing(false)
    setSelected(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src])

  // ─── Pintura directa al DOM (bypassea React durante drag) ────────────────
  function paintFromDraft() {
    const img = imgRef.current
    if (!img) return
    const tr = draftRef.current
    img.style.transform = `translate(${tr.positionX}%, ${tr.positionY}%) scale(${tr.scale})`
  }

  function schedulePaint() {
    if (rafRef.current !== null) return
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null
      paintFromDraft()
    })
  }

  // ─── Salir del modo edición / commit ─────────────────────────────────────
  function commitAndExit() {
    const next = clampToScale(draftRef.current)
    draftRef.current = next
    setT(next)
    onCommit(next)
    setEditing(false)
    setSelected(false)
  }

  // Click fuera → commit + salir.
  useEffect(() => {
    if (!editing && !selected) return
    function onDoc(e: MouseEvent) {
      const wrap = wrapperRef.current
      if (!wrap) return
      if (wrap.contains(e.target as Node)) return
      if (editing) commitAndExit()
      else setSelected(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing, selected])

  // Esc → commit + salir.
  useEffect(() => {
    if (!editing) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        commitAndExit()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing])

  // ─── Drag (mouse + touch) ────────────────────────────────────────────────
  // El effect se monta/desmonta con isDragging para suscribirse solo cuando
  // está en uso (evita listeners colgando).
  useEffect(() => {
    if (!isDragging) return
    isDraggingRef.current = true
    const wrap = wrapperRef.current
    if (!wrap) return

    function applyDelta(dxPx: number, dyPx: number) {
      const wrap = wrapperRef.current
      if (!wrap) return
      const rect = wrap.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return
      const dxPct = (dxPx / rect.width) * 100
      const dyPct = (dyPx / rect.height) * 100
      const scale = draftRef.current.scale
      // Límite de pan: con `transform: translate(X%) scale(S)`, X% es del
      // tamaño ORIGINAL del contenedor. Para mantener la imagen cubriendo
      // todo el container (sin bandas), |X| ≤ 50*(S-1).
      const limit = Math.max(0, 50 * (scale - 1))
      draftRef.current = {
        scale,
        positionX: clamp(draftRef.current.positionX + dxPct, -limit, limit),
        positionY: clamp(draftRef.current.positionY + dyPct, -limit, limit),
      }
      schedulePaint()
    }

    function onMouseMove(e: MouseEvent) {
      e.preventDefault()
      // movementX/Y = delta exacto frame-a-frame del cursor del SO (no del DOM).
      // Más preciso que (clientX - startX) porque no acumula errores de redondeo.
      applyDelta(e.movementX, e.movementY)
    }
    function onMouseUp() {
      flushDraftToState()
      setIsDragging(false)
    }

    let lastTouchX = 0
    let lastTouchY = 0
    let touchStarted = false
    function onTouchMove(e: TouchEvent) {
      const t0 = e.touches[0]
      if (!t0) return
      e.preventDefault()
      if (touchStarted) {
        applyDelta(t0.clientX - lastTouchX, t0.clientY - lastTouchY)
      }
      lastTouchX = t0.clientX
      lastTouchY = t0.clientY
      touchStarted = true
    }
    function onTouchEnd() {
      touchStarted = false
      flushDraftToState()
      setIsDragging(false)
    }

    window.addEventListener('mousemove', onMouseMove, { passive: false })
    window.addEventListener('mouseup', onMouseUp)
    window.addEventListener('touchmove', onTouchMove, { passive: false })
    window.addEventListener('touchend', onTouchEnd)
    window.addEventListener('touchcancel', onTouchEnd)
    return () => {
      isDraggingRef.current = false
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('touchend', onTouchEnd)
      window.removeEventListener('touchcancel', onTouchEnd)
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDragging])

  /** Sincroniza draftRef → React state. Solo llamar al terminar la interacción. */
  function flushDraftToState() {
    setT(draftRef.current)
  }

  function startDrag() {
    if (!editing) return
    // Garantizamos que el draft refleje el state actual antes de empezar.
    draftRef.current = t
    setIsDragging(true)
  }

  function onImgMouseDown(e: React.MouseEvent) {
    if (!editing) return
    e.preventDefault()
    e.stopPropagation()
    startDrag()
  }
  function onImgTouchStart(e: React.TouchEvent) {
    if (!editing) return
    if (!e.touches[0]) return
    startDrag()
  }

  // ─── Resize (handles de esquina) ─────────────────────────────────────────
  function onCornerMouseDown(e: React.MouseEvent, corner: 'nw' | 'ne' | 'sw' | 'se') {
    if (!editing) return
    e.preventDefault()
    e.stopPropagation()
    isResizingRef.current = {
      corner,
      startScale: t.scale,
      startMouseX: e.clientX,
      startMouseY: e.clientY,
    }
    draftRef.current = t

    function onMove(ev: MouseEvent) {
      const r = isResizingRef.current
      const wrap = wrapperRef.current
      if (!r || !wrap) return
      const rect = wrap.getBoundingClientRect()
      const dx = ev.clientX - r.startMouseX
      const dy = ev.clientY - r.startMouseY
      const outward =
        r.corner === 'nw' ? -((dx + dy) / 2) :
        r.corner === 'ne' ?  (dx - dy) / 2  :
        r.corner === 'sw' ? -(dx - dy) / 2  :
                             (dx + dy) / 2
      const diag = Math.sqrt(rect.width ** 2 + rect.height ** 2)
      const deltaScale = (outward / diag) * 4
      const next = clamp(r.startScale + deltaScale, MIN_SCALE, MAX_SCALE)
      // Re-clamp position cuando baja la escala (sino se quedaría fuera del límite).
      const limit = Math.max(0, 50 * (next - 1))
      draftRef.current = {
        scale: next,
        positionX: clamp(draftRef.current.positionX, -limit, limit),
        positionY: clamp(draftRef.current.positionY, -limit, limit),
      }
      schedulePaint()
    }
    function onUp() {
      isResizingRef.current = null
      flushDraftToState()
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  // ─── Click handlers ──────────────────────────────────────────────────────
  function onWrapperClick(e: React.MouseEvent) {
    e.stopPropagation()
    if (!selected && !editing) setSelected(true)
  }
  function onWrapperDoubleClick(e: React.MouseEvent) {
    e.stopPropagation()
    e.preventDefault()
    setEditing(true)
    setSelected(true)
  }

  function reset() {
    const r: ImageTransform = { scale: 1, positionX: 0, positionY: 0 }
    draftRef.current = r
    setT(r)
    onCommit(r)
    paintFromDraft()
  }

  const borderCls = editing
    ? 'outline-2 outline-dashed outline-salvaje-deep outline-offset-2'
    : selected
      ? 'outline-2 outline-solid outline-status-blue outline-offset-2'
      : 'outline-1 outline-transparent hover:outline-neutral-300 hover:outline-solid outline-offset-2'

  const wrapperClass =
    mode === 'fill'
      ? `group absolute inset-0 overflow-hidden outline ${borderCls}`
      : `group relative w-full overflow-hidden outline ${aspectClass} ${borderCls}`

  return (
    <div
      ref={wrapperRef}
      onClick={onWrapperClick}
      onDoubleClick={onWrapperDoubleClick}
      className={wrapperClass}
      title={editing ? 'Modo edición — arrastra para encuadrar · esquinas para zoom · Esc para salir' : 'Doble click para editar el encuadre'}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={imgRef}
        src={src}
        alt=""
        draggable={false}
        onMouseDown={onImgMouseDown}
        onTouchStart={onImgTouchStart}
        className="absolute inset-0 block h-full w-full select-none object-cover"
        style={{
          // GPU-accelerated transform — el navegador promueve a su propia
          // capa con `will-change: transform` y compositea sin repaint.
          transform: `translate(${t.positionX}%, ${t.positionY}%) scale(${t.scale})`,
          transformOrigin: 'center center',
          willChange: 'transform',
          // Sin transition durante drag/resize: la pintura es manual a 60fps
          // vía rAF y cualquier transition CSS añadiría un retraso visible.
          transition: isDragging || isResizingRef.current ? 'none' : 'transform 80ms ease-out',
          cursor: editing ? (isDragging ? 'grabbing' : 'grab') : 'default',
          userSelect: 'none',
          WebkitUserSelect: 'none',
          touchAction: editing ? 'none' : 'auto',
          // Backface visibility hidden + 3d translate forzaría capa GPU si
          // el navegador no respeta will-change (Safari mobile).
          backfaceVisibility: 'hidden',
        } as React.CSSProperties}
      />

      {/* Handles de esquina (modo edición) */}
      {editing && (
        <>
          <CornerHandle corner="nw" onMouseDown={(e) => onCornerMouseDown(e, 'nw')} />
          <CornerHandle corner="ne" onMouseDown={(e) => onCornerMouseDown(e, 'ne')} />
          <CornerHandle corner="sw" onMouseDown={(e) => onCornerMouseDown(e, 'sw')} />
          <CornerHandle corner="se" onMouseDown={(e) => onCornerMouseDown(e, 'se')} />
          {/* HUD */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute right-2 top-2 z-10 flex items-center gap-1 rounded-full bg-black/70 px-2 py-1 text-[11px] font-bold text-white shadow"
          >
            <span className="font-mono">{t.scale.toFixed(2)}×</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                reset()
              }}
              className="ml-1 rounded px-1.5 py-0.5 text-[10px] font-bold text-white/80 hover:bg-white/10"
              title="Restablecer encuadre"
            >
              ↺
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                commitAndExit()
              }}
              className="rounded bg-salvaje-deep px-2 py-0.5 text-[10px] font-bold text-cream hover:bg-salvaje-mid"
              title="Aplicar (Esc)"
            >
              ✓ Listo
            </button>
          </div>
          <div
            onClick={(e) => e.stopPropagation()}
            className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-white/80"
          >
            {t.scale <= 1.001
              ? 'Aumenta el zoom para mover · esquinas para zoom · Esc para aplicar'
              : 'Arrastra para encuadrar · esquinas para zoom · Esc / clic fuera para aplicar'}
          </div>
        </>
      )}
    </div>
  )
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function CornerHandle({
  corner,
  onMouseDown,
}: {
  corner: 'nw' | 'ne' | 'sw' | 'se'
  onMouseDown: (e: React.MouseEvent) => void
}) {
  const pos = {
    nw: 'top-0 left-0 -translate-x-1/2 -translate-y-1/2',
    ne: 'top-0 right-0 translate-x-1/2 -translate-y-1/2',
    sw: 'bottom-0 left-0 -translate-x-1/2 translate-y-1/2',
    se: 'bottom-0 right-0 translate-x-1/2 translate-y-1/2',
  }[corner]
  const cursor = corner === 'nw' || corner === 'se' ? 'cursor-nwse-resize' : 'cursor-nesw-resize'
  return (
    <span
      onMouseDown={onMouseDown}
      onClick={(e) => e.stopPropagation()}
      className={`absolute z-10 h-3.5 w-3.5 rounded-full border-2 border-salvaje-deep bg-white shadow ${cursor} ${pos}`}
      role="presentation"
    />
  )
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v))
}

/** Re-aplica el límite de pan según el scale actual. */
function clampToScale(t: ImageTransform): ImageTransform {
  const scale = clamp(t.scale, MIN_SCALE, MAX_SCALE)
  const limit = Math.max(0, 50 * (scale - 1))
  return {
    scale,
    positionX: clamp(t.positionX, -limit, limit),
    positionY: clamp(t.positionY, -limit, limit),
  }
}
