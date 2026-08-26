'use client'

import type { Decoration, ResolvedTheme } from '../../themes'

/**
 * Renderiza TODAS las decoraciones del tema como overlay absoluto sobre
 * la slide. Los handlers (drag, click) no se ven afectados porque las
 * decoraciones llevan `pointer-events: none`.
 *
 * Coordenadas en sistema 1280×720 (mismo que el SlideCanvas).
 *
 * `slideTitle` y `slidePosition` son opcionales — algunas decoraciones
 * los necesitan (numberBadge, footerBar con info de proyecto).
 */

interface Props {
  theme: ResolvedTheme
  /** Posición/número del slide para decoraciones tipo "numberBadge". */
  slidePosition?: number
  /** Total de slides — útil para footer "01 / 24". */
  slideTotal?: number
  /** Nombre del proyecto/marca — usado en verticalText, footerBar. */
  projectName?: string
  /** Logo URL del usuario — usado por la decoración logoCorner. */
  logoUrl?: string | null
  /** Texto base para giant background text. */
  slideTitle?: string
}

export function ThemeDecorations({
  theme,
  slidePosition,
  slideTotal,
  projectName,
  logoUrl,
  slideTitle,
}: Props) {
  return (
    <div
      className="pointer-events-none absolute inset-0"
      style={{ zIndex: 4 }} // por encima del contenido pero por debajo de la accent line (5)
      aria-hidden
    >
      {theme.base.decorations.map((dec, i) => (
        <DecorationRenderer
          key={`${dec.kind}-${i}`}
          decoration={dec}
          theme={theme}
          slidePosition={slidePosition}
          slideTotal={slideTotal}
          projectName={projectName}
          logoUrl={logoUrl}
          slideTitle={slideTitle}
        />
      ))}
    </div>
  )
}

