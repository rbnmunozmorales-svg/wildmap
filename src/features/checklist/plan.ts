/**
 * EL PLAN DEL LANZAMIENTO · todo contado hacia atrás desde el evento.
 *
 * FUENTE: "CheckLIST Lanzamiento MÍNIMO VIABLE 11.10K", el documento
 * real de Rubén. Las tareas y las fases son suyas, copiadas del PDF.
 * Lo único que pongo yo son los días exactos dentro de cada semana,
 * porque el documento trabaja por semanas y aquí hacen falta fechas.
 *
 * DOS ANCLAS SUYAS, y no se mueven:
 *   · La captación arranca 10 días antes del evento.
 *   · Los creativos y el copy de publicidad tienen que estar listos
 *     ese mismo día, 10 antes. Lo dice el documento con esas palabras.
 *
 * Y su visión global del mes:
 *   Semana 1  ·  Semana 2 (comienza captación)  ·  Semana del evento
 *   (comienza calentamiento)  ·  Semana post evento (cierre carrito)
 *
 * Este fichero NO lleva 'use server': ahí solo pueden exportarse
 * funciones asíncronas.
 */

export interface Fase {
  id: string
  nombre: string
  proposito: string
}

export const FASES: Fase[] = [
  {
    id: 'requisitos',
    nombre: 'Antes de planificar',
    proposito:
      'Sin esto cerrado no se puede planificar nada. De aquí sale todo lo demás.',
  },
  {
    id: 'planificacion',
    nombre: 'Planificación estratégica',
    proposito: 'Las decisiones que fijan el lanzamiento entero.',
  },
  {
    id: 'semana1',
    nombre: 'Semana 1',
    proposito: 'Montaje. Todo lo que tiene que existir antes de empezar a llenar.',
  },
  {
    id: 'semana2',
    nombre: 'Semana 2 · comienza la captación',
    proposito: 'Aquí se abre el grifo. A partir de ahora solo se llena.',
  },
  {
    id: 'semana_evento',
    nombre: 'Semana del evento · comienza el calentamiento',
    proposito: 'La gente ya está dentro. Ahora se le prepara para que venga.',
  },
  {
    id: 'dia_evento',
    nombre: 'Día del evento',
    proposito:
      'Eres un profesional, ya has puesto el trabajo. Créetelo y disfruta dando tu mejor versión.',
  },
  {
    id: 'post',
    nombre: 'Semana post evento · cierre de carrito',
    proposito: 'Donde se cobra. Sin esto, todo lo anterior no sirve de nada.',
  },
  {
    id: 'despues',
    nombre: 'Después de cerrar el carrito',
    proposito: 'Lo que convierte este lanzamiento en el siguiente.',
  },
]

export interface Tarea {
  id: string
  fase: string
  titulo: string
  /** Por qué existe. Una frase, no un manual. */
  porQue?: string
  /** Días respecto al evento. Negativo es antes, 0 es el día 1. */
  dias: number
  /** true si el día lo propongo yo y el alumno puede moverlo. */
  propuesto?: boolean
  /** Opcional según su documento. */
  opcional?: boolean
  ruta?: string
}

