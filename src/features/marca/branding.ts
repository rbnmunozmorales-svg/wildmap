/**
 * SU BRANDING · lo que decide cómo se ve su web.
 *
 * Tres decisiones y ninguna más: el estilo, la tipografía y los dos
 * colores. De ahí sale su página de captación entera, su página de
 * gracias y su presentación.
 *
 * No hay un selector de color libre con la rueda de millones de
 * tonos. Hay paletas hechas. Un cliente con una rueda de color monta
 * una página fea en treinta segundos, y esa página es la que va a
 * enseñarle a su audiencia.
 */

export interface Estilo {
  id: string
  nombre: string
  descripcion: string
  /** La pareja de letras que le corresponde. Se puede cambiar después. */
  pareja: string
  paletas: { principal: string; fondo: string; nombre: string }[]
}

/**
 * LOS SEIS ESTILOS.
 *
 * No son colores elegidos a ojo. Salen de mirar qué está usando de
 * verdad el diseño de marca elegante ahora mismo, y hay tres reglas
 * que se repiten en todas las fuentes y que aquí se respetan siempre:
 *
 *   · NEGRO NO. El texto va en carbón, nunca en #000000. El negro puro
 *     sobre pantalla es un corte, no un color.
 *   · BLANCO NO. El fondo va en hueso, arena o crema. El blanco puro
 *     enfría la marca y le quita el cuerpo.
 *   · SIN ESTRIDENCIA. Los tonos van desaturados. El color grita menos
 *     cuanto más caro parece.
 *
 * Cada estilo trae su tipografía, y cada uno la suya: seis estilos,
 * seis letras, ninguna repetida.
 */
export const ESTILOS: Estilo[] = [
  {
    id: 'callado',
    nombre: 'Lujo callado',
    descripcion:
      'Verde salvia, taupe y hueso. El que menos grita y el que más caro parece. Para acompañamiento, bienestar y terapia.',
    pareja: 'galeria',
    paletas: [
      { nombre: 'Salvia', principal: '#7D8C74', fondo: '#F4F1EA' },
      { nombre: 'Taupe', principal: '#8B7D6B', fondo: '#F5F0E8' },
      { nombre: 'Arcilla', principal: '#A8836F', fondo: '#F7F2EC' },
    ],
  },
  {
    id: 'editorial',
    nombre: 'Editorial',
    descripcion:
      'Serif, contraste y mucho aire, como una revista buena. Para quien vende criterio y no prisa.',
    pareja: 'editorial',
    paletas: [
      { nombre: 'Carbón y crema', principal: '#2B2A28', fondo: '#F6F2E9' },
      { nombre: 'Tinta y hueso', principal: '#1F2933', fondo: '#F4F1EA' },
      { nombre: 'Burdeos', principal: '#6B2733', fondo: '#FAF5F1' },
    ],
  },
  {
    id: 'casa-noble',
    nombre: 'Casa noble',
    descripcion:
      'Las tres parejas de siempre del lujo formal: verde bosque, marfil y azul noche. Autoridad sin levantar la voz.',
    pareja: 'contraste',
    paletas: [
      { nombre: 'Verde bosque', principal: '#17332B', fondo: '#F7F3EA' },
      { nombre: 'Marfil', principal: '#14120F', fondo: '#F8F4EC' },
      { nombre: 'Azul noche', principal: '#1B2A41', fondo: '#F2F1EE' },
    ],
  },
  {
    id: 'botanico',
    nombre: 'Botánico',
    descripcion:
      'Verdes de planta, no de pantalla. Para salud, crianza, nutrición y todo lo que crece despacio.',
    pareja: 'cercana',
    paletas: [
      { nombre: 'Salvia honda', principal: '#6F8A7A', fondo: '#F3F6F1' },
      { nombre: 'Oliva', principal: '#55603A', fondo: '#F6F5EC' },
      { nombre: 'Eucalipto', principal: '#4F7369', fondo: '#F1F6F4' },
    ],
  },
  {
    id: 'sol',
    nombre: 'Sol y arena',
    descripcion:
      'Tierra caliente y luz baja. Cercano sin ser blando, para quien acompaña de tú a tú.',
    pareja: 'rotunda',
    paletas: [
      { nombre: 'Terracota', principal: '#A85C3E', fondo: '#FBF5EF' },
      { nombre: 'Coral tostado', principal: '#B96A55', fondo: '#FCF6F1' },
      { nombre: 'Ámbar', principal: '#9A6B24', fondo: '#FAF5EA' },
    ],
  },
  {
    id: 'minimo',
    nombre: 'Mínimo',
    descripcion:
      'Carbón, piedra y nada más. El contenido manda y el diseño calla. Para negocio, datos y consultoría.',
    pareja: 'silencio',
    paletas: [
      { nombre: 'Grafito', principal: '#2E3133', fondo: '#F7F7F5' },
      { nombre: 'Piedra', principal: '#6A6862', fondo: '#F5F4F1' },
      { nombre: 'Tinta fría', principal: '#232B33', fondo: '#F4F6F7' },
    ],
  },
]

