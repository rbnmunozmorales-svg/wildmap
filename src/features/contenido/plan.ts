/**
 * EL SISTEMA DE CONTENIDO · quince piezas y ninguna decisión.
 *
 * Tres cosas fijas para siempre y una sola variable:
 *
 *   · Tres reels a la semana, SIEMPRE los mismos días.
 *   · Tres formas fijas: el lunes cambias una creencia, el
 *     miércoles cuentas una escena, el viernes invitas.
 *   · Lo único que cambia es el TEMA de la semana, contado hacia
 *     atrás desde la fecha del evento.
 *
 * El orden de las semanas es el de la consciencia, no el del
 * calendario: nadie compra la solución a un problema que no sabe
 * que tiene. Por eso el dolor va primero y la fecha no aparece
 * hasta la semana −2. Casi todo el mundo empieza por la fecha, y
 * por eso casi nadie llena su evento.
 */

export type Forma = 'creencia' | 'escena' | 'invitacion'

export interface Pieza {
  id: string
  /** Semanas respecto a la del evento. −4 es un mes antes, +1 la de después. */
  semana: number
  /** 0 lunes, 2 miércoles, 4 viernes. Días fijos, no se deciden cada semana. */
  dia: 0 | 2 | 4
  forma: Forma
  /** La frase que se le da. Él la desarrolla, nosotros no se la escribimos. */
  tema: string
  /** Qué trabajo hace esta pieza. Una línea, y se lee al abrirla. */
  porQue: string
}

export const FORMAS: Record<Forma, { texto: string; color: string }> = {
  creencia: { texto: 'Le cambias una creencia', color: '#8b6215' },
  escena: { texto: 'Le cuentas una escena', color: '#244b4b' },
  invitacion: { texto: 'Le invitas a algo', color: '#1a6b4a' },
}

export const SEMANAS: { semana: number; nombre: string; proposito: string }[] = [
  {
    semana: -4,
    nombre: 'El dolor',
    proposito: 'Que reconozca que tiene un problema. Todavía no vendes nada.',
  },
  {
    semana: -3,
    nombre: 'Tú y la salida',
    proposito: 'Que confíe en ti y que sepa que hay una puerta.',
  },
  {
    semana: -2,
    nombre: 'Construir en público',
    proposito: 'Que vea nacer tu evento y que sepa la fecha.',
  },
  {
    semana: -1,
    nombre: 'El evento',
    proposito: 'Que se apunte.',
  },
  {
    semana: 1,
    nombre: 'Después',
    proposito: 'Que el que entró se afirme y el que no, se quede pensando.',
  },
]

