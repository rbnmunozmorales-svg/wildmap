import type { Fase } from './tipos'

/**
 * LA ESTRUCTURA DEL EVENTO, tal y como la enseña Rubén.
 *
 * Fuente: «EVENTO PARA SAAS.pdf», 68 páginas, contrastada una a una.
 * Aquí no hay invención: cada punto de abajo es una página del PDF, y
 * los que no aparecen es porque en el PDF son instrucciones para el
 * creador y no diapositivas para la sala.
 *
 * Cuatro fases:
 *   DESPEGUE     abre, mide la sala, siembra y cuenta la historia.
 *   VUELO        las tres claves, la única parte que el creador dicta.
 *   ATERRIZAJE   la oferta, que se dibuja sola desde Fundamentos.
 *   CIERRE       refuerza a quien ha comprado y deja buen recuerdo.
 *
 * Las diapositivas de ATERRIZAJE no están aquí de una en una: salen de
 * la oferta del cliente. Si tiene cinco entregables, cinco. Si tiene un
 * bonus, uno. Fijarlas aquí obligaría a todos a tener lo mismo.
 */

export interface Punto {
  /** Estable. De él sale el id de la diapositiva. */
  id: string
  fase: Fase
  /** Qué es. Lo ve el creador en la rejilla. */
  rotulo: string
  /**
   * Qué tiene que conseguir esta diapositiva. Va tal cual al modelo.
   * Es el brief, no el texto: el texto lo escribe la IA con el avatar,
   * la marca y la oferta de cada persona delante.
   */
  brief: string
  /** Cuántos bloques revelables pedirle. 0 en las de portada. */
  bloques: number
  /**
   * La maqueta. Sale de la línea DISEÑO del PDF, página a página.
   * Sin ella se deduce de lo que lleve dentro, que acierta casi
   * siempre y "casi" no vale para la lámina que vende.
   */
  plantilla?: import('./tipos').Diapositiva['plantilla']
  /** Lleva hueco para una imagen propia. */
  imagen?: string
  /**
   * Qué marca cada punto. Por defecto el visto dorado.
   * La cruz roja va donde la lista dice lo que NO funciona: los
   * problemas de hoy, a quién no le sirve esto y lo que él ya probó y
   * le falló. Ahí un visto dorado diría justo lo contrario.
   */
  vinetas?: import('./tipos').Vineta
  /** Lleva mockup, y hay que darle el prompt para ChatGPT. */
  mockup?: string
  /** Se cae si la persona no tiene ese dato. */
  opcional?: boolean
  /**
   * Va DENTRO del bloque de la oferta, no antes.
   *
   * La oferta se monta con lo que cada persona tiene (dos entregables o
   * seis, un bonus o ninguno), así que sus diapositivas no pueden estar
   * fijas en esta lista. Pero algunas de en medio sí las escribe la IA
   * con el avatar delante. Estas son esas: se escriben aquí y
   * `armarOferta` las coloca en su sitio.
   */
  enLaOferta?: boolean
}

