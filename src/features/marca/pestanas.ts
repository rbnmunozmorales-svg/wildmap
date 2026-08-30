/**
 * LAS TRES SECCIONES DE MARCA.
 *
 * Eran seis. El problema no era la organización, era el orden de
 * decisión: cuatro de las seis no se decidían, se leían, y una lista
 * donde solo dos cosas se hacen no es simple, es un menú largo.
 *
 * Una marca personal se sostiene sobre tres decisiones. A quién le
 * hablas (eso ya está en Fundamentos), qué solo tú puedes decir, y
 * contra qué vas. Los pilares, la paleta, la bio y los posts son
 * CONSECUENCIA de esas tres, no decisiones al mismo nivel. Tenerlas
 * juntas era justo lo que quitaba claridad.
 *
 * El orden importa: la historia va antes que el Factor X porque el
 * Factor X sale de ella.
 */
export const SECCIONES = [
  {
    id: 'quien',
    nombre: 'Quién eres',
    icono: '❦',
    titulo: 'De dónde vienes',
    apoyo:
      'Tu porqué y tu historia. Todo lo que solo puedes escribir tú, y de donde sale lo demás.',
  },
  {
    id: 'defiendes',
    nombre: 'Qué defiendes',
    icono: '◈',
    titulo: 'Qué solo tú puedes decir y contra qué vas',
    apoyo:
      'La sección que más pesa. Si sales de aquí con esto claro, el resto se escribe solo.',
  },
  {
    id: 'brandbook',
    nombre: 'Tu brand book',
    icono: '✦',
    titulo: 'Tu marca en una hoja',
    apoyo:
      'Esto no se decide, es consecuencia de lo anterior. Se consulta cada vez que vas a publicar, así que va suelto de las pantallas donde se trabaja.',
  },
] as const

export type IdSeccion = (typeof SECCIONES)[number]['id']

export const esSeccion = (v: string | undefined): v is IdSeccion =>
  SECCIONES.some((s) => s.id === v)
