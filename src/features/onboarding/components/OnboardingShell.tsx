import type { ReactNode } from 'react'

/**
 * Shell común para TODAS las pantallas del onboarding (Soñador,
 * Lanzador, Finalizar, etc).
 *
 * Composición editorial fija:
 *   1. Fondo de página crema cálido (#F7F3ED) — siempre el mismo.
 *   2. Banner superior FULL-WIDTH con kicker + título serif Playfair
 *      con UNA palabra en Caveat (script manuscrito) + subtítulo gris.
 *   3. Tarjeta diferenciada (#EDE7DE — sandier/más saturada) donde
 *      vive la pregunta + textarea + barra de progreso. La diferencia
 *      cromática entre página y tarjeta es lo que el usuario pidió
 *      explícitamente: "que se vea con claridad la diferencia entre
 *      el cuadro donde responden la pregunta y donde va ese título o
 *      esa frase motivacional".
 *   4. Pill opcional fijado top-right (plan/capacidad).
 */

export const ONBOARDING_PAGE_BG = '#F7F3ED'
// 2026-08-31: la tarjeta llevaba #D9CFBF, que en el brandbook es el
// color de los BORDES. Un color de borde estirado como superficie se
// ve sucio, y por eso desentonaba con el resto del SaaS. Vuelve a ser
// una superficie de verdad (crema) sobre el canvas (off-white), con
// #D9CFBF donde le toca: en el borde.
// que la tarjeta se SEPARE visualmente del fondo crema de la página
// — antes el contraste era casi imperceptible.
export const ONBOARDING_CARD_BG = '#FDFAF7'
/** Oro de marca, para los acentos. */
export const ONBOARDING_ORO = '#A67A2C'
export const ONBOARDING_SALVAJE = '#244B4B'
export const ONBOARDING_GRAY = '#8A7070'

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
  /** @deprecated — el banner ahora siempre ocupa el 100% del ancho. */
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
  bannerMaxWidth: _bannerMaxWidth,
  cardMaxWidth = 'max-w-3xl',
}: Props) {
  return (
    <div
      data-ob-canvas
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

      {/* Banner editorial — ancho 100% de la página, sin contenedor
          interno que constriña su anchura. La línea del título se
          permite ocupar todo el ancho disponible (queda centrado por
          text-center). El subtítulo mantiene `max-w-xl` solo para
          que su tipografía pequeña no se desparrame en líneas largas. */}
      <header className="ob-header pt-16 pb-10 sm:pt-24 sm:pb-14">
        <p
          style={{
            fontFamily: FONT_SANS,
            fontSize: '11px',
            fontWeight: 700,
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            color: ONBOARDING_SALVAJE,
            opacity: 0.8,
          }}
        >
          {kicker}
        </p>
        <h1
          className="ob-header-h1 mt-4"
          style={{
            fontFamily: FONT_SERIF,
            fontWeight: 700,
            color: ONBOARDING_SALVAJE,
            lineHeight: 1.05,
            letterSpacing: '-0.015em',
          }}
        >
          {titlePre}{' '}
          <span
            style={{
              fontFamily: FONT_SERIF,
              fontWeight: 700,
              fontStyle: 'italic',
              color: ONBOARDING_ORO,
            }}
          >
            {titleScript}
          </span>
          {titlePost ? <> {titlePost}</> : null}
        </h1>
        <p
          className="ob-header-subtitle mt-5"
          style={{
            fontFamily: FONT_SANS,
            fontWeight: 400,
            color: ONBOARDING_GRAY,
          }}
        >
          {subtitle}
        </p>
      </header>

      {/* Tarjeta de respuesta — surface diferenciada */}
      <main className="pb-16">
        {cardless ? (
          <div className={`mx-auto ${cardMaxWidth} px-4 sm:px-6`}>{children}</div>
        ) : (
          <div
            className="ob-card"
            style={{
              backgroundColor: ONBOARDING_CARD_BG,
              border: '1px solid #D9CFBF',
              borderRadius: '20px',
              boxShadow: '0 1px 2px rgba(42,26,30,0.03), 0 18px 44px -24px rgba(36,75,75,0.18)',
            }}
          >
            {children}
          </div>
        )}
      </main>
    </div>
  )
}
