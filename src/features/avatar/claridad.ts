/**
 * CLARIDAD DE AVATAR · las 6 preguntas de Rubén.
 *
 * Salen de su hoja de trabajo "Claridad de Avatar", 6 pasos y 18
 * preguntas. No las inventa la IA: las responde el salvaje, porque
 * un avatar generado de la nada es una ficha bonita que no describe
 * a nadie y no vende nada.
 *
 * La IA solo entra DESPUÉS, para convertir sus 18 respuestas en la
 * ficha con la que va a escribir su contenido.
 */

export interface Pregunta {
  id: string
  texto: string
  ayuda: string
  /** Las que no se pueden dejar en blanco para poder generar la ficha. */
  esencial?: boolean
  /** Cuando en vez de escribir se marcan opciones. */
  opciones?: string[]
  largo?: boolean
}

export interface Paso {
  numero: number
  nombre: string
  titulo: string
  entradilla: string
  preguntas: Pregunta[]
}

export const PASOS: Paso[] = [
  {
    numero: 1,
    nombre: 'Identidad',
    titulo: '¿Quién es esta persona?',
    entradilla: 'Empezamos por lo concreto. Imagina a alguien específico, no a un grupo.',
    preguntas: [
      { id: 'nombre_edad', texto: 'Nombre y edad aproximada', ayuda: 'Laura, 38 años.', esencial: true },
      { id: 'situacion', texto: 'Situación personal y profesional', ayuda: 'Divorciada con dos hijos, trabaja como abogada.', esencial: true },
      { id: 'frase_resumen', texto: 'Una frase que resuma quién es', ayuda: 'Mujer de 38 años que vive para todos menos para ella y siente que ha perdido su identidad.', esencial: true, largo: true },
    ],
  },
  {
    numero: 2,
    nombre: 'Su mundo interno',
    titulo: 'Lo que vive por fuera y por dentro',
    entradilla: 'Imagina su mañana, sus silencios, sus preocupaciones de las tres de la madrugada.',
    preguntas: [
      { id: 'problema', texto: 'Problema principal que quiere solucionar', ayuda: 'El dolor o el reto más urgente que le pesa hoy.', esencial: true, largo: true },
      { id: 'como_se_siente', texto: 'Cómo se siente y qué pensamientos se repite', ayuda: 'Agotada, frustrada, "no soy suficiente", "ya es tarde para mí".', esencial: true, largo: true },
      { id: 'que_le_falta', texto: 'Qué siente que le falta en su vida', ayuda: 'Tiempo, paz, dinero, claridad, propósito.' },
      { id: 'miedo_oculto', texto: 'Qué miedo no suele confesar', ayuda: 'Lo que no diría en voz alta.', esencial: true, largo: true },
    ],
  },
  {
    numero: 3,
    nombre: 'Lo que desea',
    titulo: 'Hacia dónde quiere ir',
    entradilla: 'Más allá de lo que dice en voz alta. Lo que de verdad anhela.',
    preguntas: [
      { id: 'vida_ideal', texto: 'Cómo sería su vida ideal si solucionara su problema', ayuda: 'Imagina su día perfecto cuando todo está resuelto.', esencial: true, largo: true },
      { id: 'como_quiere_sentirse', texto: 'Cómo quiere sentirse por dentro', ayuda: 'En paz, con confianza, libre, con propósito.' },
      { id: 'valio_la_pena', texto: 'Qué resultado le haría decir "valió la pena"', ayuda: 'El hito que validaría todo el esfuerzo.', esencial: true },
    ],
  },
  {
    numero: 4,
    nombre: 'Lo que le frena',
    titulo: 'Las puertas cerradas antes de actuar',
    entradilla: 'Lo que le impide decidir, aunque por dentro sepa que debe.',
    preguntas: [
      { id: 'ya_intento', texto: 'Qué ha intentado ya sin éxito', ayuda: 'Cursos, libros, asesores, métodos previos.', esencial: true },
      { id: 'excusa', texto: 'Qué excusa suele usar para no actuar', ayuda: 'No tengo tiempo, no es el momento, primero termino esto.', esencial: true },
      { id: 'miedo_invertir', texto: 'Qué le preocupa de invertir dinero en solucionarlo', ayuda: 'Equivocarse, no recuperarlo, el juicio de fuera, fallar otra vez.', esencial: true, largo: true },
    ],
  },
  {
    numero: 5,
    nombre: 'Dónde está',
    titulo: 'Cómo y dónde se mueve por internet',
    entradilla: 'Esto te sirve después para crear contenido donde ya está mirando.',
    preguntas: [
      {
        id: 'redes',
        texto: 'Qué redes y formatos consume más',
        ayuda: 'Marca los que apliquen.',
        opciones: ['Instagram', 'YouTube', 'TikTok', 'LinkedIn', 'Podcasts', 'Newsletters', 'Reels', 'Vídeos largos', 'Carruseles', 'Directos'],
      },
      { id: 'que_busca', texto: 'Qué busca en Google o en redes cuando quiere solucionar su problema', ayuda: 'Las palabras y las preguntas exactas que escribiría.', esencial: true, largo: true },
    ],
  },
  {
    numero: 6,
    nombre: 'Lo que tú haces',
    titulo: 'Conecta tu solución con su realidad',
    entradilla: 'La claridad vende más que la complejidad. Responde simple.',
    preguntas: [
      { id: 'que_haces', texto: 'Qué haces exactamente por esta persona', ayuda: 'Tu propuesta concreta.', esencial: true, largo: true },
      { id: 'transformacion', texto: 'Qué transformación vive después de trabajar contigo', ayuda: 'Cómo cambia su identidad, su día, su forma de verse.', esencial: true, largo: true },
      { id: 'diferencia', texto: 'Qué hace diferente tu forma de ayudar', ayuda: 'Tu método, tu mirada, tu enfoque único.', esencial: true, largo: true },
    ],
  },
]

export const TODAS = PASOS.flatMap((p) => p.preguntas)
export const ESENCIALES = TODAS.filter((p) => p.esencial).map((p) => p.id)

export type Respuestas = Record<string, string>

/** Cuántas esenciales le faltan para poder generar su ficha. */
export function faltan(r: Respuestas): string[] {
  return ESENCIALES.filter((id) => !(r[id] ?? '').trim())
}

/** La ficha que sale de sus respuestas. */
export interface FichaAvatar {
  retrato: string
  mundo_interno: string
  creencia_clave: string
  objeciones: { objecion: string; detras: string; respuesta: string }[]
  voz_textual: string[]
  ganchos: string[]
}