export const PLAN: Punto[] = [
  // ───────────────────── DESPEGUE ─────────────────────
  // Páginas 1 a 20 del PDF, una a una y en su orden.
  {
    id: 'portada',
    fase: 'despegue',
    rotulo: 'Portada',
    plantilla: 'portada',
    brief:
      'SIEMBRA: la promesa del evento. DICE: lo que el avatar de verdad desea. El título es el nombre del evento y la entradilla su promesa, con las palabras del avatar. En la nota, recuérdale que abajo va "Comenzamos en breve".',
    bloques: 0,
    imagen: 'El logo de tu evento',
  },
  {
    id: 'bienvenida',
    fase: 'despegue',
    rotulo: 'Bienvenida e inicio memorable',
    plantilla: 'centro',
    brief:
      'SIEMBRA: captar la atención al instante y dejar una primera impresión buena. DICE: una anécdota o una historia corta que siembre EL PODER DE DECIDIR, porque al final del evento tienen que decidir reservar una llamada. Una sola frase centrada, la que abre. En la nota, la anécdota entera para contarla en voz alta.',
    bloques: 0,
  },
  {
    id: 'conecta',
    fase: 'despegue',
    rotulo: 'Conecta con la audiencia',
    plantilla: 'banda',
    brief:
      'SIEMBRA: buena energía en la sala y compromiso de quedarse. DICE: reconoce que han tomado la decisión de expandirse estando aquí. Tres frases que hagan sentir a la sala que ha elegido bien, sin peloteo.',
    bloques: 3,
  },
  {
    id: 'problemas',
    vinetas: 'cruz',
    fase: 'despegue',
    rotulo: 'Por qué existe este evento',
    plantilla: 'banda',
    brief:
      'SIEMBRA: los problemas que la persona tiene HOY, bajados a tierra y dichos simple. Es el porqué existe este evento. DICE: los problemas internos y externos que más le están afectando. Cuatro, en SUS palabras literales, sacados de los dolores del avatar. El título lleva el nombre del evento.',
    bloques: 4,
  },
  {
    id: 'promesa',
    fase: 'despegue',
    rotulo: 'La promesa del evento',
    plantilla: 'centro',
    brief:
      'SIEMBRA: deseo de querer lo que van a aprender, que sientan "yo quiero esto". DICE: la promesa del evento, clara, tangible y concreta. Una frase sola en el centro. Sin bloques.',
    bloques: 0,
  },
  {
    id: 'regalo',
    fase: 'despegue',
    rotulo: 'Regalo de compromiso',
    plantilla: 'centro-medio',
    brief:
      'SIEMBRA: deseo e intriga por lo que recibirán gracias a quedarse. DICE: algo que la persona desea de verdad. El título nombra el regalo con gancho y la entradilla lo describe en una línea. El mockup va en el centro.',
    bloques: 0,
    mockup: 'El regalo que te llevas por quedarte hasta el final',
  },
  {
    id: 'oportunidad',
    fase: 'despegue',
    rotulo: '¿Por qué ahora?',
    plantilla: 'banda',
    brief:
      'SIEMBRA: el deseo de conseguir lo que va a aprender, y por qué AHORA. DICE: la oportunidad que hay en este momento, por la que merece la pena estar aquí, y el compromiso de quedarse hasta el final. Tres puntos.',
    bloques: 3,
  },
  {
    id: 'medir-sala',
    fase: 'despegue',
    rotulo: 'Medir la sala',
    plantilla: 'banda',
    brief:
      'SIEMBRA: aclarar el punto de partida de cada uno. DICE: los tres momentos típicos en los que puede estar el avatar, numerados, para que cada uno se reconozca en uno. La entradilla dice "Escribe tu número en el chat".',
    bloques: 3,
  },
  {
    id: 'avatar',
    fase: 'despegue',
    rotulo: 'Para quién es este evento',
    plantilla: 'banda',
    brief:
      'SIEMBRA: que se identifique con uno de los puntos. DICE: para quién es este evento, ensalzando cada punto para que se quieran ver reconocidos en él. Cuatro, con el beneficio que se llevan dentro.',
    bloques: 4,
  },
  {
    // En el PDF es página propia, y con razón: el que se reconoce en el
    // sí ya está dentro, y al ver el no confirma que no le están
    // vendiendo a cualquiera. Mezclados, los dos pierden.
    id: 'avatar-no',
    vinetas: 'cruz',
    fase: 'despegue',
    rotulo: 'Para quién NO es este evento',
    plantilla: 'banda',
    brief:
      'SIEMBRA: que NO se quiera identificar con ninguno. DICE: para quién no es esto, justo lo contrario de la anterior. Cuatro actitudes o momentos, nunca personas, y ninguna que insulte a quien está en la sala.',
    bloques: 4,
  },
  {
    id: 'reglas',
    fase: 'despegue',
    rotulo: 'Reglas',
    plantilla: 'banda',
    brief:
      'SIEMBRA: cómo se comportan durante el directo, y en la vida. DICE: que presten atención, que tomen notas y que se guarden las preguntas para el final. Tres reglas cortas, en imperativo.',
    bloques: 3,
  },
  {
    id: 'indice',
    fase: 'despegue',
    rotulo: 'Índice',
    plantilla: 'tarjetas',
    brief:
      'SIEMBRA: deseo por cada uno de los puntos que se verán. DICE: el beneficio de cada clave y qué le soluciona. Tres bloques, uno por clave, en formato "Nombre de la clave · lo que resuelve". Cada uno deja una pregunta abierta, nunca la respuesta.',
    bloques: 3,
  },
  {
    id: 'antes-de-empezar',
    fase: 'despegue',
    rotulo: 'Antes de empezar…',
    plantilla: 'centro',
    brief:
      'La bisagra hacia su historia. Una sola frase que anuncie que antes de entrar en materia va a contar de dónde viene. Sin spoilers: aquí se siembra, no se cuenta.',
    bloques: 0,
  },
  {
    id: 'historia-gancho',
    fase: 'despegue',
    rotulo: 'Historia · Gancho',
    plantilla: 'historia',
    brief:
      'SIEMBRA: curiosidad por querer saber más de la historia. DICE: los síntomas que tenía en ese momento. SALE DE su historia escrita en Marca, paso 1. Tres puntos a la izquierda y su foto a la derecha.',
    bloques: 3,
    imagen: 'Una foto tuya de esa época',
  },
  {
    id: 'historia-contexto',
    fase: 'despegue',
    rotulo: 'Historia · Contexto',
    plantilla: 'historia',
    brief:
      'SIEMBRA: conexión con el momento actual de las personas de la sala. DICE: dónde estaba y cómo vivía entonces. SALE DE su historia, paso 2. Tres puntos y su foto.',
    bloques: 3,
    imagen: 'Una foto de ese momento',
  },
  {
    id: 'historia-crisis',
    vinetas: 'cruz',
    fase: 'despegue',
    rotulo: 'Historia · Crisis y búsqueda',
    plantilla: 'historia',
    brief:
      'SIEMBRA: que la sala empatice y sienta que le vas a ahorrar el tiempo y el dinero que tú ya gastaste. DICE: el momento crítico, qué soluciones probó (las creencias erróneas que su cliente también tiene), qué superó y qué aprendió. SALE DE su historia, paso 3.',
    bloques: 3,
    imagen: 'Una imagen de ese momento',
  },
  {
    id: 'historia-decision',
    fase: 'despegue',
    rotulo: 'Historia · Punto decisivo de cambio',
    plantilla: 'historia',
    brief:
      'SIEMBRA: que la persona sienta que ESTE evento puede ser para ella ese punto de cambio. DICE: el momento en que aprendió algo que le hizo actuar distinto y tomar otro camino. SALE DE su historia, paso 4.',
    bloques: 3,
    imagen: 'La imagen del cambio',
  },
  {
    id: 'historia-climax',
    fase: 'despegue',
    rotulo: 'Historia · Clímax y autoridad',
    plantilla: 'historia',
    brief:
      'SIEMBRA: autoridad sobre lo que se va a hablar hoy. DICE: qué logró desde ese momento, qué ha conseguido que le da autoridad, qué acciones y decisiones tomó. SALE DE su historia, paso 5. Sin cifras que no haya escrito él.',
    bloques: 3,
    imagen: 'La prueba de lo que lograste',
  },
  {
    id: 'historia-puente-final',
    fase: 'despegue',
    rotulo: 'Historia · Puente y nueva realidad',
    plantilla: 'historia',
    brief:
      'SIEMBRA: los mayores deseos de su avatar, dichos a través de su vida de hoy. DICE: cómo ha cambiado su vida, cómo es ahora y en qué se diferencia del resto. SALE DE su historia, paso 6, cruzado con los sueños del avatar.',
    bloques: 3,
    imagen: 'Tu vida hoy',
  },

  // ───────────────────── VUELO ─────────────────────
  // Páginas 20 a 29. Las tres claves, la única parte que dicta el
  // creador. Cada clave se abre con su portada y se desarrolla en
  // teoría, historia y ejercicio: los tres cerebros, en ese orden.
  {
    id: 'vuelo-portada',
    plantilla: 'centro',
    fase: 'vuelo',
    rotulo: 'Comenzamos',
    brief:
      'Portada de fase. Una sola palabra o frase corta que marque que empieza lo bueno, por ejemplo "Comenzamos". En la nota, el guion de la fase: la clave 1 cambia creencias y siembra la oportunidad, la clave 2 enseña parte de la metodología para que se vean haciéndolo, la clave 3 derriba dudas y objeciones. Ancla el precio subiendo de clave en clave.',
    bloques: 0,
  },

  /**
   * LAS TRES CLAVES.
   *
   * Es lo más importante del evento: son las que ENTREGAN la promesa.
   * Sin ellas no hay evento, hay una oferta con historia delante.
   *
   * Cada una se abre con su portada y se desarrolla en teoría, historia
   * y ejercicio, que son los tres cerebros. La siembra de cada una sale
   * literal de las páginas 22, 25 y 28 del PDF.
   */
  ...claveDelVuelo(1, {
    intencion:
      'SIEMBRA de la clave 1: que cambie sus creencias sobre lo que cree que tiene que hacer, o sobre lo que ya está haciendo, y que vea tu método como una NUEVA OPORTUNIDAD para conseguir lo que quiere. Tiene que sentir cuatro cosas: "esto es nuevo", "lo quiero", "voy a poder" y "no fue mi culpa". Derribas sus creencias sobre la mejor manera de conseguirlo, presentas tu alternativa y le haces ver todas las ventajas.',
    ancla: 'baja',
  }),
  ...claveDelVuelo(2, {
    intencion:
      'SIEMBRA de la clave 2: que se imaginen a ellos mismos poniendo en práctica la metodología y consiguiendo el resultado. Explícalo tan bien que no quede una sola duda, y hazlo VISUAL: aquí se enseña cómo funciona, no se habla de que funciona.',
    ancla: 'media',
  }),
  ...claveDelVuelo(3, {
    intencion:
      'SIEMBRA de la clave 3: derribar las objeciones que aún queden en su cabeza y resolver las dudas pendientes sobre la metodología. Sale de aquí preparado para actuar, y para eso necesita claridad total y, sobre todo, sentirse CAPAZ. Hazle responsable sin culparle, déjale sin excusas para no decidir hoy, y que vea que no hay ninguna diferencia entre él y los casos de éxito.',
    ancla: 'alta',
  }),

  // ─────────────────── ATERRIZAJE ───────────────────
  // Páginas 30 a 66. Aquí entra la oferta, y sus diapositivas no están
  // en esta lista: salen de Fundamentos en `armarOferta`.
  {
    id: 'resumen',
    plantilla: 'iconos',
    fase: 'aterrizaje',
    rotulo: 'Breve resumen del evento',
    brief:
      'SIEMBRA: el repaso de lo que quieres que se lleven grabado: los dolores que han resuelto hoy, lo que pueden conseguir, la oportunidad de actuar ahora y por qué no posponerlo. DICE: una vista atrás de lo visto. Cinco, de cinco palabras cada uno, para que se lean de un golpe.',
    bloques: 5,
  },
  {
    id: 'video-inspiracion',
    plantilla: 'centro-medio',
    fase: 'aterrizaje',
    rotulo: 'Vídeo de inspiración',
    brief:
      'Un vídeo breve que refuerce lo que vas a ofrecer, antes de la historia de transición. Título de una línea que lo presente. Es opcional: si no tienes vídeo, se borra.',
    bloques: 0,
    imagen: 'Tu vídeo de inspiración, o una imagen que lo sustituya',
    opcional: true,
  },
  {
    id: 'transicion',
    plantilla: 'historia',
    fase: 'aterrizaje',
    rotulo: 'Historia de transición',
    brief:
      'Historia, analogía o metáfora que explique POR QUÉ creaste la formación que vas a presentar. Conecta el contenido del evento con la oferta y le da sentido.',
    bloques: 3,
  },
  {
    id: 'permiso',
    plantilla: 'centro',
    fase: 'aterrizaje',
    rotulo: 'Pide permiso',
    brief:
      'Pregunta a la sala si quiere que les hables de tu formación. Humilde y directo, sin disculparse por vender.',
    bloques: 2,
  },

  // Las que van dentro del bloque de la oferta. Las escribe la IA con
  // el avatar delante, pero se colocan en `armarOferta`, entre las
  // diapositivas que salen de los datos de cada persona.
  {
    id: 'para-quien',
    plantilla: 'lista',
    fase: 'aterrizaje',
    rotulo: 'Para quién es',
    brief:
      'Cinco situaciones concretas del avatar, en primera persona y con sus palabras, para que se reconozca. Todas del lado del SÍ. Usa lo que escribió en "Es para ti si". Sin adjetivos vacíos: situaciones que se puedan señalar con el dedo.',
    bloques: 5,
    enLaOferta: true,
  },
  {
    // En el PDF son dos láminas y no una, y por un motivo: el que se
    // reconoce en el sí ya está dentro, y al ver el no confirma que no
    // le están vendiendo a cualquiera. Mezcladas, las dos pierden.
    id: 'para-quien-no',
    plantilla: 'lista',
    fase: 'aterrizaje',
    rotulo: 'Para quién NO es',
    brief:
      'Cinco situaciones de a quién NO le sirve esto, en las palabras del avatar. Usa lo que escribió en "No es para ti si". Sin insultar a nadie: describe actitudes y momentos, no personas. Cada línea tiene que hacer que el que sí encaja respire aliviado.',
    bloques: 5,
    enLaOferta: true,
  },
  {
    id: 'que-lograras',
    plantilla: 'columnas',
    fase: 'aterrizaje',
    rotulo: 'Qué lograrás dentro',
    brief:
      'Tres beneficios, y cada uno hace un trabajo distinto. El primero: del dolor principal al destino final. El segundo: el beneficio racional de la metodología, tocando el dolor racional que otras formaciones no resuelven. El tercero: la reducción de riesgo al decidir entrar.',
    bloques: 3,
    enLaOferta: true,
  },
  {
    id: 'que-incluye',
    plantilla: 'centro-medio',
    fase: 'aterrizaje',
    rotulo: 'Qué incluye',
    brief:
      'Portada de los entregables. Título con el nombre de la formación, y los pilares esenciales que el avatar desea, nombrados en cuatro líneas cortas. Aquí no se detalla nada todavía: se anuncia.',
    bloques: 4,
    enLaOferta: true,
  },
  {
    id: 'mentorias',
    plantilla: 'entregable',
    fase: 'aterrizaje',
    rotulo: 'Mentorías en directo',
    brief:
      'Las mentorías en directo como entregable propio, con tres beneficios de lo que se resuelve estando en ellas. La entradilla dice cuántos meses duran y con qué frecuencia.',
    bloques: 3,
    enLaOferta: true,
  },
  {
    id: 'soporte',
    plantilla: 'entregable',
    fase: 'aterrizaje',
    rotulo: 'Soporte y comunidad',
    brief:
      'El soporte y la comunidad como entregable propio. Tres beneficios de no estar solo mientras se aplica. La entradilla dice cuánto tiempo lo tienen.',
    bloques: 3,
    enLaOferta: true,
  },
  {
    id: 'cuanto-cuesta',
    plantilla: 'centro',
    fase: 'aterrizaje',
    rotulo: '¿Cuánto cuesta?',
    brief:
      'La pregunta sola, en grande, antes de responderla. Título "¿Cuánto cuesta [nombre de la formación]?" y nada más. La nota recuerda que aquí NO se dice el precio: primero se imagina el resultado.',
    bloques: 0,
    enLaOferta: true,
  },
  {
    id: 'caso-1',
    plantilla: 'caso',
    fase: 'aterrizaje',
    rotulo: 'Caso de éxito 1',
    brief:
      'Un caso real, con nombre, arroba y el resultado concreto. El texto es el beneficio que consiguió, dicho de forma que el avatar lo desee. Si no hay casos todavía, se borra esta diapositiva.',
    bloques: 2,
    imagen: 'La captura del resultado, o la foto de esa persona',
    enLaOferta: true,
  },
  {
    id: 'caso-2',
    plantilla: 'caso',
    fase: 'aterrizaje',
    rotulo: 'Caso de éxito 2',
    brief:
      'Otro caso real distinto al anterior, con un dolor de partida diferente para que cubra a más gente de la sala.',
    bloques: 2,
    imagen: 'La captura del resultado, o la foto de esa persona',
    enLaOferta: true,
  },
  {
    id: 'solo-hoy',
    plantilla: 'centro',
    fase: 'aterrizaje',
    rotulo: 'Solo si reservas hoy',
    brief:
      'Una sola frase, en grande, que anuncie que quien decide hoy se lleva algo más. Sin decir todavía qué es: eso va en la siguiente.',
    bloques: 0,
    enLaOferta: true,
  },

  // ───────────────────── CIERRE ─────────────────────
  {
    id: 'cierre-portada',
    plantilla: 'centro',
    fase: 'cierre',
    rotulo: 'Portada · Cierre',
    brief:
      'Portada de fase. Título "CIERRE", entradilla "Hazlo memorable". En la nota, el objetivo de la fase: reforzar la decisión de quien ha reservado, dejar claro que la oferta no estará para siempre, y que se lleven una sensación que les haga volver al próximo evento.',
    bloques: 0,
  },
  {
    id: 'cierre-refuerzo',
    plantilla: 'banda',
    fase: 'cierre',
    rotulo: 'Refuerza la decisión',
    brief:
      'Refuerza a quien acaba de reservar su plaza o su llamada, y siembra el viaje que le espera. Asume la venta, habla como si ya estuvieran dentro.',
    bloques: 3,
  },
  {
    id: 'cierre-memorable',
    plantilla: 'centro',
    fase: 'cierre',
    rotulo: 'Cierre memorable',
    brief:
      'Deja claro que la oferta no estará disponible para siempre y despide con una sola frase que dé ganas de volver al próximo evento.',
    bloques: 2,
  },
]

