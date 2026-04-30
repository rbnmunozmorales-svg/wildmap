'use client'

import type { ResolvedTheme } from '../../themes'

/**
 * Mini-preview de un tema para el grid del selector. Renderiza una
 * "slide en pequeño" con los colores reales del usuario aplicados al
 * tema, mostrando el título mock + decoración representativa.
 *
 * NO usa el SlideCanvas real porque es muy pesado para cards de
 * selector — esto es un mock visual rápido y fiable.
 */
export function ThemePreview({ theme }: { theme: ResolvedTheme }) {
  const { base, colors } = theme
  const titleFont = base.typography.titleFontFamily ?? 'Inter'
  // Carga la fuente Google Fonts del título si la tiene
  const fontLink = base.typography.titleFontFamily
    ? `https://fonts.googleapis.com/css2?family=${titleFont.replace(/ /g, '+')}:wght@400;700;900&display=swap`
    : null

  return (
    <div
      className="relative aspect-[16/9] w-full overflow-hidden"
      style={{ background: colors.background, borderRadius: 8 }}
    >
      {fontLink && (
        // eslint-disable-next-line @next/next/no-css-tags
        <link rel="stylesheet" href={fontLink} />
      )}
      {/* Decoraciones específicas por tema (versión mini) */}
      {base.id === 'elegante_calido' && (
        <span
          aria-hidden
          style={{
            position: 'absolute',
            top: 6,
            right: 8,
            fontSize: 14,
            color: colors.accent,
          }}
        >
          ✦
        </span>
      )}

      {base.id === 'dark_luxury' && (
        <>
          {/* Arco esquina superior derecha */}
          <svg
            aria-hidden
            style={{ position: 'absolute', top: -40, right: -40, width: 80, height: 80 }}
            viewBox="0 0 80 80"
          >
            <circle cx="40" cy="40" r="38" stroke={colors.text} strokeWidth="1" fill="none" />
          </svg>
          {/* Texto vertical derecha */}
          <span
            aria-hidden
            style={{
              position: 'absolute',
              right: 4,
              top: '50%',
              transform: 'translateY(-50%) rotate(90deg)',
              transformOrigin: 'right center',
              fontSize: 5,
              letterSpacing: '0.4em',
              textTransform: 'uppercase',
              color: colors.textMuted,
              whiteSpace: 'nowrap',
            }}
          >
            BRAND
          </span>
        </>
      )}

      {base.id === 'natural_sereno' && (
        // Línea decorativa accent corta debajo del título (se renderiza
        // visualmente en el render del title abajo)
        null
      )}

      {base.id === 'minimal_ethereal' && (
        <>
          {/* Texto vertical izq y der */}
          <span
            aria-hidden
            style={{
              position: 'absolute',
              left: 4,
              top: '50%',
              transform: 'translateY(-50%) rotate(-90deg)',
              transformOrigin: 'left center',
              fontSize: 5,
              letterSpacing: '0.35em',
              textTransform: 'uppercase',
              color: colors.textMuted,
              whiteSpace: 'nowrap',
            }}
          >
            ELENA · 2025
          </span>
          <span
            aria-hidden
            style={{
              position: 'absolute',
              right: 4,
              top: '50%',
              transform: 'translateY(-50%) rotate(90deg)',
              transformOrigin: 'right center',
              fontSize: 5,
              letterSpacing: '0.35em',
              textTransform: 'uppercase',
              color: colors.textMuted,
              whiteSpace: 'nowrap',
            }}
          >
            PROYECTO
          </span>
        </>
      )}

      {base.id === 'bold_pop' && (
        <span
          aria-hidden
          style={{
            position: 'absolute',
            bottom: 4,
            right: 6,
            fontSize: 14,
            fontWeight: 900,
            color: colors.accent,
            lineHeight: 1,
          }}
        >
          01
        </span>
      )}

      {base.id === 'corporativo_suave' && (
        <>
          {/* Sidebar lateral */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: 14,
              background: colors.accent2,
            }}
          />
          {/* Giant bg text */}
          <span
            aria-hidden
            style={{
              position: 'absolute',
              left: 18,
              top: '20%',
              fontSize: 36,
              fontWeight: 900,
              color: colors.text,
              opacity: 0.08,
              letterSpacing: '-0.03em',
              lineHeight: 1,
              fontFamily: 'Inter, sans-serif',
            }}
          >
            ABOUT
          </span>
        </>
      )}

      {/* Contenido principal */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          padding: '14px 18px',
          paddingLeft: base.id === 'corporativo_suave' ? 24 : 18,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
        }}
      >
        {/* Subtítulo */}
        <p
          style={{
            fontSize: 6,
            fontWeight: base.typography.subtitleWeight,
            textTransform: base.typography.subtitleTransform,
            letterSpacing: base.typography.subtitleTracking,
            color: colors.accent,
            margin: 0,
            lineHeight: 1.2,
          }}
        >
          {base.id === 'bold_pop' ? 'Nº 01' : 'CATEGORÍA'}
        </p>

        {/* Título */}
        <h3
          style={{
            margin: '4px 0 0 0',
            fontSize: 18 * base.typography.titleScale,
            lineHeight: 1.05,
            fontWeight: base.typography.titleWeight,
            fontStyle: base.typography.titleStyle,
            textTransform: base.typography.titleTransform,
            color: colors.text,
            fontFamily: `'${titleFont}', sans-serif`,
            textAlign: base.titleAlign,
          }}
        >
          {base.label}
        </h3>

        {/* Línea decorativa accent (Natural Sereno + Elegante Cálido) */}
        {(base.id === 'natural_sereno' || base.id === 'elegante_calido') && (
          <span
            aria-hidden
            style={{
              display: 'block',
              width: 30,
              height: 2,
              background: colors.accent,
              marginTop: 6,
            }}
          />
        )}

        {/* Subtítulo descripción debajo */}
        <p
          style={{
            margin: '6px 0 0 0',
            fontSize: 6.5,
            color: colors.textMuted,
            lineHeight: 1.3,
            maxWidth: '85%',
          }}
        >
          {base.description}
        </p>
      </div>

      {/* Footer bar (Natural Sereno, Elegante Cálido, Corporativo Suave) */}
      {(base.id === 'natural_sereno' ||
        base.id === 'elegante_calido' ||
        base.id === 'corporativo_suave') && (
        <div
          aria-hidden
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: 2,
            background: colors.accent,
          }}
        />
      )}
    </div>
  )
}
