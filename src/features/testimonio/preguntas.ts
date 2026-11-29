/**
 * TU TESTIMONIO.
 *
 * Cinco preguntas, y en este orden por un motivo: es el arco de
 * cualquier historia que convence. Dónde estabas, por qué te moviste,
 * qué te sostuvo, dónde estás, y qué le dices al que sigue donde tú
 * estabas.
 *
 * Se escriben antes de grabar. Un testimonio grabado en frío sale
 * genérico, con frases de agradecimiento y ningún dato. Escrito
 * primero, sale con la escena, la cifra y la frase que se recuerda.
 */

export interface PreguntaTestimonio {
  id: string
  numero: number
  titulo: string
  objetivo: string
  claves: string[]
  cuidado?: string
}

export const PREGUNTAS: PreguntaTestimonio[] = [
  {
    id: 'antes',
    numero: 1,
    titulo: '¿Cómo estabas antes de entrar?',
    objetivo:
      'Que quien te escuche se reconozca en ti. Si no se reconoce aquí, ya no escucha el resto.',
    claves: [
      'Qué estabas intentando y no te salía',
      'Qué te decías por dentro en ese momento',
      'Un dato concreto: cuánto facturabas, cuánto tiempo llevabas, cuántos clientes tenías',
    ],
    cuidado:
      'No empieces por «llevaba tiempo buscando algo así». Empieza por la escena: dónde estabas y qué pasaba.',
  },
  {
    id: 'decision',
    numero: 2,
    titulo: '¿Por qué decidiste entrar?',
    objetivo:
      'Es la parte que más se salta y la que más vende. Quien te escuche está exactamente en esa duda.',
    claves: [
      'Qué te hizo decidir justo ese día y no otro',
      'Qué miedo tenías antes de decir que sí',
      'Qué te dijiste para decidirte',
    ],
  },
  {
    id: 'ayuda',
    numero: 3,
    titulo: '¿Qué es lo que más te ha ayudado de 11.10K?',
    objetivo:
      'Lo concreto, no lo bonito. Una cosa que puedas señalar con el dedo.',
    claves: [
      'La pieza concreta: un módulo, una sesión, una herramienta, una conversación',
      'Qué cambió en tu forma de trabajar a partir de ahí',
      'Algo que no esperabas que fuera a servirte tanto',
    ],
    cuidado:
      'Evita «el acompañamiento» a secas. Di qué acompañamiento, en qué momento y qué pasó después.',
  },
  {
    id: 'ahora',
    numero: 4,
    titulo: '¿Cómo te sientes ahora, después de terminar?',
    objetivo:
      'El después. Con la cifra si la tienes, y con lo que ha cambiado en tu día a día.',
    claves: [
      'Qué has conseguido, con el número',
      'Qué haces hoy que hace unos meses no hacías',
      'Qué ha cambiado que no se ve en los números',
    ],
  },
  {
    id: 'consejo',
    numero: 5,
    titulo: '¿Qué le dirías a alguien que está como estabas tú?',
    objetivo:
      'La frase que se queda. Háblale a esa persona a la cara, no a la cámara.',
    claves: [
      'Qué le dirías si la tuvieras delante y solo tuvieras diez segundos',
      'Qué le pasará si no hace nada',
      'Lo que ojalá te hubieran dicho a ti',
    ],
    cuidado:
      'Ni «te lo recomiendo» ni «es una experiencia increíble». Dile lo que de verdad le dirías.',
  },
]

/** Lo que hay que saber antes de darle a grabar. */
export const COMO_GRABAR = {
  titulo: 'Antes de grabar, cinco cosas',
  puntos: [
    'En horizontal. El vídeo se va a usar en la web y en la página de ventas, y en vertical no encaja.',
    'Con luz de frente, nunca con una ventana detrás.',
    'Cerca del micro. Si es con el móvil, tenlo a un brazo de distancia y en un sitio sin eco.',
    'Mírame a mí, no a la pantalla: habla a la cámara como si me lo contaras a mí.',
    'De una sola vez y sin leer. Escribe primero aquí abajo, léelo dos veces, y después grábalo mirando a cámara.',
  ],
}

export type Testimonio = Record<string, string>
