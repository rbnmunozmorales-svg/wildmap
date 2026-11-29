/**
 * TU HISTORIA · los seis pasos del StorySelling.
 *
 * No es un guion libre. Son los seis mismos pasos que Rubén enseña en
 * el aula y que ya sostienen las seis láminas de la fase de despegue
 * de la presentación: gancho, contexto, crisis, decisión, clímax y
 * puente. Están copiados de ahí, no inventados aquí, y por eso lo que
 * se escribe en esta pantalla encaja después en el evento sin tener
 * que reescribirlo.
 */

export interface PasoHistoria {
  id: string
  numero: number
  titulo: string
  /** Qué tiene que conseguir este paso. */
  objetivo: string
  /** Lo que hay que responder para escribirlo. */
  claves: string[]
  /** Lo que NO hay que hacer. Suele ahorrar más que el consejo. */
  cuidado?: string
}

export const PASOS: PasoHistoria[] = [
  {
    id: 'gancho',
    numero: 1,
    titulo: 'Gancho',
    objetivo:
      'Captar la atención y crear autoridad y empatía a la vez, desde arriba y no desde la pena.',
    claves: [
      'Empieza por lo más fuerte, no por el principio cronológico',
      'Una sola frase que obligue a preguntar “¿y qué pasó?”',
      'El dato más contundente va delante, no al final',
    ],
    cuidado:
      'No caigas en modo víctima: generarías pena en lugar de conexión, y la pena no compra.',
  },
  {
    id: 'contexto',
    numero: 2,
    titulo: 'Contexto',
    objetivo:
      'Que tu avatar se reconozca en ti: cómo era tu vida entonces, con los síntomas que él tiene ahora.',
    claves: [
      'Cómo era tu día a día en aquel momento',
      'Qué sentías y qué te decías por dentro',
      'Qué de aquello le está pasando a él hoy',
    ],
  },
  {
    id: 'crisis',
    numero: 3,
    titulo: 'Crisis y búsqueda',
    objetivo:
      'Que empatice contigo y sienta que le vas a ahorrar el tiempo y el dinero que tú ya gastaste.',
    claves: [
      'El suceso concreto que te hizo decidir',
      'Qué soluciones probaste (esto es lo que él está haciendo mal ahora)',
      'Qué superaste y qué te hizo caer o retrasarte otra vez',
    ],
  },
  {
    id: 'decision',
    numero: 4,
    titulo: 'Punto decisivo de cambio',
    objetivo:
      'Sembrar la decisión de actuar. Aquí es donde él entiende que decidir es posible.',
    claves: [
      'Qué decidiste exactamente y cuándo',
      'Qué te jugabas si no lo hacías',
      'Qué hiciste el día siguiente a decidirlo',
    ],
  },
  {
    id: 'climax',
    numero: 5,
    titulo: 'Clímax y autoridad',
    objetivo:
      'Lo que lograste. Es lo que te da derecho a ser tú quien enseñe esto ahora.',
    claves: [
      'Qué conseguiste y con qué cifra o hecho concreto',
      'Cómo te sentiste y qué cambió en tu vida',
      'Qué has hecho desde entonces que te da autoridad',
    ],
    cuidado:
      'Si todavía no tienes la cifra, no la inventes: cuenta el hecho que sí tienes.',
  },
  {
    id: 'puente',
    numero: 6,
    titulo: 'Puente y nueva realidad',
    objetivo:
      'Por qué haces lo que haces. Aquí enlazas tu historia con tu formación, muy breve.',
    claves: [
      'Qué consigues hoy gracias a aquello',
      'Cuál es el mayor deseo de tu avatar que tú ya vives',
      'Qué te separa de tu competencia',
    ],
  },
]

export type Historia = Record<string, string>
