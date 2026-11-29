/**
 * EL DINERO DE LA OFERTA.
 *
 * Una sola pieza para leer, escribir y sumar lo que vale cada cosa.
 * La usan Fundamentos (paso 5, 6 y 7) y las diapositivas de la oferta,
 * y por eso vive fuera de los dos: si cada uno hiciera su cuenta,
 * tarde o temprano la lámina diría un número y la pantalla de al lado
 * diría otro.
 *
 * No lleva 'use server' a propósito: aquí hay tipos y constantes, y en
 * un fichero de servidor solo pueden exportarse funciones asíncronas.
 */

/** Una línea del desglose: un entregable o un bonus, con su precio. */
export interface Partida {
  titulo: string
  descripcion: string
  /** Lo que vale por separado. `null` mientras no lo haya puesto. */
  precio: number | null
}

export const PARTIDA_VACIA: Partida = { titulo: '', descripcion: '', precio: null }

/**
 * LEER LO QUE HAYA.
 *
 * Estos campos han pasado por tres formatos distintos: una lista de
 * objetos en jsonb, un objeto por línea en texto, y texto a secas
 * escrito a mano. Los tres existen hoy en la base de datos, así que
 * los tres se leen. Perder lo que alguien escribió por un cambio de
 * formato nuestro no es una opción.
 */
export function leerPartidas(valor: unknown): Partida[] {
  if (Array.isArray(valor)) {
    return valor.map(comoPartida).filter((p) => p.titulo)
  }
  if (typeof valor !== 'string' || !valor.trim()) return []

  const texto = valor.trim()

  // Un objeto por línea, que es como se guardaba antes.
  const lineas = texto.split('\n').filter((l) => l.trim())
  if (lineas.every((l) => l.trim().startsWith('{'))) {
    const out: Partida[] = []
    for (const l of lineas) {
      try {
        out.push(comoPartida(JSON.parse(l)))
      } catch {
        // Una línea rota no se lleva por delante las demás.
      }
    }
    if (out.length) return out.filter((p) => p.titulo)
  }

  // Texto escrito a mano. Si hay párrafos separados por una línea en
  // blanco, cada párrafo es una partida: la primera línea el nombre y
  // el resto la descripción. Si no los hay, cada línea es una partida.
  const parrafos = texto.split(/\n\s*\n/).filter((p) => p.trim())
  if (parrafos.length > 1) {
    return parrafos.map((p) => {
      const [primera, ...resto] = p.trim().split('\n')
      return {
        ...sacarPrecio(limpiar(primera)),
        descripcion: resto.join(' ').trim(),
      }
    })
  }

  return lineas.map((l) => ({ ...sacarPrecio(limpiar(l)), descripcion: '' }))
}

function comoPartida(v: unknown): Partida {
  if (typeof v === 'string') return { ...sacarPrecio(limpiar(v)), descripcion: '' }
  const o = (v ?? {}) as Record<string, unknown>
  const bruto = o.precio ?? o.valor ?? o.valor_percibido
  return {
    titulo: String(o.titulo ?? o.nombre ?? '').trim(),
    descripcion: String(o.descripcion ?? o.destino ?? '').trim(),
    precio: aNumero(bruto),
  }
}

