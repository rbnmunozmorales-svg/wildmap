import type { ReactNode } from 'react'

/**
 * Shell común para TODAS las pantallas del onboarding (Soñador,
 * Lanzador, Finalizar, etc).
 *
 * Composición editorial fija:
 *   1. Fondo de página crema cálido (#F0EBE1) — siempre el mismo.
 *   2. Banner superior FULL-WIDTH con kicker + título serif Playfair
 *      con UNA palabra en Caveat (script manuscrito) + subtítulo gris.
 *   3. Tarjeta diferenciada (#E5DBC7 — sandier/más saturada) donde
 *      vive la pregunta + textarea + barra de progreso. La diferencia
 *      cromática entre página y tarjeta es lo que el usuario pidió
 *      explícitamente: "que se vea con claridad la diferencia entre
 *      el cuadro donde responden la pregunta y donde va ese título o
 *      esa frase motivacional".
 *   4. Pill opcional fijado top-right (plan/capacidad).
 */

export const ONBOARDING_PAGE_BG = '#F0EBE1'
// 2026-05-02: subimos saturación/calidez (#E5DBC7 → #DCCFB4) para
// que la tarjeta se SEPARE visualmente del fondo crema de la página
// — antes el contraste era casi imperceptible.
export const ONBOARDING_CARD_BG = '#DCCFB4'
export const ONBOARDING_GARNET = '#6B1A1A'
export const ONBOARDING_GRAY = '#6E6258'

const FONT_SERIF = "'Playfair Display', Georgia, serif"
const FONT_SANS = "'Inter', system-ui, sans-serif"

interface Props {
  /** Etiqueta uppercase pequeña — contexto de la pantalla. */
  kicker: string
  /** Texto serif antes de la palabra script. */
  titlePre: string
  /** Palabra script (Caveat). */
  titleScript: string
  /** Texto serif después de la palabra script. */
  titlePost: string
  /** Subtítulo en gris fino. */
  subtitle: string
  /** Esquina superior derecha — pill de plan, link de salir, etc. */
  topRight?: ReactNode
  /** Contenido principal — se envuelve automáticamente en la tarjeta sandier. */
  children: ReactNode
  /**
   * Si quieres que el children NO vaya dentro de la tarjeta (porque el
   * componente hijo ya pinta su propia surface — ej. PropuestasGrid con
   * 3 cards individuales), pasa cardless=true.
   */
  cardless?: boolean
  /** Ancho máximo del banner (default 5xl). */
  bannerMaxWidth?: string
  /** Ancho máximo de la tarjeta (default 3xl). */
  cardMaxWidth?: string
}

export function OnboardingShell({
  kicker,
  titlePre,
  titleScript,
  titlePost,
  subtitle,
  topRight,
  children,
  cardless = false,
  bannerMaxWidth = 'max-w-5xl',
  cardMaxWidth = 'max-w-3xl',
}: Props) {
  return (
    <div
      className="relative min-h-screen"
      style={{
        backgroundColor: ONBOARDING_PAGE_BG,
        fontFamily: FONT_SANS,
      }}
    >
      {topRight && (
        <div className="absolute right-6 top-6 z-10 sm:right-10 sm:top-8">
          {topRight}
        </div>
      )}

      {/* Banner editorial full-width */}
      <header className="px-6 pt-16 pb-10 text-center sm:px-10 sm:pt-24 sm:pb-14">
        <div className={`mx-auto ${bannerMaxWidth}`}>
          <p
            style={{
              fontFamily: FONT_SANS,
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
              color: ONBOARDING_GARNET,
              opacity: 0.8,
            }}
          >
            {kicker}
          </p>
          <h1
            className="mt-4"
            style={{
              fontFamily: FONT_SERIF,
              fontWeight: 700,
              color: ONBOARDING_GARNET,
              fontSize: 'clamp(2.2rem, 5.4vw, 4rem)',
              lineHeight: 1.05,
              letterSpacing: '-0.015em',
            }}
          >
            {titlePre}{' '}
            <span
              style={{
                // Mismo Playfair que el resto del título — uniforme y
                // estable en todos los viewports. La palabra clave se
                // destaca SOLO con color (granate rosado del sistema)
                // + italic. Antes mezclábamos Caveat (script
                // manuscrito) pero el cambio de tipografía rompía el
                // ritmo visual de la línea, sobre todo cuando la
                // palabra caía en posiciones distintas según viewport.
                fontFamily: FONT_SERIF,
                fontWeight: 700,
                fontStyle: 'italic',
                color: '#A85565',
              }}
            >
              {titleScript}
            </span>
            {titlePost ? <> {titlePost}</> : null}
          </h1>
          <p
            className="mx-auto mt-5 max-w-xl"
            style={{
              fontFamily: FONT_SANS,
              fontWeight: 400,
              color: ONBOARDING_GRAY,
              fontSize: '14px',
              lineHeight: 1.6,
            }}
          >
            {subtitle}
          </p>
        </div>
      </header>

      {/* Tarjeta de respuesta — surface diferenciada */}
      <main className="px-4 pb-16 sm:px-6">
        {cardless ? (
          <div className={`mx-auto ${cardMaxWidth}`}>{children}</div>
        ) : (
          <div
            className={`mx-auto ${cardMaxWidth}`}
            style={{
              backgroundColor: ONBOARDING_CARD_BG,
              border: '1px solid rgba(107,26,26,0.08)',
              borderRadius: '20px',
              padding: 'clamp(28px, 4vw, 44px) clamp(20px, 4vw, 44px)',
              boxShadow:
                '0 2px 0 rgba(107,26,26,0.05), 0 18px 40px -22px rgba(107,26,26,0.22)',
            }}
          >
            {children}
          </div>
        )}
      </main>
    </div>
  )
}
