/**
 * SU FRECUENCIA DE PUBLICACIÓN.
 *
 * Dos decisiones y una semana dibujada. Nada más.
 *
 * El resto de un sistema de contenido (qué formato dominar, los
 * pilares, el reparto entre ellos) se explica en vídeo. Aquí sería
 * ruido: alguien que todavía no publica no necesita elegir entre
 * cuatro pilares, necesita saber qué día le toca grabar.
 */

export interface SistemaContenido {
  /** Días de la semana con pieza de Instagram. 0 = lunes. */
  instagram: number[]
  /** Días con vídeo de YouTube. */
  youtube: number[]
}

export const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
export const DIAS_CORTO = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

export const VACIO: SistemaContenido = { instagram: [], youtube: [] }

/**
 * DÓNDE CAEN LAS PIEZAS SEGÚN CUÁNTAS SEAN.
 *
 * No se reparten a ojo ni de lunes en adelante: se reparten SEPARADAS.
 * Publicar lunes, martes y miércoles y desaparecer cuatro días es la
 * forma más rápida de que el algoritmo te trate como a alguien que va
 * y viene. Estos repartos dejan el máximo aire entre pieza y pieza.
 *
 * Y el fin de semana se deja para el final: es donde menos gente hay
 * mirando, así que solo se ocupa cuando ya no queda hueco entre semana.
 */
export const REPARTO_IG: Record<number, number[]> = {
  0: [],
  1: [2],
  2: [1, 4],
  3: [0, 2, 4],
  4: [0, 2, 4, 6],
  5: [0, 1, 2, 3, 4],
  6: [0, 1, 2, 3, 4, 6],
  7: [0, 1, 2, 3, 4, 5, 6],
}

/**
 * YouTube va en jueves.
 *
 * Es el día con más gente buscando algo que ver del fin de semana que
 * viene, y deja el vídeo madurando el viernes y el sábado, que son los
 * dos días de más consumo largo.
 */
export const REPARTO_YT: Record<number, number[]> = {
  0: [],
  1: [3],
  2: [1, 3],
  3: [0, 2, 4],
}

/** Lo que hay que hacer para sostener esa semana. */
export function loQueImplica(s: SistemaContenido) {
  const ig = s.instagram.length
  const yt = s.youtube.length
  if (ig + yt === 0) return null
  const piezas = ig + yt
  return {
    piezas,
    // Una tarde de grabación por cada cuatro piezas, redondeando hacia
    // arriba. Es lo que cuesta de verdad, y verlo antes de elegir evita
    // la frecuencia que se abandona en tres semanas.
    tardes: Math.max(1, Math.ceil(piezas / 4)),
  }
}
