'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * Icono "i" con tooltip que se abre al hover (desktop) o al click
 * (móvil / accesible). Cierra al click fuera o al pulsar Escape.
 *
 * Reemplaza al hint visible por defecto que aparecía bajo cada campo
 * del onboarding y de /mi-lanzamiento — el copy queda accesible pero
 * no satura el UI.
 *
 * Uso típico:
 *   <label>
 *     <span>Promesa del evento</span>
 *     <InfoTooltip>Esto es lo que se llevará el asistente…</InfoTooltip>
 *   </label>
 */
export function InfoTooltip({
  children,
  size = 14,
  placement = 'right',
}: {
  /** Texto/ReactNode que se muestra dentro del tooltip. */
  children: React.ReactNode
  /** Tamaño del icono. */
  size?: number
  /** Lado preferido del popover. */
  placement?: 'right' | 'left' | 'top' | 'bottom'
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLSpanElement | null>(null)

  // Cerrar al click fuera o al pulsar Escape
  useEffect(() => {
    if (!open) return
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  // Posicionamiento del popover (CSS relativo al span)
  const popoverPos: React.CSSProperties =
    placement === 'right'
      ? { left: 'calc(100% + 10px)', top: '50%', transform: 'translateY(-50%)' }
      : placement === 'left'
        ? { right: 'calc(100% + 10px)', top: '50%', transform: 'translateY(-50%)' }
        : placement === 'top'
          ? { left: '50%', bottom: 'calc(100% + 10px)', transform: 'translateX(-50%)' }
          : { left: '50%', top: 'calc(100% + 10px)', transform: 'translateX(-50%)' }

  return (
    <span
      ref={ref}
      className="info-tip"
      style={{
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        verticalAlign: 'middle',
      }}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-label="Más información"
        aria-expanded={open}
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          setOpen((v) => !v)
        }}
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          background: '#FFFFFF',
          border: '1px solid rgba(36, 75, 75,0.35)',
          color: '#244B4B',
          fontFamily: "'Playfair Display', Georgia, serif",
          fontStyle: 'italic',
          fontWeight: 700,
          fontSize: Math.round(size * 0.65),
          lineHeight: 1,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'help',
          padding: 0,
          transition: 'background-color 0.15s ease, color 0.15s ease',
        }}
        onMouseDown={(e) => e.preventDefault()}
      >
        i
      </button>
      {open && (
        <span
          role="tooltip"
          style={{
            position: 'absolute',
            ...popoverPos,
            zIndex: 50,
            backgroundColor: '#2A1F1B',
            color: '#F0EBE1',
            padding: '10px 12px',
            borderRadius: '8px',
            fontFamily: "'Inter', system-ui, sans-serif",
            fontSize: '12px',
            fontWeight: 400,
            lineHeight: 1.5,
            maxWidth: '280px',
            minWidth: '160px',
            width: 'max-content',
            boxShadow:
              '0 18px 40px -16px rgba(0,0,0,0.45), 0 6px 14px -8px rgba(0,0,0,0.30)',
            pointerEvents: 'none',
          }}
        >
          {children}
        </span>
      )}
    </span>
  )
}
