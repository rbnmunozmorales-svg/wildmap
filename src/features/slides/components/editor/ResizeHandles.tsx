'use client'

import type React from 'react'

/**
 * 8 handles de redimensionado en el bounding box del elemento
 * seleccionado (4 esquinas + 4 puntos medios), estilo Canva.
 *
 * Comportamiento:
 *   · Esquinas (tl/tr/bl/br): por defecto MANTIENEN proporción
 *   · Puntos medios (t/r/b/l): por defecto resize libre (un solo eje)
 *   · Shift: fuerza mantener proporción en cualquier handle
 *
 * Coordenadas en sistema 1280×720; el caller pasa el `scale` actual
 * (canvas/screen) para convertir delta de pantalla a delta canvas.
 */

export type Handle =
  | 'tl' | 'tr' | 'bl' | 'br' // esquinas
  | 't' | 'r' | 'b' | 'l'     // medios

interface Props {
  pos: { x: number; y: number; w: number; h: number }
  scale: number
  minSize?: number
  /** Por defecto las esquinas locks aspect. Pásalo a false para
   *  elementos donde resize libre tiene más sentido (text). */
  lockCornersByDefault?: boolean
  onResize: (next: { x: number; y: number; w: number; h: number }) => void
  onResizeEnd: (next: { x: number; y: number; w: number; h: number }) => void
}

export function ResizeHandles({
  pos,
  scale,
  minSize = 20,
  lockCornersByDefault = true,
  onResize,
  onResizeEnd,
}: Props) {
  function startResize(handle: Handle, e: React.PointerEvent) {
    e.preventDefault()
    e.stopPropagation()

    const startSx = e.clientX
    const startSy = e.clientY
    const start = { ...pos }
    const aspect = start.w / Math.max(1, start.h)
    const isCorner = handle === 'tl' || handle === 'tr' || handle === 'bl' || handle === 'br'

    function compute(ev: PointerEvent) {
      const dx = (ev.clientX - startSx) / scale
      const dy = (ev.clientY - startSy) / scale
      // Lock = (corner por defecto si lockCornersByDefault) || shift
      const lockAspect = ev.shiftKey || (isCorner && lockCornersByDefault)
      return applyHandleDelta(start, handle, dx, dy, minSize, lockAspect, aspect)
    }

    function move(ev: PointerEvent) {
      onResize(compute(ev))
    }
    function up(ev: PointerEvent) {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      onResizeEnd(compute(ev))
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }

  // Tamaño visual del handle (en unidades canvas — el padre ya está escalado)
  const SIZE = 14

  function handleStyle(handle: Handle): React.CSSProperties {
    const base: React.CSSProperties = {
      position: 'absolute',
      width: SIZE,
      height: SIZE,
      background: '#FFFFFF',
      border: '2px solid #6B7280',
      borderRadius: 3,
      boxSizing: 'border-box',
      zIndex: 30,
    }
    switch (handle) {
      case 'tl': return { ...base, left: -SIZE / 2, top: -SIZE / 2, cursor: 'nwse-resize' }
      case 'tr': return { ...base, right: -SIZE / 2, top: -SIZE / 2, cursor: 'nesw-resize' }
      case 'bl': return { ...base, left: -SIZE / 2, bottom: -SIZE / 2, cursor: 'nesw-resize' }
      case 'br': return { ...base, right: -SIZE / 2, bottom: -SIZE / 2, cursor: 'nwse-resize' }
      case 't':  return { ...base, left: '50%', top: -SIZE / 2, marginLeft: -SIZE / 2, cursor: 'ns-resize' }
      case 'b':  return { ...base, left: '50%', bottom: -SIZE / 2, marginLeft: -SIZE / 2, cursor: 'ns-resize' }
      case 'l':  return { ...base, top: '50%', left: -SIZE / 2, marginTop: -SIZE / 2, cursor: 'ew-resize' }
      case 'r':  return { ...base, top: '50%', right: -SIZE / 2, marginTop: -SIZE / 2, cursor: 'ew-resize' }
    }
  }

  const handles: Handle[] = ['tl', 'tr', 'bl', 'br', 't', 'r', 'b', 'l']

  return (
    <>
      {handles.map((h) => (
        <div
          key={h}
          onPointerDown={(e) => startResize(h, e)}
          title="Redimensionar (Shift = mantener proporción)"
          style={handleStyle(h)}
        />
      ))}
    </>
  )
}

function applyHandleDelta(
  start: { x: number; y: number; w: number; h: number },
  handle: Handle,
  dx: number,
  dy: number,
  minSize: number,
  lockAspect: boolean,
  aspect: number
): { x: number; y: number; w: number; h: number } {
  let { x, y, w, h } = start

  // Cálculo libre primero, luego enforce aspect si lock
  if (handle === 'br') {
    w = Math.max(minSize, start.w + dx)
    h = Math.max(minSize, start.h + dy)
  } else if (handle === 'tr') {
    w = Math.max(minSize, start.w + dx)
    const newH = Math.max(minSize, start.h - dy)
    y = start.y + (start.h - newH)
    h = newH
  } else if (handle === 'bl') {
    const newW = Math.max(minSize, start.w - dx)
    x = start.x + (start.w - newW)
    w = newW
    h = Math.max(minSize, start.h + dy)
  } else if (handle === 'tl') {
    const newW = Math.max(minSize, start.w - dx)
    const newH = Math.max(minSize, start.h - dy)
    x = start.x + (start.w - newW)
    y = start.y + (start.h - newH)
    w = newW
    h = newH
  } else if (handle === 't') {
    const newH = Math.max(minSize, start.h - dy)
    y = start.y + (start.h - newH)
    h = newH
  } else if (handle === 'b') {
    h = Math.max(minSize, start.h + dy)
  } else if (handle === 'l') {
    const newW = Math.max(minSize, start.w - dx)
    x = start.x + (start.w - newW)
    w = newW
  } else if (handle === 'r') {
    w = Math.max(minSize, start.w + dx)
  }

  // Lock aspect: ajusta la dimensión "secundaria" para mantener ratio
  if (lockAspect) {
    if (handle === 't' || handle === 'b') {
      // Vertical drag → ajusta w basado en h
      const newW = h * aspect
      // Mantener el centro horizontal
      x = start.x + (start.w - newW) / 2
      w = newW
    } else if (handle === 'l' || handle === 'r') {
      // Horizontal drag → ajusta h basado en w
      const newH = w / aspect
      y = start.y + (start.h - newH) / 2
      h = newH
    } else {
      // Esquinas: usar el delta dominante para escalar uniforme
      // Comparar cuánto creció cada eje respecto al inicial
      const wRatio = w / start.w
      const hRatio = h / start.h
      const ratio = Math.abs(wRatio - 1) > Math.abs(hRatio - 1) ? wRatio : hRatio
      const newW = Math.max(minSize, start.w * ratio)
      const newH = Math.max(minSize, start.h * ratio)
      // Anclar en la esquina opuesta
      if (handle === 'br') {
        x = start.x
        y = start.y
      } else if (handle === 'tr') {
        x = start.x
        y = start.y + (start.h - newH)
      } else if (handle === 'bl') {
        x = start.x + (start.w - newW)
        y = start.y
      } else if (handle === 'tl') {
        x = start.x + (start.w - newW)
        y = start.y + (start.h - newH)
      }
      w = newW
      h = newH
    }
  }

  return { x, y, w, h }
}
