/**
 * MÉTODO OFRENDA · las 21 preguntas de la llamada de venta.
 *
 * Sistema propio de Rubén: 7 fases × 3 preguntas. Texto literal del
 * documento oficial (Producto/3. 11.10K/vercel-deploy/metodo-ofrenda.html).
 * No se reescribe ni se "mejora" sin que él lo diga.
 *
 * La filosofía del método es que la llamada SIRVE, no convence. Por eso
 * casi todas las preguntas son abiertas y ninguna induce la respuesta.
 */

export interface Fase {
  /** La letra de OFRENDA. Es también el prefijo de las claves. */
  letra: string
  nombre: string
  proposito: string
  preguntas: string[]
}

export const FASES: Fase[] = [
  {
    letra: 'O',
    nombre: 'Objetivo',
    proposito: 'qué quiere conseguir, por qué reservó la llamada',
    preguntas: [
      '¿Qué te ha llevado a reservar esta llamada hoy y no otro día?',
      'Si terminamos esta llamada y dijeras "ha merecido la pena", ¿qué habría pasado?',
      '¿Qué es exactamente lo que quieres conseguir y en cuánto tiempo?',
    ],
  },
  {
    letra: 'F',
    nombre: 'Frenos',
    proposito: 'qué le ha impedido lograr eso',
    preguntas: [
      'Si eso es lo que quieres, ¿qué crees que te ha frenado hasta ahora?',
      '¿Qué es lo que se interpone entre tú y ese resultado?',
      '¿Por qué crees que no has llegado todavía?',
    ],
  },
  {
    letra: 'R',
    nombre: 'Racionales',
    proposito: 'qué le gusta de estar atascado, suelta la guardia',
    preguntas: [
      '¿Y qué te gusta de estar exactamente donde estás hoy?',
      'Algo bueno tendrá seguir como estás, ¿qué es?',
      'Si seguir igual te diera 3 ventajas, ¿cuáles serían?',
    ],
  },
  {
    letra: 'E',
    nombre: 'Emocionales',
    proposito: 'el dolor real y cómo afecta su vida',
    preguntas: [
      'Si nada cambiase en los próximos meses, ¿qué dejarías de hacer o de vivir?',
      '¿Cómo te afecta esto en el día a día por dentro?',
      '¿Qué ya has dejado de disfrutar por estar en esta situación?',
    ],
  },
  {
    letra: 'N',
    nombre: 'Nueva identidad',
    proposito: 'por qué ahora, qué cambió, identidad de responsable',
    preguntas: [
      '¿Por qué crees que es AHORA el momento y no hace 6 meses?',
      '¿Qué has intentado antes y qué te impidió que funcionara?',
      '¿Qué te asegura a ti que esta vez sí lo llevas hasta el final?',
    ],
  },
  {
    letra: 'D',
    nombre: 'Destino',
    proposito: 'la imagen nítida de la vida que quiere vivir',
    preguntas: [
      'Imagínate dentro de 12 meses con todo conseguido, ¿cómo es un día normal tuyo?',
      'Si todo saliera incluso mejor de lo que pides, ¿qué estarías haciendo y sintiendo?',
      'Dibújame un momento concreto, ¿dónde estás, con quién, qué está pasando?',
    ],
  },
  {
    letra: 'A',
    nombre: 'Antivisión',
    proposito: 'qué pasa si no actúa, le quitamos la vida que imaginó',
    preguntas: [
      'Y si dentro de 12 meses sigues exactamente igual que hoy, ¿qué pasa?',
      '¿Qué pierdes si lo dejas otra vez para "más adelante"?',
      '¿Qué le dirías al tú de dentro de un año si todo sigue igual?',
    ],
  },
]

/** El cierre, después de las 21 preguntas. */
export const CIERRE = [
  '"¿Por qué ahora?"',
  'El ejemplo de los que dicen "ya empezaré el lunes"',
  'Tu propuesta, con toda la información que acabas de recibir',
  '"¿Cómo quieres proceder?"',
]

/** Clave estable de cada pregunta: O1, O2, O3, F1… Se guarda en el jsonb. */
export const claveDe = (fase: Fase, i: number) => `${fase.letra}${i + 1}`

export const TOTAL_PREGUNTAS = FASES.reduce((n, f) => n + f.preguntas.length, 0)
