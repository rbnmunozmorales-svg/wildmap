import type { ReactNode } from 'react'

/**
 * EL PANEL DE LA PLATAFORMA.
 *
 * Todos los recuadros son BLANCOS. Lo único que cambia es el filete
 * del borde: verde, oro o negro metalizado.
 *
 * Vive aquí y no repetido en cada pantalla porque el degradado son
 * ocho paradas de color: copiado a mano en quince sitios, a la tercera
 * modificación habría tres versiones distintas conviviendo.
 *
 * El borde no se puede pintar con `border-color`, porque un degradado
 * no es un color. Va como fondo del envoltorio y el panel se apoya
 * encima dejando un píxel al aire.
 */
export type Borde = 'verde' | 'oro' | 'negro'

const BORDES: Record<Borde, string> = {
  verde:
    'linear-gradient(120deg,#0E1A19 0%,#244B4B 24%,#3F7E7C 46%,#8FC2C2 52%,#3F7E7C 60%,#244B4B 78%,#0E1A19 100%)',
  oro: 'linear-gradient(120deg,#7A5410 0%,#B8873C 22%,#E4C169 42%,#F9E5AC 50%,#E4C169 58%,#B8873C 78%,#7A5410 100%)',
  negro:
    'linear-gradient(120deg,#0A0A0B 0%,#2A2A30 24%,#5A5A62 46%,#8A8A92 52%,#5A5A62 60%,#2A2A30 78%,#0A0A0B 100%)',
}

/** La sombra lleva el tinte del borde, si no el panel flota sobre una
 *  mancha gris que no pega con su filete. */
const SOMBRAS: Record<Borde, string> = {
  verde:
    '0 1px 2px rgba(14,26,25,0.04), 0 16px 44px -24px rgba(14,26,25,0.28)',
  oro: '0 1px 2px rgba(122,84,16,0.05), 0 16px 44px -24px rgba(122,84,16,0.28)',
  negro: '0 1px 2px rgba(10,10,11,0.04), 0 16px 44px -24px rgba(10,10,11,0.22)',
}

export function Panel({
  borde = 'verde',
  className = '',
  interior = 'px-9 py-8',
  children,
}: {
  borde?: Borde
  className?: string
  /** El aire de dentro. Se cambia cuando el contenido lo pide. */
  interior?: string
  children: ReactNode
}) {
  return (
    <div
      className={`rounded-[19px] p-px ${className}`}
      style={{ backgroundImage: BORDES[borde], boxShadow: SOMBRAS[borde] }}
    >
      <div className={`h-full rounded-[18px] bg-cream ${interior}`}>{children}</div>
    </div>
  )
}
