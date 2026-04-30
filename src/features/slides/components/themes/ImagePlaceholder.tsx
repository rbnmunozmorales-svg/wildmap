'use client'

import type { ResolvedTheme } from '../../themes'

/**
 * Placeholder elegante para slides cuyo `image_url` es null o cuya
 * imagen falló al cargar. Muestra:
 *   - Fondo gris cálido (o el surface del tema si está disponible)
 *   - Icono grande de imagen (SVG)
 *   - Texto "Imagen no disponible" en color del tema
 *   - Border-radius del tema
 *
 * Tamaño se adapta al contenedor padre (absolute inset-0 si va dentro
 * de un wrapper con position: relative).
 *
 * NUNCA dejar el espacio de imagen vacío o roto — el usuario debe ver
 * que ahí va una imagen aunque aún no se haya generado/subido.
 */
export function ImagePlaceholder({
  resolved,
  fillContainer = true,
  message,
}: {
  resolved?: ResolvedTheme | null
  /** True (default) → absolute inset-0; False → relative + h-full w-full. */
  fillContainer?: boolean
  /** Texto a mostrar bajo el icono. Default "Imagen no disponible". */
  message?: string
}) {
  // Fondo: surface del tema (más cálido que un gris plano), o gris
  // cálido por defecto (#EFEAE3). Texto contrastado.
  const bg = resolved?.colors.surface ?? '#EFEAE3'
  const textColor = resolved?.colors.textMuted ?? 'rgba(60,55,50,0.55)'
  const radius = resolved?.base.image.borderRadius ?? 8

  const positionClass = fillContainer ? 'absolute inset-0' : 'relative h-full w-full'

  return (
    <div
      className={`${positionClass} flex flex-col items-center justify-center`}
      style={{
        background: bg,
        borderRadius: radius,
      }}
    >
      <ImageIcon color={textColor} />
      <p
        style={{
          marginTop: 12,
          fontSize: 14,
          fontWeight: 600,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          color: textColor,
        }}
      >
        {message ?? 'Imagen no disponible'}
      </p>
    </div>
  )
}

function ImageIcon({ color }: { color: string }) {
  return (
    <svg
      width="64"
      height="64"
      viewBox="0 0 64 64"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <rect x="6" y="10" width="52" height="44" rx="4" />
      <circle cx="20" cy="24" r="4" fill={color} />
      <path d="M6 42 L22 26 L36 38 L46 30 L58 42" />
    </svg>
  )
}