/**
 * LAS PAREJAS DE LETRA.
 *
 * Una sola tipografía para todo es la opción segura y la que menos
 * dice. Dos bien elegidas dan jerarquía sin tener que gritar: el
 * titular pesa, el texto se lee, y entre las dos hay contraste.
 *
 * Y contraste es la palabra: dos letras parecidas juntas no se leen
 * como una pareja, se leen como un error. Por eso cada pareja de abajo
 * enfrenta dos familias distintas, nunca dos primas hermanas.
 *
 * Seis, y ninguna más. Con veinte, nadie elige.
 */
export interface Pareja {
  id: string
  nombre: string
  /** Qué dice esta pareja, en una línea. */
  caracter: string
  /** La de los titulares. */
  titulos: string
  /** La del texto corrido. */
  texto: string
}

export const PAREJAS: Pareja[] = [
  {
    id: 'editorial',
    nombre: 'Editorial',
    caracter: 'Serif de revista arriba, sans limpia abajo. La pareja de siempre.',
    titulos: 'Playfair Display',
    texto: 'Lato',
  },
  {
    id: 'galeria',
    nombre: 'Galería',
    caracter: 'Serif de trazo fino con mucho aire. Para quien vende criterio.',
    titulos: 'Instrument Serif',
    texto: 'Inter',
  },
  {
    id: 'rotunda',
    nombre: 'Rotunda',
    caracter: 'Titulares con peso y cuerpo tranquilo. Autoridad sin adorno.',
    titulos: 'Montserrat',
    texto: 'Lato',
  },
  {
    id: 'cercana',
    nombre: 'Cercana',
    caracter: 'Redonda arriba y clara abajo. Cálida sin ser blanda.',
    titulos: 'Poppins',
    texto: 'Inter',
  },
  {
    id: 'silencio',
    nombre: 'Silencio',
    caracter: 'Una sola familia, dos pesos. Cuando el diseño tiene que callar.',
    titulos: 'Inter',
    texto: 'Inter',
  },
  {
    id: 'contraste',
    nombre: 'Contraste',
    caracter: 'Serif de alto contraste con sans geométrica. La más de marca.',
    titulos: 'Playfair Display',
    texto: 'Montserrat',
  },
]

/** Todas las letras que hay que cargar, sin repetir. */
export const FUENTES_USADAS = [
  ...new Set(PAREJAS.flatMap((p) => [p.titulos, p.texto])),
]

export interface Elecciones {
  estilo: string
  /** La de titulares. Se conserva el nombre por lo ya guardado. */
  fuente: string
  /** La del texto corrido. */
  fuenteTexto: string
  /** El color tal cual, sin suavizar. Es el que ve el selector. */
  principal: string
  fondo: string
  /**
   * Cuánto pesa ese color, de 0,25 a 1.
   *
   * A 1 sale tal cual. Por debajo sale más suave, como si tuviera
   * transparencia sobre el fondo. Se guarda el color fuerte y la
   * intensidad por separado, nunca el resultado: así puede subir y
   * bajar mil veces sin que el color se le vaya apagando solo.
   */
  intensidad: number
  /**
   * Su referencia Pantone, si su marca la tiene. Es una ANOTACIÓN, no
   * un color: Pantone es un sistema de tintas de pago y no publica
   * ninguna tabla de conversión a pantalla, así que nadie puede sacar
   * el hex del código sin inventárselo. Se guarda para que lo tenga a
   * mano cuando imprima, y el color de pantalla sigue siendo el hex.
   */
  pantone?: string
}

