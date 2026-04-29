'use client'

import type React from 'react'

/**
 * 4 handles cuadrados en las esquinas del elemento seleccionado, estilo
 * Canva. Cada handle dispara un drag que recalcula w/h (y a veces x/y
 * para esquinas top/left).
 *
 * Coordenadas en sistema 1280×720; el caller pasa el `scale` actual
 * (stage CSS width / 1280) para convertir delta de pantalla a delta
 * canvas.
 */

export type Corner = 'tl' | 'tr' | 'bl' | 'br'

interface Props {
  /** Posición y tamaño actual del elemento (en sistema canvas). */
  pos: { x: number; y: number; w: number; h: number }
  /** Factor canvas/pantalla — 1280 / stageRect.width. */
  scale: number
  /** Tamaño mínimo del elemento (px en canvas). Default 24. */
  minSize?: number
  /** Llamado en cada movimiento (live update local). */
  onResize: (next: { x: number; y: number; w: number; h: number }) => void
  /** Llamado al soltar — el caller persiste vía queuePatch immediate. */
  onResizeEnd: (next: { x: number; y: number; w: number; h: number }) => void
}

export function ResizeHandles({
  pos,
  scale,
  minSize = 24,
  onResize,
  onResizeEnd,
}: Props) {
  function startResize(corner: Corner, e: React.PointerEvent) {
    e.preventDefault()
    e.stopPropagation()

    const startSx = e.clientX
    const startSy = e.clientY
    const start = { ...pos }

    function move(ev: PointerEvent) {
      const dx = (ev.clientX - startSx) / scale
      const dy = (ev.clientY - startSy) / scale
      const next = applyCornerDelta(start, corner, dx, dy, minSize)
      onResize(next)
    }
    function up(ev: PointerEvent) {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      const dx = (ev.clientX - startSx) / scale
      const dy = (ev.clientY - startSy) / scale
      const next = applyCornerDelta(start, corner, dx, dy, minSize)
      onResizeEnd(next)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }

  // Tamaño visible del handle. Coordenadas canvas, NO pantalla — el
  // outer container ya está escalado, así que aquí dimensionamos en
  // unidades canvas.
  const SIZE = 14
  const baseStyle: React.CSSProperties = {
    position: 'absolute',
    width: SIZE,
    height: SIZE,
    background: '#FFFFFF',
    border: '2px solid #1F2937',
    borderRadius: 3,
    boxSizing: 'border-box',
    zIndex: 30,
  }

  return (
    <>
      <div
        onPointerDown={(e) => startResize('tl', e)}
        title="Redimensionar"
        style={{
          ...baseStyle,
          left: -SIZE / 2,
          top: -SIZE / 2,
          cursor: 'nwse-resize',
        }}
      />
      <div
        onPointerDown={(e) => startResize('tr', e)}
        title="Redimensionar"
        style={{
          ...baseStyle,
          right: -SIZE / 2,
          top: -SIZE / 2,
          cursor: 'nesw-resize',
        }}
      />
      <div
        onPointerDown={(e) => startResize('bl', e)}
        title="Redimensionar"
        style={{
          ...baseStyle,
          left: -SIZE / 2,
          bottom: -SIZE / 2,
          cursor: 'nesw-resize',
        }}
      />
      <div
        onPointerDown={(e) => startResize('br', e)}
        title="Redimensionar"
        style={{
          ...baseStyle,
          right: -SIZE / 2,
          bottom: -SIZE / 2,
          cursor: 'nwse-resize',
        }}
      />
    </>
  )
}

function applyCornerDelta(
  start: { x: number; y: number; w: number; h: number },
  corner: Corner,
  dx: number,
  dy: number,
  minSize: number
): { x: number; y: number; w: number; h: number } {
  let { x, y, w, h } = start
  if (corner === 'br') {
    w = Math.max(minSize, start.w + dx)
    h = Math.max(minSize, start.h + dy)
  } else if (corner === 'tr') {
    w = Math.max(minSize, start.w + dx)
    const newH = Math.max(minSize, start.h - dy)
    y = start.y + (start.h - newH)
    h = newH
  } else if (corner === 'bl') {
    const newW = Math.max(minSize, start.w - dx)
    x = start.x + (start.w - newW)
    w = newW
    h = Math.max(minSize, start.h + dy)
  } else {
    // tl
    const newW = Math.max(minSize, start.w - dx)
    const newH = Math.max(minSize, start.h - dy)
    x = start.x + (start.w - newW)
    y = start.y + (start.h - newH)
    w = newW
    h = newH
  }
  return { x, y, w, h }
}