function DecorationRenderer({
  decoration,
  theme,
  slidePosition,
  slideTotal,
  projectName,
  logoUrl,
  slideTitle,
}: {
  decoration: Decoration
  theme: ResolvedTheme
  slidePosition?: number
  slideTotal?: number
  projectName?: string
  logoUrl?: string | null
  slideTitle?: string
}) {
  const { colors } = theme

  // Helpers de posicionamiento por esquina
  const corner = (pos: 'tl' | 'tr' | 'bl' | 'br'): React.CSSProperties => {
    const offset = 48
    switch (pos) {
      case 'tl': return { top: offset, left: offset }
      case 'tr': return { top: offset, right: offset }
      case 'bl': return { bottom: offset, left: offset }
      case 'br': return { bottom: offset, right: offset }
    }
  }

  switch (decoration.kind) {
    case 'asterisk': {
      const size = decoration.size ?? 36
      return (
        <span
          style={{
            position: 'absolute',
            ...corner(decoration.position),
            fontSize: size,
            lineHeight: 1,
            color: colors.accent,
            fontFamily: 'Georgia, serif',
          }}
        >
          {decoration.symbol ?? '✦'}
        </span>
      )
    }

    case 'verticalText': {
      const text = projectName ?? 'BRAND'
      const isLeft = decoration.side === 'left'
      return (
        <span
          style={{
            position: 'absolute',
            [isLeft ? 'left' : 'right']: 32,
            top: '50%',
            transform: `translateY(-50%) rotate(${isLeft ? -90 : 90}deg)`,
            transformOrigin: isLeft ? 'left center' : 'right center',
            fontSize: 13,
            letterSpacing: decoration.tracking ?? '0.4em',
            textTransform: 'uppercase',
            color: colors.textMuted,
            whiteSpace: 'nowrap',
            fontWeight: 600,
          }}
        >
          {text}
        </span>
      )
    }

    case 'giantBgText': {
      const text = (slideTitle ?? 'ABOUT').toUpperCase()
      const opacity = decoration.opacity ?? 0.08
      const weight = decoration.weight ?? 900
      return (
        <span
          style={{
            position: 'absolute',
            left: 80,
            top: '50%',
            transform: 'translateY(-50%)',
            fontSize: 320,
            fontWeight: weight,
            color: colors.text,
            opacity,
            letterSpacing: '-0.04em',
            lineHeight: 0.85,
            whiteSpace: 'nowrap',
            // Limitar al ancho del canvas para que no overflow
            maxWidth: 1100,
            overflow: 'hidden',
          }}
        >
          {text}
        </span>
      )
    }

    case 'arc': {
      const size = decoration.size === 'lg' ? 600 : decoration.size === 'md' ? 400 : 280
      const stroke = decoration.stroke ?? 1
      const half = size / 2
      // El arco asoma fuera del canvas (sólo se ve un cuarto)
      const cssCorner = corner(decoration.corner)
      return (
        <svg
          style={{
            position: 'absolute',
            ...cssCorner,
            width: size,
            height: size,
            transform:
              decoration.corner === 'tl' ? 'translate(-50%, -50%)' :
              decoration.corner === 'tr' ? 'translate(50%, -50%)' :
              decoration.corner === 'bl' ? 'translate(-50%, 50%)' :
              'translate(50%, 50%)',
          }}
          viewBox={`0 0 ${size} ${size}`}
        >
          <circle
            cx={half}
            cy={half}
            r={half - stroke}
            fill="none"
            stroke={colors.text}
            strokeWidth={stroke}
            opacity={0.5}
          />
        </svg>
      )
    }

    case 'numberBadge': {
      const num = String(slidePosition ?? 1).padStart(2, '0')
      const size = decoration.size ?? 96
      return (
        <span
          style={{
            position: 'absolute',
            ...corner(decoration.position),
            fontSize: size,
            fontWeight: 900,
            color: colors.accent,
            lineHeight: 0.9,
            fontFamily: 'Anton, Inter, sans-serif',
          }}
        >
          {num}
        </span>
      )
    }

    case 'footerBar': {
      const h = decoration.height ?? 50
      const lineCol = decoration.lineColor === 'text' ? colors.text : colors.accent
      return (
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: h,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 56px',
            borderTop: `1px solid ${lineCol}`,
          }}
        >
          <span
            style={{
              fontSize: 13,
              color: colors.textMuted,
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
              fontWeight: 600,
            }}
          >
            {projectName ?? 'Emprendimiento Salvaje'}
          </span>
          {slidePosition !== undefined && (
            <span
              style={{
                fontSize: 13,
                color: colors.textMuted,
                fontFamily: 'monospace',
                fontWeight: 700,
              }}
            >
              {String(slidePosition).padStart(2, '0')}
              {slideTotal ? ` / ${String(slideTotal).padStart(2, '0')}` : ''}
            </span>
          )}
        </div>
      )
    }

    case 'sideBar': {
      const widthPx = ((decoration.widthPct ?? 8) / 100) * 1280
      const isLeft = decoration.side === 'left'
      return (
        <div
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            [isLeft ? 'left' : 'right']: 0,
            width: widthPx,
            background: colors.accent2,
          }}
        >
          {decoration.verticalText && (
            <span
              style={{
                position: 'absolute',
                left: '50%',
                top: '50%',
                transform: `translate(-50%, -50%) rotate(${isLeft ? -90 : 90}deg)`,
                color: '#FFFFFF',
                fontSize: 14,
                letterSpacing: '0.3em',
                textTransform: 'uppercase',
                fontWeight: 700,
                whiteSpace: 'nowrap',
              }}
            >
              {decoration.verticalText}
            </span>
          )}
        </div>
      )
    }

    case 'accentLine': {
      const w = decoration.width ?? 80
      const t = decoration.thickness ?? 3
      // 'under-title' lo dibuja el propio layout; aquí solo top/bottom.
      if (decoration.place === 'under-title') return null
      return (
        <span
          style={{
            position: 'absolute',
            [decoration.place === 'top' ? 'top' : 'bottom']: 56,
            left: 56,
            width: w,
            height: t,
            background: colors.accent,
          }}
        />
      )
    }

    case 'logoCorner': {
      if (!logoUrl) return null
      const max = decoration.maxWidth ?? 120
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logoUrl}
          alt=""
          style={{
            position: 'absolute',
            ...corner(decoration.position),
            maxWidth: max,
            maxHeight: max,
            objectFit: 'contain',
            opacity: decoration.opacity ?? 1,
          }}
        />
      )
    }

    default:
      return null
  }
}
