/**
 * EL PLAN DEL LANZAMIENTO · todo contado hacia atrás desde el evento.
 *
 * El alumno pone UNA fecha, la de su evento, y le sale el calendario
 * entero. No decide cuándo hacer cada cosa: eso ya lo decidió el
 * método.
 *
 * EL ANCLA ES DE RUBÉN: la captación arranca 10 días antes. Para
 * entonces tienen que estar listos el sistema técnico, la web de
 * captación, la campaña con sus creativos y el grupo de WhatsApp.
 *
 * Y la cadena de dependencias también es suya:
 *   la oferta      →  de ahí sale el evento
 *   el evento      →  de ahí salen la web, los copys y los creativos
 *
 * EL RESTO DE LOS DÍAS SON PROPUESTA MÍA, no doctrina. Van marcados
 * con `propuesto` y el alumno puede mover cualquiera. Se ordenan
 * respetando la cadena de arriba, que es lo que no se puede romper.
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
    id: 'oferta',
    nombre: 'Tu oferta',
    proposito: 'De aquí sale todo lo demás. Sin esto cerrado, nada de abajo se puede escribir.',
  },
  {
    id: 'evento',
    nombre: 'Tu evento',
    proposito: 'De la oferta sale el evento. De él saldrán la web, los copys y los creativos.',
  },
  {
    id: 'montaje',
    nombre: 'Montaje',
    proposito: 'Todo esto tiene que estar terminado el día que arranca la captación.',
  },
  {
    id: 'captacion',
    nombre: 'Captación',
    proposito: 'Arranca 10 días antes del evento. A partir de aquí solo se llena.',
  },
  {
    id: 'calentamiento',
    nombre: 'Calentamiento',
    proposito: 'La gente ya está dentro. Ahora se le prepara para que venga y se quede.',
  },
  {
    id: 'evento_dias',
    nombre: 'El evento',
    proposito: 'Los días que llevas preparando.',
  },
  {
    id: 'cierre',
    nombre: 'Cierre',
    proposito: 'Donde se cobra. Sin esto, lo anterior no sirve de nada.',
  },
]

export interface Tarea {
  id: string
  fase: string
  titulo: string
  /** Por qué existe esta tarea. Una frase, no un manual. */
  porQue?: string
  /**
   * Días respecto al evento. Negativo es antes, 0 es el día 1.
   * Los `propuesto: true` los puede mover el alumno.
   */
  dias: number
  propuesto?: boolean
  /** A dónde va a hacerla, si esa pantalla existe. */
  ruta?: string
}

export const TAREAS: Tarea[] = [
  // ── TU OFERTA ─────────────────────────────────────────────
  {
    id: 'oferta_cerrada',
    fase: 'oferta',
    titulo: 'Cierra tu oferta',
    porQue: 'Del evento no sale nada si no sabes qué vas a vender después.',
    dias: -25,
    propuesto: true,
    ruta: '/mi-lanzamiento/oferta',
  },

  // ── TU EVENTO ─────────────────────────────────────────────
  {
    id: 'evento_fecha',
    fase: 'evento',
    titulo: 'Pon fecha y nombre a tu evento',
    porQue: 'La fecha es la que manda sobre todo lo demás de esta lista.',
    dias: -25,
    propuesto: true,
    ruta: '/mi-lanzamiento/evento',
  },
  {
    id: 'evento_guion',
    fase: 'evento',
    titulo: 'Escribe el guion de tus días',
    porQue: 'De aquí salen los copys, los creativos y la web.',
    dias: -20,
    propuesto: true,
    ruta: '/mi-lanzamiento/evento',
  },
  {
    id: 'evento_slides',
    fase: 'evento',
    titulo: 'Genera tus diapositivas',
    dias: -16,
    propuesto: true,
    ruta: '/slides',
  },

  // ── MONTAJE · todo listo el día -10 ───────────────────────
  {
    id: 'web_captacion',
    fase: 'montaje',
    titulo: 'Publica tu página de registro',
    porQue: 'Sin ella no hay dónde mandar a la gente.',
    dias: -13,
    propuesto: true,
    ruta: '/landing/captacion',
  },
  {
    id: 'grupo_whatsapp',
    fase: 'montaje',
    titulo: 'Abre tu grupo de WhatsApp',
    dias: -13,
    propuesto: true,
    ruta: '/whatsapp',
  },
  {
    id: 'sistema_tecnico',
    fase: 'montaje',
    titulo: 'Conecta el sistema técnico',
    porQue: 'Que quien se registre entre solo en el grupo y en tu lista.',
    dias: -12,
    propuesto: true,
  },
  {
    id: 'creativos',
    fase: 'montaje',
    titulo: 'Prepara los creativos de tus anuncios',
    dias: -12,
    propuesto: true,
    ruta: '/mi-lanzamiento/captacion',
  },
  {
    id: 'campana_montada',
    fase: 'montaje',
    titulo: 'Deja la campaña montada y lista para darle a publicar',
    dias: -11,
    propuesto: true,
    ruta: '/mi-lanzamiento/captacion',
  },

  // ── CAPTACIÓN · el ancla, dia -10 ────────────────────────
  {
    id: 'campana_en_marcha',
    fase: 'captacion',
    titulo: 'Arranca la campaña',
    porQue: 'Aquí empieza la captación. Todo lo de arriba tiene que estar hecho.',
    dias: -10,
    ruta: '/mi-lanzamiento/captacion',
  },
  {
    id: 'contenido_diario',
    fase: 'captacion',
    titulo: 'Publica cada día hablando de tu evento',
    dias: -10,
    propuesto: true,
  },
  {
    id: 'emails_captacion',
    fase: 'captacion',
    titulo: 'Manda tus correos de captación',
    dias: -8,
    propuesto: true,
    ruta: '/email',
  },

  // ── CALENTAMIENTO ────────────────────────────────────────
  {
    id: 'grupo_activo',
    fase: 'calentamiento',
    titulo: 'Calienta el grupo cada día',
    porQue: 'Quien no habla antes del evento, no aparece.',
    dias: -5,
    propuesto: true,
    ruta: '/mi-lanzamiento/calentamiento',
  },
  {
    id: 'recordatorios',
    fase: 'calentamiento',
    titulo: 'Manda los recordatorios',
    dias: -1,
    propuesto: true,
  },

  // ── EL EVENTO ────────────────────────────────────────────
  { id: 'dia_1', fase: 'evento_dias', titulo: 'Día 1', dias: 0 },
  { id: 'dia_2', fase: 'evento_dias', titulo: 'Día 2', dias: 1 },
  { id: 'dia_3', fase: 'evento_dias', titulo: 'Día 3', dias: 2 },

  // ── CIERRE ───────────────────────────────────────────────
  {
    id: 'llamadas',
    fase: 'cierre',
    titulo: 'Haz tus llamadas de venta',
    porQue: 'Es donde se cobra de verdad.',
    dias: 3,
    propuesto: true,
    ruta: '/ventas/ofrenda',
  },
  {
    id: 'cierre_carrito',
    fase: 'cierre',
    titulo: 'Cierra el carrito',
    dias: 7,
    propuesto: true,
  },
  {
    id: 'datos',
    fase: 'cierre',
    titulo: 'Mete tus números',
    porQue: 'Sin ellos no sabrás qué repetir en el siguiente.',
    dias: 8,
    propuesto: true,
    ruta: '/post-lanzamiento',
  },
]

/** El día que arranca la captación. Ancla del método, no se mueve. */
export const DIA_CAPTACION = -10
