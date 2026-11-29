/**
 * MARCA INTERNA · lo que sostiene todo lo demás.
 *
 * Cinco piezas, en este orden por un motivo. Primero lo que solo tú
 * puedes decir, después lo que dices siempre, luego contra qué lo
 * dices. Esas tres construyen la voz. Las dos últimas la sostienen en
 * el tiempo: cómo quieres que te vean y qué no negocias para lograrlo.
 *
 * ⛔ LOS `id` NO SE CAMBIAN NUNCA.
 *
 * Lo que la persona escribe se guarda en `brand_identity.interna`, un
 * JSON con estos id como llave. Cambiar un id no renombra su texto, lo
 * deja huérfano y la persona ve su campo vacío. Si una pieza deja de
 * usarse, se quita de esta lista y su texto sigue guardado, intacto,
 * por si vuelve. Añadir piezas nuevas es siempre seguro.
 *
 * Los textos de abajo dicen para qué sirve cada pieza. La enseñanza de
 * cómo se trabaja está en la clase, no aquí: esta pantalla es donde se
 * deja escrito, no donde se aprende.
 */

export interface PiezaInterna {
  id: 'factor_x' | 'mensaje' | 'enemigo' | 'percepcion' | 'valores' | 'vision'
  titulo: string
  /** Para qué sirve, en una línea. */
  para: string
  /** Lo que hay que dejar respondido. */
  claves: string[]
  ejemplo: string
}

export const PIEZAS: PiezaInterna[] = [
  {
    id: 'factor_x',
    titulo: 'Tu factor X',
    para: 'Lo que solo tú puedes decir. Lo que no se copia aunque te copien el método.',
    claves: [
      'Qué has vivido tú que los demás de tu nicho no han vivido',
      'Qué haces distinto y podrías defender delante de cualquiera',
      'Qué dice de ti la gente a la que ya has ayudado',
    ],
    ejemplo:
      'Si lo que escribes aquí lo podría firmar otro de tu nicho, todavía no es tu factor X.',
  },
  {
    id: 'mensaje',
    titulo: 'Tu mensaje',
    para:
      'Aquello que repites constantemente. Una marca no se construye diciendo cosas buenas, se construye diciendo LA MISMA cosa hasta que alguien la repite sin acordarse de dónde la sacó.',
    claves: [
      'Tiene que caber en una frase y decirse de una respiración',
      'Tiene que poder defenderse delante de quien piense lo contrario',
      'Si ya lo dice todo el mundo en tu nicho, no es tuyo',
    ],
    ejemplo:
      'Si al leerlo nadie de tu sector se incomodaría, todavía no es un mensaje: es una obviedad.',
  },
  {
    id: 'enemigo',
    titulo: 'El enemigo común',
    para: 'Contra qué escribes. Sin enemigo, tu contenido informa pero no mueve.',
    claves: [
      'Qué idea, sistema o costumbre está haciendo daño a tu gente',
      'Quién se beneficia de que siga así',
      'Qué frase repite todo el mundo y tú sabes que es falsa',
    ],
    ejemplo:
      'El enemigo NUNCA es una persona ni un competidor. Es una creencia, un sistema o una costumbre.',
  },
  {
    id: 'percepcion',
    titulo: 'Cómo quieres ser percibido',
    para:
      'Lo que quieres que digan de ti cuando no estás delante. No es cómo te ves tú, es lo que alguien le cuenta a otro sobre ti.',
    claves: [
      'Qué tres palabras quieres que usen para describirte',
      'Qué NO quieres que piensen de ti, aunque eso venda',
      'Qué tienes que hacer cada semana para que sea verdad y no un deseo',
    ],
    ejemplo:
      'Escríbelo como si estuvieras oyendo a un cliente tuyo hablando de ti con un amigo.',
  },
  {
    id: 'valores',
    titulo: 'Tus valores',
    para: 'Lo que decides cuando decidir te cuesta dinero. Ahí se ve cuáles son de verdad.',
    claves: [
      'Tres, no diez. Los que pelearías',
      'Qué cliente o qué dinero has rechazado por cada uno',
      'Cómo se nota cada uno en lo que haces, no en lo que dices',
    ],
    ejemplo:
      'Un valor que nunca te ha costado nada no es un valor, es un adorno.',
  },
]

export type Interna = Record<string, string>