/** Quita viñetas, numeración y comillas del principio de una línea. */
function limpiar(linea: string) {
  return linea
    .trim()
    .replace(/^[-•*·]\s+/, '')
    .replace(/^\d+[.)]\s+/, '')
    .replace(/^["'«»]+|["'«»]+$/g, '')
    .trim()
}

/**
 * Si el nombre trae el precio pegado, se separa.
 *
 * Mucha gente escribe "Academia completa · 997 €" de una sentada. Sería
 * absurdo obligarle a borrarlo y volver a escribirlo en la casilla de
 * al lado.
 */
function sacarPrecio(linea: string): Partida {
  const m = linea.match(/[\s·:—–-]+([\d][\d.,\s]*)\s*(?:€|eur|euros)\s*$/i)
  if (!m) return { titulo: linea, descripcion: '', precio: null }
  return {
    titulo: linea.slice(0, m.index).replace(/[\s·:—–-]+$/, '').trim(),
    descripcion: '',
    precio: aNumero(m[1]),
  }
}

/**
 * Un número a partir de lo que sea.
 *
 * Acepta "1.997€", "297 €/mes", "497", 497 y devuelve `null` cuando no
 * hay nada que leer. Nunca inventa un cero: un cero sumaría en el
 * total como si fuese un precio puesto a conciencia, y no lo es.
 */
export function aNumero(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null
  if (typeof v !== 'string') return null
  const m = v.match(/[\d][\d.,\s]*/)
  if (!m) return null

  let s = m[0].replace(/\s/g, '')
  const coma = s.lastIndexOf(',')
  const punto = s.lastIndexOf('.')
  const decimal = Math.max(coma, punto)
  // El último separador es decimal solo si detrás quedan una o dos
  // cifras. "1.997" son mil novecientos noventa y siete, no uno coma
  // nueve nueve siete, y confundirlo hunde el anclaje entero.
  if (decimal !== -1 && s.length - decimal - 1 <= 2) {
    s = s.slice(0, decimal).replace(/[.,]/g, '') + '.' + s.slice(decimal + 1)
  } else {
    s = s.replace(/[.,]/g, '')
  }
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}

/** Guardar: un objeto por línea, que es lo que ya leen los demás. */
export function escribirPartidas(partidas: Partida[]): string {
  return partidas
    .filter((p) => p.titulo.trim())
    .map((p) =>
      JSON.stringify({
        titulo: p.titulo.trim(),
        descripcion: p.descripcion.trim(),
        precio: p.precio,
        // Se sigue escribiendo el nombre viejo del campo porque lo leen
        // las landings y los generadores que ya existían.
        valor_percibido: p.precio != null ? euros(p.precio) : '',
      }),
    )
    .join('\n')
}

/** La misma lista, en la forma que espera la columna jsonb. */
export function comoJson(partidas: Partida[]) {
  return partidas
    .filter((p) => p.titulo.trim())
    .map((p) => ({
      titulo: p.titulo.trim(),
      descripcion: p.descripcion.trim(),
      precio: p.precio,
      valor_percibido: p.precio != null ? euros(p.precio) : '',
    }))
}

/**
 * 2500 → "2.500 €". Sin decimales cuando es redondo, que es lo normal.
 *
 * El punto de los miles se fuerza. En español, un número de cuatro
 * cifras se escribe sin separador ("3491"), y al lado de uno de cinco
 * ("12.400") la lista parece escrita por dos personas distintas. En
 * una lámina de precios eso se nota antes que cualquier otra cosa.
 */
export function euros(n: number): string {
  return `${n.toLocaleString('es-ES', {
    useGrouping: 'always',
    minimumFractionDigits: n % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })} €`
}

/**
 * LOS ENTREGABLES, DE DONDE ESTÉN.
 *
 * Manda `entregables`, que es la casilla del paso 5, la que se rellena
 * a mano. `incluye` es lo que escribió la IA hace meses y solo entra
 * si la otra está vacía. Al revés, la propuesta de una máquina
 * taparía lo que la persona escribió, y eso ya pasó una vez.
 */
export function entregablesDe(oferta: {
  entregables?: unknown
  incluye?: unknown
}): Partida[] {
  const suyos = leerPartidas(oferta.entregables)
  return suyos.length ? suyos : leerPartidas(oferta.incluye)
}

export function sumar(partidas: Partida[]): number {
  return partidas.reduce((t, p) => t + (p.precio ?? 0), 0)
}

/**
 * LOS TRES PRECIOS.
 *
 * El primero es todo lo que entrega, entregables y bonus sumados. Es
 * el que se tacha. El segundo es lo mismo sin los bonus: se tacha
 * también, y al tacharlo la sala entiende que los bonus van dentro de
 * todos modos. El tercero es lo que cuesta de verdad.
 *
 * Los dos primeros no se eligen, se suman. Un anclaje que sale de una
 * cifra inventada se nota en la sala: alguien pregunta de dónde sale y
 * no hay respuesta.
 */
export interface Anclaje {
  total: number
  intermedio: number
  real: number | null
  /** false cuando faltan precios: sin ellos no hay láminas de anclaje. */
  completo: boolean
}

export function anclaje(
  entregables: Partida[],
  bonus: Partida[],
  precioReal: number | null,
): Anclaje {
  const intermedio = sumar(entregables)
  const total = intermedio + sumar(bonus)
  return {
    total,
    intermedio,
    real: precioReal,
    completo:
      entregables.length > 0 &&
      entregables.every((p) => p.precio != null) &&
      bonus.every((p) => p.precio != null) &&
      precioReal != null &&
      precioReal > 0,
  }
}
