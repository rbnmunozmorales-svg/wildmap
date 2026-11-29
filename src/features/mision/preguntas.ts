/**
 * MI MISIÓN.
 *
 * Esto NO es un ejercicio del programa, y en ninguna pantalla se dice
 * que lo sea. Es la frase con la que alguien decide el resto: qué
 * acepta, qué rechaza y por qué sigue el día que no vende nada.
 *
 * NO ES LO MISMO QUE SU AVATAR. El avatar dice "ayudo a X a conseguir Y
 * aunque Z", y habla de UNA persona y de una objeción. La misión habla
 * de lo que queda ahí fuera cuando esto le sale bien: la consecuencia.
 * Si las dos frases se parecen, algo ha salido mal.
 *
 * Tampoco es la Carta desde el Futuro. La carta cuenta a dónde llega
 * ÉL. La misión cuenta a quién levanta por el camino.
 *
 * Fichero sin 'use server' a propósito: aquí solo hay datos.
 */

export interface Pregunta {
  id: string
  texto: string
  /** Lo que se le enseña debajo, para que no conteste en abstracto. */
  ayuda: string
  /** No todas salen en la frase. Estas son el suelo, no el texto. */
  cimiento?: boolean
}

export const PREGUNTAS: Pregunta[] = [
  {
    id: 'vivido',
    texto: '¿Qué has vivido tú que puede dar luz a quien lo está viviendo ahora?',
    ayuda: 'Lo que pasaste de verdad, no lo que estudiaste.',
    cimiento: true,
  },
  {
    id: 'salida',
    texto: '¿Qué hiciste para salir?',
    ayuda: 'Como se lo contarías a un amigo en un bar, sin teoría y sin nombres de método.',
    cimiento: true,
  },
  {
    id: 'ceguera',
    texto: 'Cuando hoy ves a alguien en ese punto, ¿qué le está pasando que él todavía no ve?',
    ayuda: 'Lo que tú ves desde fuera y él no puede ver desde dentro.',
  },
  {
    id: 'dedicaran',
    texto:
      'Cuando tu gente consiga lo que les prometes, ¿a qué van a poder dedicarse que hoy no pueden?',
    ayuda: 'Aquí está el corazón de tu misión. El dinero es el camino, no el destino.',
  },
  {
    id: 'dentro',
    texto: 'Y por dentro, ¿en qué serán distintas?',
    ayuda: 'No lo que tendrán. En quién se habrán convertido.',
  },
  {
    id: 'diez',
    texto:
      'Dentro de 10 años, si sigues este camino sin abandonarlo, ¿qué impacto habrá generado en tu vida y en el mundo?',
    ayuda: 'Cuenta hasta dónde llega. Tu gente no cambia sola: cambia delante de los suyos.',
  },
]

/** La forma de la frase. Es una guía, no un molde: manda lo que responda. */
export const ESTRUCTURA =
  'Mi misión es ayudar a [quién] a [qué consiguen] para que así [lo que de verdad importa].'

/** Un ejemplo de verdad, el de Rubén, para que se vea el tamaño. */
export const EJEMPLO =
  'Mi misión es ayudar a las personas a ganar el máximo dinero posible para que así se ocupen de lo verdaderamente importante de la vida, vivirla. Vivir las experiencias que su alma anhela y elevar su nivel de consciencia en el proceso para vivir una vida plena, en paz y abundancia.'

export type Respuestas = Record<string, string>

/** Con cuántas contestadas ya se puede escribir algo que valga. */
export const MINIMO = 4

export const contestadas = (r: Respuestas) =>
  PREGUNTAS.filter((p) => (r[p.id] ?? '').trim().length > 2).length
