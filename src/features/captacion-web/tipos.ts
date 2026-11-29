/** Lo que necesita una página de captación para dibujarse entera. */
export interface PaginaCaptacion {
  evento: string
  promesa: string
  objecion: string
  historia: string
  foto_url: string | null
  fecha: string | null
  hora: string | null
  whatsapp: string | null
  clave_1: string
  clave_2: string
  clave_3: string
  colores: Record<string, string> | null
  fuentes: Record<string, string> | null
  logo_url: string | null
  /** El identificador del píxel de Meta, si lo ha puesto. */
  pixel_meta: string | null

  /** Su logo. Si está, sale encima del nombre del evento. */
  logo_pagina: string | null
  /** Alto del logo en píxeles. 44 si no dice otra cosa. */
  logo_alto: number | null
  /** Tamaño del titular: S, M o L. */
  titulo_tamano: string | null
  clave_1_img: string | null
  clave_2_img: string | null
  clave_3_img: string | null

  /** Los textos de su página de gracias. Null quiere decir los de fábrica. */
  gracias_titulo: string | null
  gracias_texto: string | null
  gracias_nota: string | null
  gracias_boton: string | null

  /** Quién imparte el evento. Su nombre, tal cual sale en la página. */
  autor: string | null
}

/**
 * LOS TEXTOS DE FÁBRICA DE LA PÁGINA DE GRACIAS.
 *
 * Los que había escritos en el código, ahora en un solo sitio: se
 * pintan cuando el cliente no ha escrito los suyos, y se enseñan como
 * marca de agua en el editor para que sepa qué está sustituyendo.
 */
export const GRACIAS = {
  titulo: 'Accede al grupo secreto para completar tu registro',
  texto:
    'Es importante que estés dentro del grupo para no perderte ningún bonus exclusivo ni la información del evento.',
  boton: 'Confirmar inscripción gratuita →',
  nota: 'Mira en la descripción del grupo al entrar para ver el Primer bonus y tener toda la información',
} as const

/** El cuerpo del titular según lo que haya elegido. */
export function tamanoTitular(t: string | null) {
  if (t === 'S') return 'clamp(25px,5.6vw,44px)'
  if (t === 'L') return 'clamp(34px,8.4vw,72px)'
  return 'clamp(30px,7.2vw,58px)'
}

/**
 * LOS COLORES DE SU MARCA.
 *
 * Su marca guarda DOS colores y nada más: `primary`, que es el fuerte,
 * y `secondary`, que en todos los casos es un crema claro. Así que el
 * secundario es el FONDO de la página, no un acento: usarlo para un
 * botón daría un botón color papel.
 *
 * El brillo metalizado sale del propio color fuerte, aclarándolo por
 * el centro. Así el metal es suyo y no un oro prestado.
 */
export function paleta(c: Record<string, string> | null) {
  const principal = c?.primary || '#244B4B'
  return {
    fondo: c?.secondary || '#FBF9F5',
    tinta: '#14201F',
    principal,
    acento: aclarar(principal, 0.42),
  }
}

/** El mismo color, más claro. Para la banda de luz del metal. */
function aclarar(hex: string, cuanto: number) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return hex
  const n = parseInt(m[1], 16)
  const mezcla = (canal: number) => Math.round(canal + (255 - canal) * cuanto)
  const r = mezcla((n >> 16) & 255)
  const g = mezcla((n >> 8) & 255)
  const b = mezcla(n & 255)
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`
}

/**
 * Su tipografía. La marca guarda una sola fuente en `primary`, y se
 * usa para todo: dos tipografías inventadas por nosotros no serían su
 * marca, serían la nuestra.
 */
export function tipos(f: Record<string, string> | null) {
  // `primary` es la de titulares y `secondary` la del texto. Cuando
  // solo hay una, las dos son la misma: así siguen funcionando las
  // marcas guardadas antes de que existieran las parejas.
  const titulos = f?.primary || f?.display || f?.body || 'Lato'
  return { titulos, cuerpo: f?.secondary || titulos }
}

/**
 * EL METAL DE SU COLOR.
 *
 * Lo que distingue el metal del color plano es que la luz NO cae
 * uniforme: entra de canto y deja una banda clara cruzando la pieza,
 * con el material oscureciéndose a los dos lados. Por eso el degradado
 * va en diagonal y vuelve a bajar después del brillo.
 *
 * Y el grosor lo dan las sombras interiores: un filo de luz arriba y
 * sombra abajo. Sin esas dos, un botón de color es una pegatina.
 */
export function metal(principal: string) {
  const claro = mezclar(principal, 0.46)
  const brillo = mezclar(principal, 0.72)
  const hondo = mezclar(principal, -0.34)
  return {
    backgroundImage: `linear-gradient(105deg, ${hondo} 0%, ${principal} 16%, ${claro} 36%, ${brillo} 50%, ${claro} 64%, ${principal} 84%, ${hondo} 100%)`,
    boxShadow: [
      'inset 0 1px 0 rgba(255,255,255,0.45)',
      'inset 0 -2px 5px rgba(0,0,0,0.28)',
      `inset 0 0 0 1px ${hondo}88`,
      `0 1px 3px rgba(10,10,11,0.18)`,
      `0 14px 30px -14px ${principal}`,
    ].join(', '),
    textShadow: '0 1px 1px rgba(0,0,0,0.28)',
  }
}

/** Aclara con positivo, oscurece con negativo. */
function mezclar(hex: string, cuanto: number) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return hex
  const n = parseInt(m[1], 16)
  const paso = (c: number) =>
    cuanto >= 0
      ? Math.round(c + (255 - c) * cuanto)
      : Math.round(c * (1 + cuanto))
  const r = paso((n >> 16) & 255)
  const g = paso((n >> 8) & 255)
  const b = paso(n & 255)
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`
}

export { mezclar }

/**
 * EL INSTANTE EXACTO DEL EVENTO.
 *
 * La fecha llega a veces como día suelto ("2026-09-26") y a veces como
 * marca de tiempo entera. La hora, con segundos o sin ellos. Pegarlas a
 * mano ha dado ya dos veces una fecha inválida en pantalla, así que se
 * pegan aquí y en ningún otro sitio.
 *
 * Devuelve null si de ahí no sale una fecha real. Preferimos no pintar
 * la cuenta atrás a pintar NaN.
 */
export function momentoEvento(fecha: string | null, hora: string | null): Date | null {
  if (!fecha) return null
  const dia = String(fecha).slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia)) return null
  const h = /^(\d{2}:\d{2})/.exec(String(hora ?? '18:00'))?.[1] ?? '18:00'
  const d = new Date(`${dia}T${h}:00`)
  return Number.isNaN(d.getTime()) ? null : d
}
