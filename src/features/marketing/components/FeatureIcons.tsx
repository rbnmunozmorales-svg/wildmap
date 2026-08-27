/**
 * Iconos line-art monocromáticos para la landing. Sustituyen los emojis
 * que daban un look "infantil" — ahora el set es 100% consistente,
 * stroke fino, color granate, 22px. Estética Linear/Vercel/Mercury.
 *
 * Cada icono es un componente independiente que recibe `color` y
 * `size`. Por defecto: granate profundo, 22px.
 */

interface IconProps {
  size?: number
  color?: string
  className?: string
}

const DEFAULT_COLOR = '#244B4B'

function Base({
  size = 22,
  color = DEFAULT_COLOR,
  className,
  children,
}: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      {children}
    </svg>
  )
}

/** Target / Avatar + Oferta */
export function IconTarget(p: IconProps) {
  return (
    <Base {...p}>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1.5" fill={p.color ?? DEFAULT_COLOR} />
    </Base>
  )
}

/** Palette / Brand */
export function IconPalette(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M12 22a10 10 0 1 1 10-10 4 4 0 0 1-4 4h-2a2 2 0 0 0-2 2 2 2 0 0 1-2 2Z" />
      <circle cx="7.5" cy="10.5" r="0.8" fill={p.color ?? DEFAULT_COLOR} />
      <circle cx="11" cy="6.5" r="0.8" fill={p.color ?? DEFAULT_COLOR} />
      <circle cx="16.5" cy="8.5" r="0.8" fill={p.color ?? DEFAULT_COLOR} />
    </Base>
  )
}

/** Presentation / Slides */
export function IconPresentation(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M2 3h20" />
      <path d="M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3" />
      <path d="M12 16v5" />
      <path d="M8 21h8" />
      <path d="M7 11l3-3 2 2 4-4" />
    </Base>
  )
}

/** Layout / Landing pages */
export function IconLayout(p: IconProps) {
  return (
    <Base {...p}>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M3 9h18" />
      <path d="M9 21V9" />
    </Base>
  )
}

/** Megaphone / Captación */
export function IconMegaphone(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M3 11v2a2 2 0 0 0 2 2h2l10 5V4L7 9H5a2 2 0 0 0-2 2Z" />
      <path d="M21 9v6" />
    </Base>
  )
}

/** Chat bubbles / WhatsApp */
export function IconChat(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M21 11.5a8.4 8.4 0 0 1-9 8.5 8.6 8.6 0 0 1-4-1L3 21l2-3.7a8.4 8.4 0 1 1 16-5.8Z" />
      <path d="M8 12h.01" />
      <path d="M12 12h.01" />
      <path d="M16 12h.01" />
    </Base>
  )
}

/** Mail / Email marketing */
export function IconMail(p: IconProps) {
  return (
    <Base {...p}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </Base>
  )
}

/** Chart / CRM + Métricas */
export function IconChart(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M3 21h18" />
      <path d="M7 17V9" />
      <path d="M12 17V5" />
      <path d="M17 17v-6" />
    </Base>
  )
}

/** Map of feature key → icon component. */
export const FEATURE_ICONS = {
  target: IconTarget,
  palette: IconPalette,
  presentation: IconPresentation,
  layout: IconLayout,
  megaphone: IconMegaphone,
  chat: IconChat,
  mail: IconMail,
  chart: IconChart,
} as const

export type FeatureIconKey = keyof typeof FEATURE_ICONS
