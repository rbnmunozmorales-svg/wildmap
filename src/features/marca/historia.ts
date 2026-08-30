/**
 * LA TEORÍA DEL 20% · la historia que todo el mundo tiene que saber de ti.
 *
 * Método de Rubén, tal y como lo enseña en 11.10K. No es contar tu
 * vida: es el 20% de tu historia que conecta con los SÍNTOMAS de tu
 * avatar. Cada punto existe porque hace un trabajo distinto en la
 * cabeza de quien te lee.
 *
 * Por qué en cinco preguntas y no en un campo grande: delante de un
 * recuadro en blanco que dice "cuéntame tu historia", la gente escribe
 * un currículum. Delante de "¿cuándo dijiste no puedo más?", escribe
 * una escena. La pregunta hace el trabajo.
 *
 * Este fichero NO lleva 'use server': ahí solo pueden exportarse
 * funciones asíncronas.
 */

export interface PuntoHistoria {
  clave: string
  numero: string
  titulo: string
  pregunta: string
  ayuda: string
  /** Qué hace este punto en la cabeza de quien lee. Va en el prompt. */
  funcion: string
}

export const PUNTOS_20 : PuntoHistoria[] = [
  {
    clave: 'espejo',
    numero: '01',
    titulo: 'El espejo',
    pregunta: '¿En qué momento estabas tú cuando vivías lo mismo que vive hoy tu cliente?',
    ayuda:
      'La escena, no el resumen. Dónde estabas, qué hacías y qué sentías. Tu cliente tiene que leerlo y pensar "ese soy yo ahora mismo".',
    funcion:
      'El reconocimiento. Aquí el lector se ve a sí mismo, y por eso sigue leyendo.',
  },
  {
    clave: 'inflexion',
    numero: '02',
    titulo: 'El punto de inflexión',
    pregunta: '¿Cuándo dijiste "no puedo más", y qué habías probado antes que no funcionó?',
    ayuda:
      'El día concreto en que algo se rompió. Y la lista de lo que intentaste sin resultado, porque tu cliente ya ha intentado lo mismo.',
    funcion:
      'La validación. Al lector le quita la culpa: no falló él, fallaron los caminos.',
  },
  {
    clave: 'giro',
    numero: '03',
    titulo: 'El giro',
    pregunta: '¿Qué pasó para que todo cambiara?',
    ayuda:
      'El libro que leíste, la frase que escuchaste, la formación que hiciste o la decisión que tomaste. Lo más concreto que recuerdes.',
    funcion:
      'La esperanza. Demuestra que hay una salida y que tiene nombre.',
  },
  {
    clave: 'ascenso',
    numero: '04',
    titulo: 'El ascenso',
    pregunta: '¿Qué hiciste después que te dio autoridad en tu sector?',
    ayuda:
      'El camino que recorriste desde ese giro. Lo que aprendiste, con quién, y qué empezaste a hacer distinto.',
    funcion:
      'La autoridad. Explica por qué tú y no cualquiera puede acompañarle.',
  },
  {
    clave: 'logro',
    numero: '05',
    titulo: 'El logro',
    pregunta: '¿Qué conseguiste, exactamente?',
    ayuda:
      'Lo que hoy tienes y tu cliente desea más que nada. Solo lo que sea verdad, sin adornar.',
    funcion:
      'El deseo. Es la prueba viva de que el camino lleva a donde él quiere ir.',
  },
]

/** El cierre: mira atrás y explica por qué ahora ayudas a esta gente. */
export const PUENTE = {
  clave: 'puente',
  titulo: 'El puente',
  pregunta: '¿Por qué ayudas justo a estas personas?',
  ayuda:
    'De dónde venías, dónde estás, y qué te empuja a acompañar a quien está donde estabas tú.',
}
