'use client'

import { useEffect, useRef, useState } from 'react'
import type { Spacing } from './schema'

type Side = 'top' | 'right' | 'bottom' | 'left'

interface Props {
  /** Padding actual (legacy padding_y/padding_x soportado vía resolveCurrent). */
  padding: Spacing | undefined
  /** Llamado al soltar el drag con la nueva spacing completa. */
  onChange: (next: Spacing) => void
  /** Solo visibles cuando el nodo está seleccionado. */
  visible: boolean
  /** Color del overlay visual durante el drag (tinte salvaje por defecto). */
  tint?: string
}

/**
 * Handles visuales para editar padding 4 lados arrastrando.
 *
 * UX:
 *   - 4 tiras absolutas pegadas al borde interior (10px de grosor cada una).
 *   - Solo visibles al hover sobre el nodo seleccionado o durante el drag.
 *   - Top/Bottom: drag vertical · Left/Right: drag horizontal.
 *   - Drag hacia el centro = MÁS padding · hacia fuera = MENOS.
 *   - Tooltip con el valor en px durante el drag.
 *   - Mientras se arrastra, mostramos un overlay tintado del área de padding.
 */
export function SpacingHandles({ padding, onChange, visible, tint = 'rgba(36, 75, 75,0.12)' }: Props) {
  const [dragSide, setDragSide] = useState<Side | null>(null)
  const [tooltip, setTooltip] = useState<{ side: Side; value: number; x: number; y: number } | null>(null)
  const startRef = useRef<{ value: number; x: number; y: number } | null>(null)
  // Mantenemos una copia local del padding para feedback visual instantáneo
  // sin depender del re-render del padre.
  const liveRef = useRef<Spacing>(padding ?? {})

  useEffect(() => {
    liveRef.current = padding ?? {}
  }, [padding])

  function startDrag(side: Side) {
    return (e: React.MouseEvent) => {
      e.preventDefault()
      e.stopPropagation()
      const current = parseInt(liveRef.current?.[side] ?? '0', 10) || 0
      startRef.current = { value: current, x: e.clientX, y: e.clientY }
      setDragSide(side)
      setTooltip({ side, value: current, x: e.clientX, y: e.clientY })

      function onMove(ev: MouseEvent) {
        if (!startRef.current) return
        const dx = ev.clientX - startRef.current.x
        const dy = ev.clientY - startRef.current.y
        // Side semantics:
        //   top:    drag DOWN (dy>0) → más padding top
        //   bottom: drag UP   (dy<0) → más padding bottom
        //   left:   drag RIGHT (dx>0) → más padding left
        //   right:  drag LEFT  (dx<0) → más padding right
        let delta = 0
        if (side === 'top') delta = dy
        else if (side === 'bottom') delta = -dy
        else if (side === 'left') delta = dx
        else if (side === 'right') delta = -dx
        const next = Math.max(0, Math.round(startRef.current.value + delta))
        const nextSpacing: Spacing = { ...liveRef.current, [side]: String(next) }
        liveRef.current = nextSpacing
        // Aplicamos instantáneamente para feedback en directo
        onChange(nextSpacing)
        setTooltip({ side, value: next, x: ev.clientX, y: ev.clientY })
      }

      function onUp() {
        document.removeEventListener('mousemove', onMove)
        document.removeEventListener('mouseup', onUp)
        startRef.current = null
        setDragSide(null)
        setTooltip(null)
      }

      document.addEventListener('mousemove', onMove)
      document.addEventListener('mouseup', onUp)
    }
  }

  if (!visible && !dragSide) return null

  const baseStrip = `absolute pointer-events-auto z-30 transition-colors`
  const stripActive = 'bg-salvaje-deep/40'
  const stripIdle = 'bg-transparent hover:bg-salvaje-deep/20'

  return (
    <>
      {/* Top */}
      <div
        onMouseDown={startDrag('top')}
        className={`${baseStrip} left-0 right-0 top-0 h-2.5 cursor-ns-resize ${dragSide === 'top' ? stripActive : stripIdle}`}
        title="Arrastra para cambiar padding superior"
      />
      {/* Bottom */}
      <div
        onMouseDown={startDrag('bottom')}
        className={`${baseStrip} bottom-0 left-0 right-0 h-2.5 cursor-ns-resize ${dragSide === 'bottom' ? stripActive : stripIdle}`}
        title="Arrastra para cambiar padding inferior"
      />
      {/* Left */}
      <div
        onMouseDown={startDrag('left')}
        className={`${baseStrip} bottom-0 left-0 top-0 w-2.5 cursor-ew-resize ${dragSide === 'left' ? stripActive : stripIdle}`}
        title="Arrastra para cambiar padding izquierdo"
      />
      {/* Right */}
      <div
        onMouseDown={startDrag('right')}
        className={`${baseStrip} bottom-0 right-0 top-0 w-2.5 cursor-ew-resize ${dragSide === 'right' ? stripActive : stripIdle}`}
        title="Arrastra para cambiar padding derecho"
      />

      {/* Overlay del área de padding durante el drag */}
      {dragSide && (
        <div
          className="pointer-events-none absolute inset-0 z-20 rounded"
          style={{ boxShadow: `inset 0 0 0 ${tooltipPaddingValue(dragSide, liveRef.current)}px ${tint}` }}
        />
      )}

      {/* Tooltip con el valor numérico */}
      {tooltip && (
        <div
          className="pointer-events-none fixed z-50 rounded-md bg-salvaje-deep px-2 py-1 text-[11px] font-bold text-cream shadow-md"
          style={{ left: tooltip.x + 12, top: tooltip.y + 12 }}
        >
          {labelFor(tooltip.side)}: {tooltip.value}px
        </div>
      )}
    </>
  )
}

function tooltipPaddingValue(side: Side, p: Spacing): number {
  return parseInt(p[side] ?? '0', 10) || 0
}

function labelFor(side: Side): string {
  return { top: '↑ Padding sup', bottom: '↓ Padding inf', left: '← Padding izq', right: '→ Padding der' }[side]
}
