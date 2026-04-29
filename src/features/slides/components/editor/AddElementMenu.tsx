'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * Menú "+" para añadir elementos a la slide. 4 opciones:
 *   1. Texto    → bloque editable
 *   2. Imagen   → abre ImagePickerModal (upload o búsqueda Unsplash)
 *   3. Forma    → submenú con rect / circle / line / arrow
 *   4. Video    → input para URL de YouTube/Vimeo
 *
 * Cada item tiene icono + label, hover gris, click cierra el menú y
 * dispara el callback correspondiente. preventDefault en mousedown
 * mantiene la slide selección en su estado actual (no pierde focus).
 */

interface Props {
  onAddText: () => void
  onAddImage: () => void
  onAddShape: (shape: 'rect' | 'circle' | 'line' | 'arrow') => void
  onAddVideo: () => void
}

export function AddElementMenu({
  onAddText,
  onAddImage,
  onAddShape,
  onAddVideo,
}: Props) {
  const [open, setOpen] = useState(false)
  const [shapeOpen, setShapeOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  // Cerrar al click fuera. Usamos `mousedown` en lugar de `pointerdown`
  // por compatibilidad universal — Safari < 16 tiene comportamientos
  // sutiles con pointer events, especialmente cuando un elemento dentro
  // del menú llama setPointerCapture. mousedown es soportado idénticamente
  // en todos los browsers desde hace 20 años.
  useEffect(() => {
    if (!open) return
    function onDoc(e: MouseEvent) {
      if (!ref.current) return
      if (!ref.current.contains(e.target as Node)) {
        setOpen(false)
        setShapeOpen(false)
      }
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  function handleAdd(action: () => void) {
    return () => {
      action()
      setOpen(false)
      setShapeOpen(false)
    }
  }

  const preventFocus = (e: React.MouseEvent) => e.preventDefault()

  // Handler explícito del + button. Logueado para diagnóstico en Safari
  // (consola DevTools). Si el log no aparece al click, el botón no
  // está recibiendo el evento — apuntará a un problema de stacking /
  // overflow / pointer-events en CSS (no del JS).
  function handlePlusClick() {
    console.log('[AddElementMenu] + button clicked, opening menu')
    setOpen((s) => !s)
  }

  return (
    <div
      ref={ref}
      className="absolute left-3 top-3 z-30"
      onMouseDown={preventFocus}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onMouseDown={preventFocus}
        onClick={handlePlusClick}
        title="Añadir elemento"
        className={`flex h-10 w-10 items-center justify-center rounded-full text-[20px] font-bold shadow-lg backdrop-blur transition ${
          open
            ? 'bg-garnet text-white'
            : 'border border-white/40 bg-black/60 text-white hover:bg-black/80'
        }`}
      >
        +
      </button>

      {open && (
        <div
          className="absolute left-0 top-12 w-56 rounded-lg border border-neutral-200 bg-white p-1.5"
          style={{ boxShadow: '0 10px 30px rgba(0,0,0,0.15)' }}
        >
          <MenuItem
            icon={<TextIcon />}
            label="Texto"
            sub="Bloque editable"
            onClick={handleAdd(onAddText)}
          />
          <MenuItem
            icon={<ImageIcon />}
            label="Imagen"
            sub="Subir o buscar"
            onClick={handleAdd(onAddImage)}
          />
          {/* Forma con submenú */}
          <div className="relative">
            <MenuItem
              icon={<ShapeIcon />}
              label="Forma"
              sub="Rectángulo, círculo, línea, flecha"
              onClick={() => setShapeOpen((s) => !s)}
              hasArrow
              arrowOpen={shapeOpen}
            />
            {shapeOpen && (
              <div
                className="absolute left-full top-0 ml-1 w-48 rounded-lg border border-neutral-200 bg-white p-1.5"
                style={{ boxShadow: '0 10px 30px rgba(0,0,0,0.15)' }}
              >
                <ShapeMenuItem
                  shape="rect"
                  label="Rectángulo"
                  onClick={handleAdd(() => onAddShape('rect'))}
                />
                <ShapeMenuItem
                  shape="circle"
                  label="Círculo"
                  onClick={handleAdd(() => onAddShape('circle'))}
                />
                <ShapeMenuItem
                  shape="line"
                  label="Línea"
                  onClick={handleAdd(() => onAddShape('line'))}
                />
                <ShapeMenuItem
                  shape="arrow"
                  label="Flecha"
                  onClick={handleAdd(() => onAddShape('arrow'))}
                />
              </div>
            )}
          </div>
          <MenuItem
            icon={<VideoIcon />}
            label="Video"
            sub="YouTube / Vimeo"
            onClick={handleAdd(onAddVideo)}
          />
        </div>
      )}
    </div>
  )
}

function MenuItem({
  icon,
  label,
  sub,
  onClick,
  hasArrow,
  arrowOpen,
}: {
  icon: React.ReactNode
  label: string
  sub?: string
  onClick: () => void
  hasArrow?: boolean
  arrowOpen?: boolean
}) {
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left transition hover:bg-neutral-100"
    >
      <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-md bg-neutral-100 text-neutral-700">
        {icon}
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-[13px] font-bold text-neutral-900">{label}</span>
        {sub && (
          <span className="block truncate text-[10.5px] text-neutral-500">{sub}</span>
        )}
      </span>
      {hasArrow && (
        <span
          className={`text-[10px] text-neutral-400 transition-transform ${
            arrowOpen ? 'rotate-90' : ''
          }`}
        >
          ▶
        </span>
      )}
    </button>
  )
}

function ShapeMenuItem({
  shape,
  label,
  onClick,
}: {
  shape: 'rect' | 'circle' | 'line' | 'arrow'
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left transition hover:bg-neutral-100"
    >
      <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-md bg-neutral-100 text-neutral-700">
        <ShapePreview shape={shape} />
      </span>
      <span className="text-[13px] font-bold text-neutral-900">{label}</span>
    </button>
  )
}

// ─── Iconos ────────────────────────────────────────────────────────

function TextIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
      <path d="M3 3h10v2H9v9H7V5H3V3z" />
    </svg>
  )
}

function ImageIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      aria-hidden
    >
      <rect x="2" y="3" width="12" height="10" rx="1.5" />
      <circle cx="6" cy="7" r="1.2" fill="currentColor" />
      <path d="M2 11l3-3 3 3 2-2 4 4" />
    </svg>
  )
}

function ShapeIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      aria-hidden
    >
      <rect x="1.5" y="1.5" width="7" height="7" rx="1" />
      <circle cx="11" cy="11" r="3.5" />
    </svg>
  )
}

function VideoIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      aria-hidden
    >
      <rect x="1.5" y="3" width="13" height="10" rx="1.5" />
      <path d="M6.5 6L10.5 8L6.5 10V6z" fill="currentColor" />
    </svg>
  )
}

function ShapePreview({ shape }: { shape: 'rect' | 'circle' | 'line' | 'arrow' }) {
  if (shape === 'rect') {
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
        <rect x="2" y="4" width="12" height="8" rx="1" />
      </svg>
    )
  }
  if (shape === 'circle') {
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
        <circle cx="8" cy="8" r="5.5" />
      </svg>
    )
  }
  if (shape === 'line') {
    return (
      <svg
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden
      >
        <line x1="2" y1="8" x2="14" y2="8" />
      </svg>
    )
  }
  // arrow
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden
    >
      <line x1="2" y1="8" x2="13" y2="8" />
      <polyline points="9 4 14 8 9 12" />
    </svg>
  )
}