export const PIEZAS: Pieza[] = [
  // ── SEMANA −4 · EL DOLOR ──
  {
    id: 'dolor_error',
    semana: -4, dia: 0, forma: 'creencia',
    tema: 'El error que comete tu cliente creyendo que lo está haciendo bien',
    porQue: 'Es lo que le hace parar en seco. Reconocerse en un error que defendía.',
  },
  {
    id: 'dolor_escena',
    semana: -4, dia: 2, forma: 'escena',
    tema: 'El día en que tú estabas exactamente donde está él ahora',
    porQue: 'Sin esto eres alguien que le señala el fallo. Con esto eres alguien que ya pasó por ahí.',
  },
  {
    id: 'dolor_pregunta',
    semana: -4, dia: 4, forma: 'invitacion',
    tema: 'Una pregunta que le obligue a mirarse, y que te conteste',
    porQue: 'Todavía no vendes. Solo quieres que hable, y de paso ver qué te dice.',
  },

  // ── SEMANA −3 · TÚ Y LA SALIDA ──
  {
    id: 'salida_porque',
    semana: -3, dia: 0, forma: 'creencia',
    tema: 'Por qué lo que ha probado hasta ahora no le funcionó, y no fue culpa suya',
    porQue: 'Le quitas la culpa de encima. Sin eso no escucha una solución nueva, se defiende.',
  },
  {
    id: 'salida_caso',
    semana: -3, dia: 2, forma: 'escena',
    tema: 'Cómo lo resolviste tú o un cliente tuyo, contando bien el antes',
    porQue: 'El antes es lo que convence. El después solo lo entiende quien reconoce el antes.',
  },
  {
    id: 'salida_metodo',
    semana: -3, dia: 4, forma: 'invitacion',
    tema: 'Nombra tu método por primera vez, sin explicarlo entero',
    porQue: 'Que exista y tenga nombre. Explicarlo entero hoy te deja sin evento que dar.',
  },

  // ── SEMANA −2 · CONSTRUIR EN PÚBLICO ──
  {
    id: 'publico_regala',
    semana: -2, dia: 0, forma: 'creencia',
    tema: 'Enseña de verdad una idea de tu metodología, sin reservarte lo bueno',
    porQue: 'Es lo que casi nadie hace por miedo a regalar. Y es lo que genera confianza.',
  },
  {
    id: 'publico_detras',
    semana: -2, dia: 2, forma: 'escena',
    tema: 'Enséñate montándolo: grabando, escribiendo, dudando',
    porQue: 'La gente se apunta a lo que ve nacer. Un evento que aparece hecho no engancha a nadie.',
  },
  {
    id: 'publico_fecha',
    semana: -2, dia: 4, forma: 'invitacion',
    tema: 'Di la fecha y abre la lista',
    porQue: 'Aquí, y no antes. Dos semanas es lo que aguanta la expectativa sin enfriarse.',
  },

  // ── SEMANA −1 · EL EVENTO ──
  {
    id: 'evento_objecion',
    semana: -1, dia: 0, forma: 'creencia',
    tema: 'Su objeción principal, desmontada antes de que te la diga',
    porQue: 'La que te repiten en las llamadas. Contestada aquí, ya no aparece en la llamada.',
  },
  {
    id: 'evento_paraquien',
    semana: -1, dia: 2, forma: 'escena',
    tema: 'Para quién es esto y para quién no lo es',
    porQue: 'Decir para quién NO es te llena la sala de la gente que sí. Nadie se atreve y es lo que más filtra.',
  },
  {
    id: 'evento_enlace',
    semana: -1, dia: 4, forma: 'invitacion',
    tema: 'Qué se lleva exactamente el que venga, y el enlace',
    porQue: 'Concreto. Nada de "te va a encantar": qué sale de ahí con las manos.',
  },

  // ── SEMANA +1 · DESPUÉS ──
  {
    id: 'post_duda',
    semana: 1, dia: 0, forma: 'creencia',
    tema: 'La duda que más te repitieron, contestada en público',
    porQue: 'El que no entró sigue con esa duda dentro. Contéstala donde él la vea.',
  },
  {
    id: 'post_decision',
    semana: 1, dia: 2, forma: 'escena',
    tema: 'La decisión de alguien que entró, contada por él',
    porQue: 'No lo que consiguió, que aún no ha pasado. Por qué decidió. Eso sí lo puede contar hoy.',
  },
  {
    id: 'post_siguiente',
    semana: 1, dia: 4, forma: 'invitacion',
    tema: 'Lo que viene ahora',
    porQue: 'No dejes el hilo colgando. El que te siguió estas cinco semanas quiere saber qué pasa después.',
  },
]

const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes']

export const nombreDia = (d: number) => DIAS[d]

/**
 * El día real de cada pieza, a partir de la fecha del evento.
 *
 * Se cuenta por SEMANAS y no por días sueltos: se busca el lunes de
 * la semana del evento, se retrocede lo que toque y se suman los dos
 * o cuatro días. Así los tres reels caen siempre en lunes, miércoles
 * y viernes de verdad, sea cual sea el día de la semana del evento.
 */
export function fechaDe(evento: string, p: Pieza): Date {
  // `event_date` se guarda con hora y zona horaria, así que llega como
  // "2026-09-20T00:00:00+00:00" y no como "2026-09-20". Quedarse con
  // los diez primeros caracteres sirve para las dos formas.
  const d = new Date(evento.slice(0, 10) + 'T00:00:00')
  const lunesDelEvento = new Date(d)
  lunesDelEvento.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  const salida = new Date(lunesDelEvento)
  salida.setDate(lunesDelEvento.getDate() + p.semana * 7 + p.dia)
  return salida
}

/** Una pieza con su estado y su día ya calculado. */
export interface PiezaViva extends Pieza {
  publicado: boolean
  /** El tema que él haya escrito, si cambió el nuestro. */
  suyo: string | null
  /** El día que le toca. Null si todavía no hay fecha de evento. */
  fecha: string | null
}
