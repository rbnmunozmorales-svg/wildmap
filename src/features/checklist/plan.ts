/**
 * EL PLAN DEL LANZAMIENTO · todo contado hacia atrás desde el evento.
 *
 * GENERADO desde la herramienta con la que Rubén afina la estructura:
 * `Producto/3. 11.10K/checklist-editable.html`. Si cambia allí, se
 * vuelve a traer aquí, para que no haya dos verdades.
 *
 * EL ANCLA ES SUYA: el tráfico de pago arranca 10 días antes del
 * evento, y toda la publicidad tiene que estar terminada ese día. Y
 * la cadena también: de la oferta sale el evento, del evento salen la
 * web, los copys y los creativos.
 *
 * Los colores los eligió él: negro la semana estratégica, verde el
 * montaje, azul la captación y oro metalizado el lanzamiento, que va
 * del día del evento al cierre del carrito.
 *
 * El evento es de UN SOLO DÍA.
 *
 * Este fichero NO lleva 'use server': ahí solo pueden exportarse
 * funciones asíncronas.
 */

export interface Fase {
  id: string
  nombre: string
  /** El color con el que se pinta en el calendario. */
  color: string
  /** El objetivo del bloque, en las palabras de Rubén. */
  proposito: string
}

export const FASES: Fase[] = [
  {
    id: 'semana_estrategica',
    nombre: 'SEMANA ESTRATÉGICA',
    color: '#1A1A1C',
    proposito:
      'Salir de aquí sabiendo qué vendes, a quién, qué evento vas a dar y qué día. Todo lo demás del lanzamiento se construye encima de estas decisiones, así que si esto no está cerrado, lo de abajo no se puede ni empezar.',
  },
  {
    id: 'montaje_del_sistema',
    nombre: 'MONTAJE DEL SISTEMA',
    color: '#1A6B4A',
    proposito:
      'Dejar montado el circuito por el que va a entrar la gente: dónde se registran, dónde aterrizan y qué reciben. Cuando arranque la captación tiene que funcionar solo, sin que tú toques nada.',
  },
  {
    id: 'fase_de_captacion',
    nombre: 'FASE DE CAPTACIÓN',
    color: '#1A5080',
    proposito:
      'Llenar el evento. Empieza diez días antes con el tráfico de pago y no para hasta el día anterior, sumando contenido, correos, invitaciones a mano y el calentamiento del grupo.',
  },
  {
    id: 'fase_de_lanzamiento',
    nombre: 'FASE DE LANZAMIENTO',
    color: 'linear-gradient(135deg,#8B6215 0%,#C79B4A 35%,#F4D47F 55%,#A67A2C 100%)',
    proposito:
      'Dar el evento y vender. Va del día del evento al cierre del carrito, y aquí es donde se cobra todo el trabajo de las semanas anteriores.',
  },
  {
    id: 'post_lanzamiento',
    nombre: 'POST-LANZAMIENTO',
    color: '#B8B2A8',
    proposito:
      'Convertir este lanzamiento en el siguiente. Los números, la entrega a quien ha entrado y la fecha del próximo, decidida con los datos delante y no de memoria.',
  },
]

export interface Tarea {
  id: string
  fase: string
  titulo: string
  /** Por qué existe. Una frase, no un manual. */
  porQue?: string
  /** Días respecto al evento. Negativo es antes, 0 es el día del evento. */
  dias: number
  /** true si el día lo propone la herramienta y se puede mover. */
  propuesto?: boolean
  /**
   * La pantalla donde se hace.
   *
   * Nueve de las treinta y cuatro no la tienen, y es correcto: dar el
   * evento, darle a grabar o celebrarlo no pasan aquí dentro. Antes de
   * inventarles un destino, es mejor que no lo tengan: un botón que
   * lleva a una pantalla que no hace ese trabajo es peor que no tener
   * botón.
   */
  ruta?: string
  /** Lo que dice el enlace. Por defecto, "Hacerlo ahora". */
  textoRuta?: string
}

/**
 * LA PLANTILLA DEL EVENTO, EN UN SOLO SITIO.
 *
 * La usan la clase del módulo Evento y la tarea del plan de acción. Si
 * algún día cambia, se cambia aquí y cambia en los dos.
 *
 * ⚠️ TIENE QUE SER UN ENLACE DE PLANTILLA DE CANVA, no uno de ver ni
 * uno de editar. El de plantilla le crea a cada persona SU copia y
 * deja intacto el original. Se saca en Canva desde Compartir, Más,
 * Enlace de plantilla.
 */
export const PLANTILLA_EVENTO = 'https://canva.link/gnzpyq7nnvae7x9'