export const TAREAS: Tarea[] = [
  // ── ANTES DE PLANIFICAR ───────────────────────────────────
  {
    id: 'avatar',
    fase: 'requisitos',
    titulo: 'Ten claro tu avatar, sus dolores y sus deseos',
    dias: -30,
    propuesto: true,
    ruta: '/mi-lanzamiento/avatar',
  },
  {
    id: 'objeciones',
    fase: 'requisitos',
    titulo: 'Conoce las objeciones que suele poner',
    porQue: 'Las que no contestes en el evento te las encontrarás en la llamada.',
    dias: -30,
    propuesto: true,
    ruta: '/mi-lanzamiento/avatar',
  },
  {
    id: 'oferta',
    fase: 'requisitos',
    titulo: 'Diseña tu oferta irresistible',
    porQue: 'Con promesa clara, entregables y precio. Del evento no sale nada sin esto.',
    dias: -29,
    propuesto: true,
    ruta: '/mi-lanzamiento/oferta',
  },
  {
    id: 'testimonios',
    fase: 'requisitos',
    titulo: 'Recopila todos los testimonios que puedas',
    dias: -29,
    propuesto: true,
    opcional: true,
  },
  {
    id: 'regalazo',
    fase: 'requisitos',
    titulo: 'Prepara un regalazo para quien asista',
    dias: -28,
    propuesto: true,
    opcional: true,
  },
  {
    id: 'estructura_evento',
    fase: 'requisitos',
    titulo: 'Diseña la estructura de tu evento con las 3 claves y crea las diapositivas',
    dias: -28,
    propuesto: true,
    ruta: '/slides',
  },

  // ── PLANIFICACIÓN ESTRATÉGICA ─────────────────────────────
  {
    id: 'objetivo',
    fase: 'planificacion',
    titulo: 'Define tu objetivo de facturación',
    porQue: 'Tres cifras: la pésima, la óptima y la ideal.',
    dias: -26,
    propuesto: true,
    ruta: '/post-lanzamiento',
  },
  {
    id: 'fecha_hora',
    fase: 'planificacion',
    titulo: 'Elige fecha y hora de tu evento',
    porQue: 'Es la fecha que manda sobre todas las de esta lista.',
    dias: -26,
    propuesto: true,
    ruta: '/mi-lanzamiento/evento',
  },
  {
    id: 'estrategia_organica',
    fase: 'planificacion',
    titulo: 'Diseña tu contenido orgánico de captación de 10 días',
    porQue: 'En redes, grupos y comunidades.',
    dias: -25,
    propuesto: true,
    ruta: '/mi-lanzamiento/captacion',
  },
  {
    id: 'presupuesto',
    fase: 'planificacion',
    titulo: 'Define tu presupuesto de publicidad',
    dias: -25,
    propuesto: true,
    opcional: true,
  },

  // ── SEMANA 1 ──────────────────────────────────────────────
  {
    id: 'zoom',
    fase: 'semana1',
    titulo: 'Contrata y configura tu sala de Zoom',
    porQue: 'Configúrala y guarda el enlace: lo vas a necesitar en todo lo demás.',
    dias: -21,
    propuesto: true,
  },
  {
    id: 'comunidad_whatsapp',
    fase: 'semana1',
    titulo: 'Crea tu comunidad de WhatsApp',
    porQue: 'Con foto, descripción y configuración.',
    dias: -20,
    propuesto: true,
    ruta: '/whatsapp',
  },
  {
    id: 'perfil_instagram',
    fase: 'semana1',
    titulo: 'Prepara tu perfil de Instagram con el enlace al grupo',
    dias: -19,
    propuesto: true,
    ruta: '/marca/brandbook',
  },
  {
    id: 'post_fijado',
    fase: 'semana1',
    titulo: 'Prepara tu post fijado invitando al evento',
    dias: -18,
    propuesto: true,
    opcional: true,
    ruta: '/marca/brandbook',
  },
  {
    id: 'campana_definida',
    fase: 'semana1',
    titulo: 'Define y monta tu campaña de publicidad',
    porQue: 'Si vas a delegarla, este es el momento de contratar al traficker.',
    dias: -17,
    propuesto: true,
    ruta: '/mi-lanzamiento/captacion',
  },
  {
    id: 'creativos',
    fase: 'semana1',
    titulo: 'Ten listos tus creativos y tu copy de publicidad',
    porQue: 'Listos 10 días antes del evento. No es una sugerencia, es la fecha.',
    dias: -10,
    ruta: '/mi-lanzamiento/captacion',
  },

  // ── SEMANA 2 · arranca la captación ───────────────────────
  {
    id: 'arranca_captacion',
    fase: 'semana2',
    titulo: 'Arranca tu captación',
    porQue: 'Diez días antes. Todo lo de arriba tiene que estar hecho.',
    dias: -10,
    ruta: '/mi-lanzamiento/captacion',
  },
  {
    id: 'foto_video',
    fase: 'semana2',
    titulo: 'Crea la foto o el vídeo de presentación de tu evento',
    dias: -13,
    propuesto: true,
  },
  {
    id: 'copy_calentamiento',
    fase: 'semana2',
    titulo: 'Crea los creativos, las encuestas y el copy del calentamiento',
    dias: -12,
    propuesto: true,
    ruta: '/mi-lanzamiento/calentamiento',
  },
  {
    id: 'formulario_llamada',
    fase: 'semana2',
    titulo: 'Crea tu formulario de reserva de llamada',
    porQue: 'Es lo que compartes al final del evento. Sin esto no hay llamadas.',
    dias: -11,
    propuesto: true,
    ruta: '/crm',
  },
  {
    id: 'onboarding',
    fase: 'semana2',
    titulo: 'Prepara la entrada de quien te compre',
    porQue: 'Grupo privado, documento de bienvenida, primer vídeo. Que no se quede colgado.',
    dias: -9,
    propuesto: true,
  },
  {
    id: 'invitar_1',
    fase: 'semana2',
    titulo: 'Invita a mano a toda persona que pueda ser tu cliente',
    porQue: 'Una a una. Es lo que más llena y lo que menos se hace.',
    dias: -8,
    propuesto: true,
  },

  // ── SEMANA DEL EVENTO · calentamiento ─────────────────────
  {
    id: 'repasar',
    fase: 'semana_evento',
    titulo: 'Repasa la estructura de tu evento y tu oferta',
    dias: -4,
    propuesto: true,
    ruta: '/slides',
  },
  {
    id: 'pruebas_zoom',
    fase: 'semana_evento',
    titulo: 'Haz pruebas en la sala de Zoom',
    porQue: 'Para familiarizarte y comprobar que todo funciona.',
    dias: -3,
    propuesto: true,
  },
  {
    id: 'invitar_2',
    fase: 'semana_evento',
    titulo: 'Vuelve a invitar a mano a quien pueda ser tu cliente',
    dias: -2,
    propuesto: true,
  },

  // ── DÍA DEL EVENTO ────────────────────────────────────────
  {
    id: 'grabar',
    fase: 'dia_evento',
    titulo: 'Dale a grabar',
    porQue: 'Lo más fácil de olvidar y lo más caro de perder.',
    dias: 0,
  },

  // ── SEMANA POST EVENTO ────────────────────────────────────
  {
    id: 'celebra',
    fase: 'post',
    titulo: 'Celebra lo que acabas de hacer',
    porQue: 'Sin importar el resultado.',
    dias: 3,
    propuesto: true,
  },
  {
    id: 'replay',
    fase: 'post',
    titulo: 'Descarga la grabación y mándala a quien no asistió',
    dias: 3,
    propuesto: true,
  },
  {
    id: 'contactar',
    fase: 'post',
    titulo: 'Contacta con todos los inscritos, uno a uno',
    porQue: 'Para pedir su opinión, invitarles al replay o agendar la llamada.',
    dias: 4,
    propuesto: true,
    ruta: '/crm',
  },
  {
    id: 'llamadas',
    fase: 'post',
    titulo: 'Haz tus llamadas de venta',
    dias: 5,
    propuesto: true,
    ruta: '/ventas/ofrenda',
  },
  {
    id: 'cierre_carrito',
    fase: 'post',
    titulo: 'Cierra el carrito',
    dias: 9,
    propuesto: true,
  },

  // ── DESPUÉS DE CERRAR EL CARRITO ──────────────────────────
  {
    id: 'numeros',
    fase: 'despues',
    titulo: 'Mete tus números y mira qué mejorar',
    porQue: 'Es la misma sentada. Separarlo en dos tareas solo hacía la lista más larga.',
    dias: 10,
    propuesto: true,
    ruta: '/post-lanzamiento',
  },
  {
    id: 'entregar',
    fase: 'despues',
    titulo: 'Dalo todo por los clientes que han entrado',
    dias: 11,
    propuesto: true,
  },
  {
    id: 'proxima_fecha',
    fase: 'despues',
    titulo: 'Define la fecha del próximo',
    porQue: 'El mejor momento para decidirlo es justo ahora, con los números delante.',
    dias: 12,
    propuesto: true,
    ruta: '/mi-lanzamiento/evento',
  },
]

/** El día que arranca la captación. Ancla del método, no se mueve. */
export const DIA_CAPTACION = -10

/**
 * Los días del evento, según lo que dure el suyo.
 *
 * Estaban escritos a mano como tres. Un evento de un día mostraba tres
 * casillas y dos de ellas no existían.
 */
export function diasDelEvento(duracion: number): Tarea[] {
  return Array.from({ length: Math.max(1, duracion) }, (_, i) => ({
    id: `dia_${i + 1}`,
    fase: 'dia_evento',
    titulo: `Da tu día ${i + 1}`,
    dias: i,
  }))
}
