/**
 * Tarjeta de funcionalidad de la landing pública en `/`.
 *
 * Diseño profesional inspirado en Linear/Vercel/Mercury: borde fino,
 * radio sutil, icono line-art monocromático (no emoji), tipografía
 * compacta y jerárquica. Hover sutil. Sin "card B" coloreado.
 */

import { FEATURE_ICONS, type FeatureIconKey } from './FeatureIcons'

const SALVAJE_DEEP = '#6B1A1A'
const SUBTITLE_GRAY = '#5C5249'
const fontSerif = "'Playfair Display', Georgia, serif"
const fontSans = "'Inter', system-ui, sans-serif"

interface Props {
  iconKey: FeatureIconKey
  title: string
  description: string
}

export function HomeFeatureCard({ iconKey, title, description }: Props) {
  const Icon = FEATURE_ICONS[iconKey]
  return (
    <div
      className="group flex h-full flex-col transition-colors"
      style={{
        backgroundColor: '#FFFFFF',
        border: '1px solid rgba(36, 75, 75,0.10)',
        borderRadius: '12px',
        padding: '24px',
      }}
    >
      <div
        style={{
          width: '38px',
          height: '38px',
          borderRadius: '8px',
          backgroundColor: 'rgba(36, 75, 75,0.06)',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: '18px',
        }}
      >
        <Icon size={20} color={SALVAJE_DEEP} />
      </div>
      <h3
        style={{
          fontFamily: fontSerif,
          fontWeight: 600,
          color: SALVAJE_DEEP,
          fontSize: '16px',
          lineHeight: 1.3,
          letterSpacing: '-0.01em',
        }}
      >
        {title}
      </h3>
      <p
        className="mt-1.5"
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