export const TAREAS: Tarea[] = [
  {
    id: 'termina_tu_oferta',
    fase: 'semana_estrategica',
    titulo: 'Termina tu oferta',
    porQue:
      'Es lo primero de todo. Del evento no sale nada si todavía no sabes qué vas a vender después ni a qué precio.',
    dias: -31,
    propuesto: true,
    ruta: '/mi-lanzamiento/oferta',
  },
  {
    id: 'decide_la_tematica_de_tu_evento',
    fase: 'semana_estrategica',
    titulo: 'Diseña la promesa de tu evento',
    porQue:
      'Es el gancho: lo que promete el evento y lo que hace que alguien se registre. Sale de tu oferta.',
    dias: -28,
    propuesto: true,
    ruta: '/mi-lanzamiento/evento',
  },
  {
    id: 'escribe_la_estructura_de_tu_evento',
    fase: 'semana_estrategica',
    titulo: 'Escribe tu estructura',
    porQue:
      'Qué cuentas, en qué orden y con qué se queda quien asiste. De aquí saldrán los copys y los creativos.',
    dias: -26,
    propuesto: true,
    // La plantilla de Canva, que es donde se escribe de verdad la
    // estructura. Las cinco respuestas siguen en Tu evento, pero el
    // esqueleto de los tres días se monta ahí.
    ruta: PLANTILLA_EVENTO,
    textoRuta: 'Abrir la plantilla',
  },
  {
    id: 'ten_listas_tus_diapositivas',
    fase: 'semana_estrategica',
    titulo: 'Monta tus diapositivas',
    porQue:
      'Con la estructura cerrada, montarlas es mecánico. Sin ella, es un folio en blanco. La plantilla está en la clase del módulo.',
    dias: -24,
    propuesto: true,
    ruta: '/formacion/evento',
  },
  {
    id: 'contrata_y_configura_tu_sala',
    fase: 'montaje_del_sistema',
    titulo: 'Configura tu sala de Zoom',
    porQue:
      'Déjala configurada y guarda el enlace: lo vas a necesitar en todo lo demás.',
    dias: -23,
    propuesto: true,
  },
  {
    id: 'abre_tu_grupo_de_whatsapp',
    fase: 'montaje_del_sistema',
    titulo: 'Crea tu grupo de WhatsApp',
    porQue:
      'Con foto, descripción y configuración. Es donde vive tu gente hasta el evento.',
    dias: -22,
    propuesto: true,
    ruta: '/whatsapp',
  },
  {
    id: 'prepara_el_entregable_de_hype_del_grupo',
    fase: 'montaje_del_sistema',
    titulo: 'Prepara el regalo de captación',
    porQue:
      'Si lo tienes. Es lo que reciben al entrar y convierte un registro en alguien que ya te debe algo.',
    dias: -21,
    propuesto: true,
    ruta: '/mi-lanzamiento/calentamiento',
  },
  {
    id: 'publica_tu_web_de_captacion',
    fase: 'montaje_del_sistema',
    titulo: 'Monta tu web de captación',
    porQue:
      'Es donde mandas a todo el mundo. Sin ella no hay dónde registrarse.',
    dias: -20,
    propuesto: true,
    ruta: '/landing/captacion',
  },
  {
    id: 'prueba_el_circuito_de_principio_a_fin',
    fase: 'montaje_del_sistema',
    titulo: 'Prueba el circuito',
    porQue:
      'Regístrate tú mismo con otro correo y comprueba que llega todo.',
    dias: -19,
    propuesto: true,
    ruta: '/landing/captacion',
  },
  {
    id: 'formulario_agendar_llamada',
    fase: 'montaje_del_sistema',
    titulo: 'Crea el formulario de agendar llamada',
    porQue:
      'Donde reservan la llamada contigo. Sin él, el evento termina y no hay dónde mandar a quien quiere comprar.',
    dias: -18,
    propuesto: true,
  },
  {
    id: 'prepara_el_onboarding',
    fase: 'montaje_del_sistema',
    titulo: 'Prepara el proceso de onboarding',
    porQue:
      'Qué pasa desde que alguien te paga hasta que entra. Se prepara antes de vender, no después de haber vendido.',
    dias: -17,
    propuesto: true,
  },
  {
    id: 'define_tu_campana_y_tu_presupuesto',
    fase: 'fase_de_captacion',
    titulo: 'Diseña tu estrategia de captación de pago',
    porQue:
      'A quién le vas a hablar, con cuánto dinero y durante cuántos días.',
    dias: -16,
    propuesto: true,
    ruta: '/formacion/captacion',
  },
  {
    id: 'crea_los_creativos_de_tus_anuncios',
    fase: 'fase_de_captacion',
    titulo: 'Crea los creativos y los copys de los anuncios',
    porQue:
      'Salen de la estructura de tu evento, no de la nada. El copy habla del evento y del problema que resuelve, nunca de tu producto.',
    dias: -15,
    propuesto: true,
    ruta: '/formacion/captacion',
  },
  {
    id: 'crea_cuenta_business_manager',
    fase: 'fase_de_captacion',
    titulo: 'Crea tu cuenta en Business Manager',
    porQue:
      'Créala y verifícala antes. Abrirla el mismo día que quieres empezar a anunciarte es la forma más rápida de perder días.',
    dias: -14,
    propuesto: true,
  },
  {
    id: 'deja_la_campana_montada_y_lista_para_pub',
    fase: 'fase_de_captacion',
    titulo: 'Monta la campaña en Business Manager',
    porQue:
      'Todo cargado y revisado. Mañana solo hay que darle al botón.',
    dias: -12,
    propuesto: true,
    ruta: '/formacion/captacion',
  },
  {
    id: 'empieza_a_publicar_contenido_organico_ca',
    fase: 'fase_de_captacion',
    titulo: 'Crea tu estrategia de captación orgánica',
    porQue:
      'En tus redes, en grupos y en comunidades. Es gratis y es lo que menos se hace.',
    dias: -11,
    propuesto: true,
  },
  {
    id: 'calienta_el_grupo_cada_dia',
    fase: 'fase_de_captacion',
    titulo: 'Prepara los copys del grupo de WhatsApp',
    porQue:
      'Déjalos escritos antes. Quien no habla en el grupo antes del evento, no aparece el día del evento.',
    dias: -8,
    propuesto: true,
    ruta: '/mi-lanzamiento/calentamiento',
  },
  {
    id: 'manda_los_recordatorios_y_prueba_la_sala',
    fase: 'fase_de_captacion',
    titulo: 'Prueba la sala de Zoom y ensaya el evento',
    porQue:
      'Audio, vídeo, pantalla compartida y el enlace. Y el evento entero en voz alta y cronometrado.',
    dias: -1,
    propuesto: true,
    // Esto se hace en Zoom y con la plantilla delante, no en WildMap.
    // Antes llevaba a /presentacion, la pantalla de las diapositivas
    // automáticas que está retirada.
    ruta: PLANTILLA_EVENTO,
    textoRuta: 'Abrir la plantilla',
  },
  {
    id: 'dale_a_grabar',
    fase: 'fase_de_lanzamiento',
    titulo: 'Graba el evento',
    porQue:
      'Lo más fácil de olvidar y lo más caro de perder.',
    dias: 0,
    propuesto: true,
  },
  {
    id: 'da_tu_evento',
    fase: 'fase_de_lanzamiento',
    titulo: 'Confía, imparte tu evento como te has preparado y disfruta vendiendo',
    porQue:
      'Todo lo que has preparado cabe aquí dentro. Y abre la venta antes de despedirte, mientras siguen en la sala: si se van, no vuelven.',
    dias: 0,
    propuesto: true,
  },
  {
    id: 'celebra_lo_que_acabas_de_hacer',
    fase: 'fase_de_lanzamiento',
    titulo: 'Celebra el paso que has dado',
    porQue:
      'Sin importar el resultado. Has hecho lo que el 99 % no hace.',
    dias: 1,
    propuesto: true,
  },
  {
    id: 'manda_la_grabacion_a_quien_no_vino',
    fase: 'post_lanzamiento',
    titulo: 'Prepara la grabación',
    porQue:
      'Recórtala, súbela y mándala con fecha de caducidad, para que la vean de verdad.',
    dias: 1,
    propuesto: true,
  },
  {
    id: 'revisa_tu_estructura_de_ventas',
    fase: 'post_lanzamiento',
    titulo: 'Revisa tu estructura de ventas',
    porQue:
      'Antes de llamar a nadie. Repasa tu guion y qué vas a preguntar en cada fase.',
    dias: 2,
    propuesto: true,
    ruta: '/ventas/ofrenda',
  },
  {
    id: 'haz_tus_llamadas_de_venta',
    fase: 'post_lanzamiento',
    titulo: 'Cierra las ventas de los inscritos',
    porQue:
      'Uno a uno, hasta el último. Aquí es donde se cobra: todo lo anterior era para llegar hasta aquí.',
    dias: 3,
    propuesto: true,
    ruta: '/ventas/ofrenda',
  },
  {
    id: 'cierra_el_carrito',
    fase: 'post_lanzamiento',
    titulo: 'Cierra el carrito',
    porQue:
      'En la fecha que dijiste. Si la mueves, la próxima vez nadie te creerá.',
    dias: 6,
    propuesto: true,
  },
  {
    id: 'despidete_sembrando',
    fase: 'post_lanzamiento',
    titulo: 'Despídete sembrando',
    porQue:
      'Cierra el ciclo con tu grupo y siembra lo que viene. La última impresión decide si vuelven al siguiente.',
    dias: 7,
    propuesto: true,
    ruta: '/whatsapp',
  },
  {
    id: 'mete_tus_numeros_y_mira_que_mejorar',
    fase: 'post_lanzamiento',
    titulo: 'Mete tus números',
    porQue:
      'Inversión, registros, asistentes, llamadas y ventas. Sin esto no sabrás qué repetir.',
    dias: 8,
    propuesto: true,
    ruta: '/post-lanzamiento',
  },
  {
    id: 'pon_la_fecha_del_siguiente',
    fase: 'post_lanzamiento',
    titulo: 'Decide la siguiente fecha',
    porQue:
      'El mejor momento para decidirla es ahora, con los números delante.',
    dias: 9,
    propuesto: true,
    ruta: '/mi-lanzamiento/checklist',
  },
]

/** El día que arranca el tráfico de pago. Ancla del método, no se mueve. */
export const DIA_CAPTACION = -10
