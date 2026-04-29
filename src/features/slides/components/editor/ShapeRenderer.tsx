'use client'

import type { ExtraElement } from '../../types'

/**
 * Renderiza una forma SVG dentro del bounding box (w × h) del extra.
 * Soporta 4 tipos:
 *   - rect    → rectángulo con borderRadius opcional
 *   - circle  → elipse que llena el box
 *   - line    → línea horizontal de izq a der (resize cambia largo)
 *   - arrow   → línea con punta de flecha al final
 *
 * Stroke y fill se controlan por overrides: `fillColor`, `strokeColor`,
 * `strokeWidth`. Si fillColor es vacío → no fill (solo stroke).
 */
export function ShapeRenderer({ ex }: { ex: ExtraElement }) {
  const fill = ex.fillColor ?? '#7A1F2B'
  const stroke = ex.strokeColor ?? 'transparent'
  const strokeWidth = ex.strokeWidth ?? 0
  const radius = ex.cornerRadius ?? 0

  const w = ex.w
  const h = ex.h

  if (ex.shapeKind === 'rect') {
    return (
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${w} ${h}`}
        preserveAspectRatio="none"
        style={{ display: 'block', pointerEvents: 'none' }}
      >
        <rect
          x={strokeWidth / 2}
          y={strokeWidth / 2}
          width={Math.max(0, w - strokeWidth)}
          height={Math.max(0, h - strokeWidth)}
          rx={radius}
          ry={radius}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
        />
      </svg>
    )
  }

  if (ex.shapeKind === 'circle') {
    return (
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${w} ${h}`}
        preserveAspectRatio="none"
        style={{ display: 'block', pointerEvents: 'none' }}
      >
        <ellipse
          cx={w / 2}
          cy={h / 2}
          rx={Math.max(0, w / 2 - strokeWidth / 2)}
          ry={Math.max(0, h / 2 - strokeWidth / 2)}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
        />
      </svg>
    )
  }

  if (ex.shapeKind === 'line') {
    const sw = strokeWidth || 4
    return (
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${w} ${h}`}
        preserveAspectRatio="none"
        style={{ display: 'block', pointerEvents: 'none' }}
      >
        <line
          x1={0}
          y1={h / 2}
          x2={w}
          y2={h / 2}
          stroke={stroke === 'transparent' ? fill : stroke}
          strokeWidth={sw}
          strokeLinecap="round"
        />
      </svg>
    )
  }

  if (ex.shapeKind === 'star') {
    // Estrella de 5 puntas — geometría calculada del centro
    const cx = w / 2
    const cy = h / 2
    const rOuter = Math.min(w, h) / 2 - strokeWidth / 2
    const rInner = rOuter * 0.4
    const points: string[] = []
    for (let i = 0; i < 10; i++) {
      const angle = (Math.PI / 5) * i - Math.PI / 2 // empezar arriba
      const r = i % 2 === 0 ? rOuter : rInner
      points.push(`${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`)
    }
    return (
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${w} ${h}`}
        preserveAspectRatio="none"
        style={{ display: 'block', pointerEvents: 'none' }}
      >
        <polygon
          points={points.join(' ')}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
        />
      </svg>
    )
  }

  // arrow
  const sw = strokeWidth || 4
  const headSize = Math.min(20, h / 2)
  return (
    <svg
      width="100%"
      height="100%"
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      style={{ display: 'block', pointerEvents: 'none' }}
    >
      <line
        x1={0}
        y1={h / 2}
        x2={Math.max(0, w - headSize)}
        y2={h / 2}
        stroke={stroke === 'transparent' ? fill : stroke}
        strokeWidth={sw}
        strokeLinecap="round"
      />
      <polygon
        points={`${w},${h / 2} ${Math.max(0, w - headSize)},${
          h / 2 - headSize / 2
        } ${Math.max(0, w - headSize)},${h / 2 + headSize / 2}`}
        fill={stroke === 'transparent' ? fill : stroke}
      />
    </svg>
  )
}