/**
 * Las cuatro diapositivas de una clave.
 *
 * Título, y después los tres cerebros: teoría para el racional,
 * historia para el límbico y ejercicio para el reptiliano. El PDF lo
 * dice con estas palabras: teoría (autoridad), historia (emoción) y
 * aplicación o dinámica (cambio de energía).
 *
 * El ancla de precio sube de clave en clave, que es como se dibuja la
 * cifra antes de decirla.
 */
function claveDelVuelo(
  n: 1 | 2 | 3,
  { intencion, ancla }: { intencion: string; ancla: 'baja' | 'media' | 'alta' },
): Punto[] {
  const CLAVE = `Clave ${n}`
  return [
    {
      id: `clave-${n}-titulo`,
      plantilla: 'centro',
      fase: 'vuelo',
      rotulo: `${CLAVE} · Título`,
      brief: `Portada de la clave ${n}, que el creador ha escrito él mismo. Título grande con la clave tal cual la escribió, y una entradilla con lo que se van a llevar. ${intencion}`,
      bloques: 0,
    },
    {
      id: `clave-${n}-teoria`,
      plantilla: 'banda',
      fase: 'vuelo',
      rotulo: `${CLAVE} · Teoría`,
      brief: `El cerebro RACIONAL. La información que sostiene la clave ${n}: datos, marcos, el porqué. Da autoridad. ${intencion}`,
      bloques: 4,
    },
    {
      id: `clave-${n}-historia`,
      plantilla: 'historia',
      fase: 'vuelo',
      rotulo: `${CLAVE} · Historia`,
      brief: `El cerebro LÍMBICO. Una historia, analogía, leyenda o caso de éxito que haga sentir la clave ${n} en vez de entenderla. Con detalle concreto, no genérica.`,
      bloques: 3,
      imagen: 'Una imagen de la historia o del caso',
    },
    {
      id: `clave-${n}-ejercicio`,
      plantilla: 'banda',
      fase: 'vuelo',
      rotulo: `${CLAVE} · Ejercicio`,
      brief: `El cerebro REPTILIANO. Un ejercicio breve o una pregunta que obligue a MOVERSE ahora: escribir algo, responder en el chat, decidir. Cambia la energía de la sala. Incluye un anclaje de precio ${ancla}, sin decir todavía el precio de la formación.`,
      bloques: 3,
    },
  ]
}

export const PUNTOS_POR_FASE = (fase: Fase) => PLAN.filter((p) => p.fase === fase)