export const POR_DEFECTO: Elecciones = {
  estilo: 'callado',
  fuente: 'Lato',
  fuenteTexto: 'Lato',
  principal: '#244B4B',
  fondo: '#FBF9F5',
  intensidad: 1,
  pantone: '',
}

/**
 * EL COLOR QUE SE PINTA DE VERDAD.
 *
 * Es exactamente el color con transparencia puesto encima del fondo,
 * pero ya resuelto. Un color sólido no se traspone con otro encima,
 * no pierde contraste según dónde caiga y no rompe el metalizado del
 * botón. Se ve igual y no da problemas.
 */
export function colorFinal(e: Pick<Elecciones, 'principal' | 'fondo' | 'intensidad'>) {
  const a = Math.min(1, Math.max(0.25, e.intensidad ?? 1))
  if (a >= 0.999) return e.principal
  const c = leer(e.principal)
  const f = leer(e.fondo)
  if (!c || !f) return e.principal
  const mezcla = c.map((v, i) => Math.round(v * a + f[i] * (1 - a)))
  return '#' + mezcla.map((v) => v.toString(16).padStart(2, '0')).join('')
}

function leer(hex: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return null
  const n = parseInt(m[1], 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/**
 * EL COLOR, EN SUS TRES MANDOS.
 *
 * Una paleta hecha es un punto de partida, no una jaula: casi nadie
 * quiere exactamente el verde de la lista, quiere ESE verde un poco
 * más suyo. Con tono, viveza y luz se llega a ese sitio en tres
 * movimientos, y sin salirse de la familia con la que empezó.
 *
 * Los mandos son absolutos, no relativos: cada uno lee el color que
 * hay ahora y lo coloca donde diga la barra. Así se puede subir y
 * bajar cien veces sin que el color se vaya desviando poco a poco.
 */
export interface Hsl {
  /** Tono, de 0 a 360. */
  t: number
  /** Viveza, de 0 a 100. */
  v: number
  /** Luz, de 0 a 100. */
  l: number
}

export function hexAHsl(hex: string): Hsl {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return { t: 0, v: 0, l: 0 }
  const n = parseInt(m[1], 16)
  const r = ((n >> 16) & 255) / 255
  const g = ((n >> 8) & 255) / 255
  const b = (n & 255) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  const d = max - min
  if (d === 0) return { t: 0, v: 0, l: Math.round(l * 100) }
  const v = d / (1 - Math.abs(2 * l - 1))
  const t =
    max === r
      ? ((g - b) / d + (g < b ? 6 : 0)) * 60
      : max === g
        ? ((b - r) / d + 2) * 60
        : ((r - g) / d + 4) * 60
  return { t: Math.round(t), v: Math.round(v * 100), l: Math.round(l * 100) }
}

export function hslAHex({ t, v, l }: Hsl): string {
  const s = v / 100
  const li = l / 100
  const c = (1 - Math.abs(2 * li - 1)) * s
  const x = c * (1 - Math.abs(((t / 60) % 2) - 1))
  const m = li - c / 2
  const i = Math.floor(t / 60) % 6
  const [r, g, b] = [
    [c, x, 0],
    [x, c, 0],
    [0, c, x],
    [0, x, c],
    [x, 0, c],
    [c, 0, x],
  ][i < 0 ? i + 6 : i]
  const a = (n: number) =>
    Math.round(Math.min(255, Math.max(0, (n + m) * 255)))
      .toString(16)
      .padStart(2, '0')
  return `#${a(r)}${a(g)}${a(b)}`.toUpperCase()
}
