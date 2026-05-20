/**
 * Tarjeta de funcionalidad de la landing pública en `/`.
 *
 * Card blanca con borde granate sutil, icono emoji grande, título
 * Playfair y descripción Lato. Hover sube un poco y refuerza el
 * borde.
 */

const GARNET_DEEP = '#6B1A1A'
const GARNET_BORDER = '#7B2D2D'
const SUBTITLE_GRAY = '#6E6258'

const fontSerif = "'Playfair Display', Georgia, serif"
const fontSans = "'Inter', 'Lato', system-ui, sans-serif"

interface Props {
  icon: string
  title: string
  description: string
}

export function HomeFeatureCard({ icon, title, description }: Props) {
  return (
    <div
      className="group flex h-full flex-col transition-all"
      style={{
        backgroundColor: '#FFFFFF',
        border: `1.5px solid ${GARNET_BORDER}`,
        borderRadius: '16px',
        padding: '24px 22px',
      }}
    >
      <div
        style={{
          fontSize: '32px',
          lineHeight: 1,
          marginBottom: '14px',
        }}
        aria-hidden
      >
        {icon}
      </div>
      <h3
        style={{
          fontFamily: fontSerif,
          fontWeight: 700,
          color: GARNET_DEEP,
          fontSize: '17px',
          lineHeight: 1.3,
          letterSpacing: '-0.005em',
        }}
      >
        {title}
      </h3>
      <p
        className="mt-2"
        style={{
          fontFamily: fontSans,
          fontSize: '13px',
          fontWeight: 400,
          color: SUBTITLE_GRAY,
          lineHeight: 1.55,
        }}
      >
        {description}
      </p>
    </div>
  )
}
