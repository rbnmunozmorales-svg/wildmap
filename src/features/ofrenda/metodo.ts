/**
 * MÉTODO OFRENDA · las siete fases de la llamada de venta, más el cierre.
 *
 * Aquí NO hay preguntas escritas. Las fases son de Rubén y son las
 * mismas para todos, pero las preguntas las escribe cada uno con las
 * palabras de SU cliente. Una pregunta prestada suena a cuestionario;
 * una escrita por ti suena a conversación, y la filosofía del método es
 * que la llamada SIRVE, no convence.
 *
 * Lo que da cada fase es su PROPÓSITO: qué tiene que salir a la luz en
 * ese tramo de la conversación. Con eso, cada uno escribe las suyas.
 */

export interface Fase {
  /** La letra. Es también la clave con la que se guarda. */
  letra: string
  nombre: string
  proposito: string
  /** Lo que hay que conseguir en esta fase, para saber qué preguntar. */
  ayuda: string
}

export const FASES: Fase[] = [
  {
    letra: 'O',
    nombre: 'Objetivo',
    proposito: 'qué quiere conseguir y por qué reservó la llamada',
    ayuda:
      'Que diga en voz alta qué quiere y en cuánto tiempo. Si no lo nombra él, todo lo demás es tuyo y no suyo.',
  },
  {
    letra: 'F',
    nombre: 'Frenos',
    proposito: 'qué le ha impedido lograrlo hasta hoy',
    ayuda:
      'Que ponga nombre a lo que se interpone. No lo digas tú, aunque lo veas claro.',
  },
  {
    letra: 'R',
    nombre: 'Racionales',
    proposito: 'qué gana quedándose donde está',
    ayuda:
      'Que reconozca la ventaja de no cambiar. Ahí es donde suelta la guardia y empieza a hablarte de verdad.',
  },
  {
    letra: 'E',
    nombre: 'Emocionales',
    proposito: 'el dolor real y cómo le afecta la vida',
    ayuda:
      'Que cuente qué ha dejado de hacer o de disfrutar. Del dato se sale, de esto no.',
  },
  {
    letra: 'N',
    nombre: 'Nueva identidad',
    proposito: 'por qué ahora, qué ha cambiado en él',
    ayuda:
      'Que se responda por qué hoy y no hace seis meses. Es la pregunta que separa al que compra del que mira.',
  },
  {
    letra: 'D',
    nombre: 'Destino',
    proposito: 'la imagen nítida de la vida que quiere',
    ayuda:
      'Que la describa con detalle, con un momento concreto. Lo que no se ve, no se desea.',
  },
  {
    letra: 'A',
    nombre: 'Antivisión',
    proposito: 'qué pierde si no hace nada',
    ayuda:
      'Que mire el mismo sitio dentro de un año. No para asustarle, para que elija con las dos opciones delante.',
  },
  {
    letra: 'C',
    nombre: 'Cierre',
    proposito: 'tu propuesta y cómo quiere proceder',
    ayuda:
      'Aquí ya no preguntas para entender, propones con todo lo que acabas de escuchar. Escribe cómo lo dices tú.',
  },
]

/** Lo que se guarda: por cada letra, las preguntas que escribió la persona. */
export type Guion = Record<string, string[]>

export const LETRAS = FASES.map((f) => f.letra)

export const cuentaPreguntas = (g: Guion) =>
  LETRAS.reduce((n, l) => n + (g[l] ?? []).filter((p) => p.trim()).length, 0)
