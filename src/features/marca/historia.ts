/**
 * LA TEORÍA DEL 20% · la historia que todo el mundo tiene que saber de ti.
 *
 * Método de Rubén, con sus cinco momentos y sus ejemplos reales, tal y
 * como los dictó el 30 ago 2026. No es contar tu vida: es el 20% de tu
 * historia que conecta con los SÍNTOMAS de tu avatar.
 *
 * Por qué cada momento lleva pregunta, explicación Y ejemplo: delante
 * de un recuadro en blanco la gente escribe un currículum. Delante de
 * una pregunta concreta escribe una escena, y delante de un ejemplo
 * escrito sabe además cuánto tiene que escribir y con qué nivel de
 * detalle. Los tres hacen falta.
 *
 * Los ejemplos son de la historia REAL de Rubén. No se retocan ni se
 * "mejoran": son suyos y funcionan como vara de medir.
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
  /** La historia de Rubén, para que el alumno vea el listón. */
  ejemplo: string
  /** Qué hace este punto en la cabeza de quien lee. Va en el prompt. */
  funcion: string
}

export const PUNTOS_20: PuntoHistoria[] = [
  {
    clave: 'espejo',
    numero: '01',
    titulo: 'El espejo',
    pregunta: '¿Cómo era tu vida antes, cómo te sentías y por qué era así?',
    ayuda:
      'El momento en el que estabas tú, que es justo donde está tu cliente hoy. Tiene que leerlo y pensar "ese soy yo ahora mismo".',
    ejemplo:
      'Seguí los pasos establecidos y conseguí el sueño que se suponía que tenía que tener, trabajar de lo mío como arquitecto en Londres, ser alguien respetado.',
    funcion:
      'El reconocimiento. Aquí el lector se ve a sí mismo, y por eso sigue leyendo.',
  },
  {
    clave: 'inflexion',
    numero: '02',
    titulo: 'El punto de inflexión',
    pregunta: '¿Cuándo sentiste que tenías que cambiar?',
    ayuda:
      'El momento en que algo se rompió por dentro y empezó el camino que te trajo hasta lo que haces hoy.',
    ejemplo:
      'Me sentía vacío encerrado todos los días en una oficina cobrando siempre lo mismo. Sentía que estaba prostituyendo mi vida, viviendo como se suponía que debía vivir y no como de verdad quería.',
    funcion:
      'La validación emocional. El lector siente que alguien ha puesto palabras a lo que él no sabe decir.',
  },
  {
    clave: 'probaste',
    numero: '03',
    titulo: 'Lo que probaste',
    pregunta: '¿Qué empezaste a hacer, a probar y a leer para cambiar?',
    ayuda:
      'Todo lo que intentaste antes de que funcionara. Cuanto más concreto, mejor, porque tu cliente ya ha intentado lo mismo.',
    ejemplo:
      'Empecé a obsesionarme con el desarrollo personal y los negocios digitales. Probé Amazon FBA, infoproductos, páginas web, diseño de camisetas, y no conseguí ni una sola venta.',
    funcion:
      'Le quita la culpa. No falló él, fallaron los caminos que probó.',
  },
  {
    clave: 'giro',
    numero: '04',
    titulo: 'El giro',
    pregunta: '¿Cuál fue el momento en el que todo cambió?',
    ayuda:
      'El libro, la frase, la formación o la decisión que te puso en marcha hacia tu nueva vida. Di qué era y qué hiciste después.',
    ejemplo:
      'Un día escuché un audio de Jim Rohn que decía "¿por qué no tú?, ¿por qué no ahora?". Ahí decidí implementarlo todo y batir un Récord Guinness para demostrarme lo aprendido. Invertí todo lo que tenía en una formación para aprender a vender ese conocimiento y dejé mi trabajo para montar mi propio negocio.',
    funcion:
      'La esperanza y la autoridad. Demuestra que hay salida, y que tú la has recorrido.',
  },
  {
    clave: 'logro',
    numero: '05',
    titulo: 'El logro',
    pregunta: '¿Dónde estás hoy?',
    ayuda:
      'Tu momento actual, que es exactamente el momento soñado de tu cliente. Solo lo que sea verdad, sin adornar.',
    ejemplo:
      'Hoy, después de más de 700 mentorías ayudando a cientos de emprendedores, vivo en Lombok, un sitio paradisíaco, y recuerdo lo difícil que fue apostar todo por mis sueños y lo agradecido que estoy de haberlo hecho.',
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
    'De dónde venías, dónde estás, y qué te empuja a acompañar a quien está hoy donde estabas tú.',
  ejemplo:
    'Ayudo a quien está donde estaba yo, con el conocimiento dentro y sin saber cómo vivir de él, porque nadie me dio a mí ese mapa y tardé años en dibujarlo.',
}
