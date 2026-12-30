import Image from 'next/image'

interface LogoProps {
  size?: number
  className?: string
}

/**
 * El monograma WM, la marca corta de WildMap.
 *
 * Se usa donde solo cabe un símbolo: la pestaña del navegador y los
 * sitios estrechos. Cuando hay espacio se usa el logotipo completo,
 * el que lleva la letra.
 */
export function Logo({ size = 36, className = '' }: LogoProps) {
  return (
    <Image
      src="/marca/wm-tile.png"
      alt="WildMap"
      width={size}
      height={size}
      className={className}
      priority
    />
  )
}

/**
 * LA MARCA DE LA COLUMNA · la firma horizontal, con la flecha debajo.
 *
 * Aquí va esta y no el monograma. El monograma cuadrado es el de la
 * pestaña del navegador, que sí es un cuadrado. Una barra lateral es
 * ancha y baja, así que lo que encaja es una firma horizontal.
 *
 * Se sirve una imagen ya reducida a 480px, no la original de 1357px.
 * Reducir de golpe en el navegador endurece los bordes del oro y lo
 * hace parecer más contrastado de lo que es. El color no se toca.
 */
export function LogoCompleto({
  width = 150,
  className = '',
}: {
  width?: number
  className?: string
}) {
  return (
    <Image
      src="/marca/wildmap-firma-480.png"
      alt="WildMap"
      width={width}
      height={Math.round((width * 396) / 1357)}
      className={className}
      priority
      quality={95}
    />
  )
}

/**
 * LA MARCA DE 11.10K · la que va arriba en la columna de la academia.
 *
 * Rubén, 30 dic 2026: arriba del menú va el logo de 11.10K, no el de
 * WildMap. El login y las pantallas de acceso siguen con WildMap.
 * Copia reducida a 480px del logo de oro del acceso, por lo mismo que
 * la firma: reducir de golpe en el navegador endurece el oro.
 */
export function Logo1110K({
  width = 150,
  className = '',
}: {
  width?: number
  className?: string
}) {
  return (
    <Image
      src="/marca/logo-11-10k-480.png"
      alt="11.10K"
      width={width}
      height={Math.round((width * 207) / 745)}
      className={className}
      priority
      quality={95}
    />
  )
}
