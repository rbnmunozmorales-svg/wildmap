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
  ruta?: string
}

export const TAREAS: Tarea[] = [
  {
    id: 'termina_tu_oferta',
    fase: 'semana_estrategica',
    titulo: 'Termina tu oferta',
    porQue: 'Es lo primero de todo. Del evento no sale nada si todavía no sabes qué vas a vender después ni a qué precio.',
    dias: -31,
    propuesto: true,
    ruta: '/mi-lanzamiento/oferta',
  },
  {
    id: 'define_el_objetivo_de_tu_lanzamiento',
    fase: 'semana_estrategica',
    titulo: 'Define el objetivo de tu lanzamiento',
    porQue: 'Tres cifras: la pésima, la óptima y la ideal. Sin un número, no sabrás si ha ido bien.',
    dias: -30,
    propuesto: true,
    ruta: '/post-lanzamiento',
  },
  {
    id: 'elige_la_fecha_y_la_hora_de_tu_evento',
    fase: 'semana_estrategica',
    titulo: 'Elige la fecha y la hora de tu evento',
    porQue: 'Es la fecha que manda sobre todas las demás de esta lista.',
    dias: -29,
    propuesto: true,
    ruta: '/mi-lanzamiento/evento',
  },
  {
    id: 'decide_la_tematica_de_tu_evento',
    fase: 'semana_estrategica',
    titulo: 'Decide la temática de tu evento',
    porQue: 'Sale de tu oferta: el evento tiene que dejar a la gente lista para quererla.',
    dias: -28,
    propuesto: true,
    ruta: '/mi-lanzamiento/evento',
  },
  {
    id: 'escribe_la_estructura_de_tu_evento',
    fase: 'semana_estrategica',
    titulo: 'Escribe la estructura de tu evento',
    porQue: 'Qué cuentas, en qué orden y con qué se queda quien asiste. De aquí saldrán los copys y los creativos.',
    dias: -26,
    propuesto: true,
    ruta: '/slides',
  },
  {
    id: 'ten_listas_tus_diapositivas',
    fase: 'semana_estrategica',
    titulo: 'Ten listas tus diapositivas',
    porQue: 'Con la estructura cerrada, montarlas es mecánico. Sin ella, es un folio en blanco.',
    dias: -24,
    propuesto: true,
    ruta: '/slides',
  },
  {
    id: 'contrata_y_configura_tu_sala',
    fase: 'montaje_del_sistema',
    titulo: 'Contrata y configura tu sala',
    porQue: 'Déjala configurada y guarda el enlace: lo vas a necesitar en todo lo demás.',
    dias: -23,
    propuesto: true,
  },
  {
    id: 'publica_tu_web_de_captacion',
    fase: 'montaje_del_sistema',
    titulo: 'Publica tu web de captación',
    porQue: 'Es donde mandas a todo el mundo. Sin ella no hay dónde registrarse.',
    dias: -22,
    propuesto: true,
    ruta: '/landing/captacion',
  },
  {
    id: 'abre_tu_grupo_de_whatsapp',
    fase: 'montaje_del_sistema',
    titulo: 'Abre tu grupo de WhatsApp',
    porQue: 'Con foto, descripción y configuración. Es donde vive tu gente hasta el evento.',
    dias: -21,
    propuesto: true,
    ruta: '/whatsapp',
  },
  {
    id: 'prepara_el_entregable_de_hype_del_grupo',
    fase: 'montaje_del_sistema',
    titulo: 'Prepara el entregable de hype del grupo',
    porQue: 'Lo que reciben al entrar. Convierte un registro en alguien que ya te debe algo. Si no lo tienes, salta este paso.',
    dias: -20,
    propuesto: true,
  },
  {
    id: 'conecta_el_sistema',
    fase: 'montaje_del_sistema',
    titulo: 'Conecta el sistema',
    porQue: 'Que quien se registre entre solo en el grupo y en tu lista, sin que tú hagas nada.',
    dias: -19,
    propuesto: true,
  },
  {
    id: 'prueba_el_circuito_de_principio_a_fin',
    fase: 'montaje_del_sistema',
    titulo: 'Prueba el circuito de principio a fin',
    porQue: 'Regístrate tú mismo con otro correo y comprueba que llega todo.',
    dias: -18,
    propuesto: true,
  },
  {
    id: 'define_tu_campana_y_tu_presupuesto',
    fase: 'fase_de_captacion',
    titulo: 'Define tu campaña y tu presupuesto',
    porQue: 'A quién le vas a hablar, con cuánto dinero y durante cuántos días.',
    dias: -17,
    propuesto: true,
    ruta: '/mi-lanzamiento/captacion',
  },
  {
    id: 'crea_los_creativos_de_tus_anuncios',
    fase: 'fase_de_captacion',
    titulo: 'Crea los creativos de tus anuncios',
    porQue: 'Salen de la estructura de tu evento, no de la nada. Por eso van después.',
    dias: -15,
    propuesto: true,
    ruta: '/mi-lanzamiento/captacion',
  },
  {
    id: 'escribe_los_copys_de_tus_anuncios',
    fase: 'fase_de_captacion',
    titulo: 'Escribe los copys de tus anuncios',
    porQue: 'Habla del evento y del problema que resuelve, nunca de tu producto.',
    dias: -13,
    propuesto: true,
    ruta: '/mi-lanzamiento/captacion',
  },
  {
    id: 'deja_la_campana_montada_y_lista_para_pub',
    fase: 'fase_de_captacion',
    titulo: 'Deja la campaña montada y lista para publicar',
    porQue: 'Todo cargado y revisado. Mañana solo hay que darle al botón.',
    dias: -11,
    propuesto: true,
  },
  {
    id: 'arranca_el_trafico_de_pago',
    fase: 'fase_de_captacion',
    titulo: 'Arranca el tráfico de pago',
    porQue: 'Diez días antes del evento. Toda la publicidad tiene que estar terminada hoy, porque a partir de aquí ya no da tiempo a crear nada.',
    dias: -10,
    ruta: '/mi-lanzamiento/captacion',
  },
  {
    id: 'empieza_a_publicar_contenido_organico_ca',
    fase: 'fase_de_captacion',
    titulo: 'Empieza a publicar contenido orgánico cada día',
    porQue: 'En tus redes, en grupos y en comunidades. Es gratis y es lo que menos se hace.',
    dias: -10,
    propuesto: true,
  },
  {
    id: 'invita_a_mano_una_a_una_a_toda_persona_q',
    fase: 'fase_de_captacion',
    titulo: 'Invita a mano, una a una, a toda persona que pueda ser tu cliente',
    porQue: 'Uno a uno. Es lo que más llena y lo que más pereza da.',
    dias: -8,
    propuesto: true,
  },
  {
    id: 'manda_tus_correos_de_captacion',
    fase: 'fase_de_captacion',
    titulo: 'Manda tus correos de captación',
    porQue: 'A tu lista de siempre. Ya te conocen, son los que más fácil entran.',
    dias: -7,
    propuesto: true,
    ruta: '/email',
  },
  {
    id: 'calienta_el_grupo_cada_dia',
    fase: 'fase_de_captacion',
    titulo: 'Calienta el grupo cada día',
    porQue: 'Quien no habla en el grupo antes del evento, no aparece el día del evento.',
    dias: -5,
    propuesto: true,
    ruta: '/mi-lanzamiento/calentamiento',
  },
  {
    id: 'repasa_tu_estructura_y_tu_oferta',
    fase: 'fase_de_captacion',
    titulo: 'Repasa tu estructura y tu oferta',
    porQue: 'En voz alta y cronometrado. El día del evento no se improvisa.',
    dias: -2,
    propuesto: true,
    ruta: '/slides',
  },
  {
    id: 'manda_los_recordatorios_y_prueba_la_sala',
    fase: 'fase_de_captacion',
    titulo: 'Manda los recordatorios y prueba la sala',
    porQue: 'Audio, vídeo, pantalla compartida y el enlace. Todo probado hoy, no mañana.',
    dias: -1,
    propuesto: true,
  },
  {
    id: 'dale_a_grabar',
    fase: 'fase_de_lanzamiento',
    titulo: 'Dale a grabar',
    porQue: 'Lo más fácil de olvidar y lo más caro de perder.',
    dias: 0,
  },
  {
    id: 'da_tu_evento',
    fase: 'fase_de_lanzamiento',
    titulo: 'Da tu evento',
    porQue: 'Un solo día. Todo lo que has preparado cabe aquí dentro.',
    dias: 0,
  },
  {
    id: 'abre_la_venta_antes_de_despedirte',
    fase: 'fase_de_lanzamiento',
    titulo: 'Abre la venta antes de despedirte',
    porQue: 'Comparte el enlace de reserva de llamada mientras siguen en la sala. Si se van, no vuelven.',
    dias: 0,
  },
  {
    id: 'celebra_lo_que_acabas_de_hacer',
    fase: 'fase_de_lanzamiento',
    titulo: 'Celebra lo que acabas de hacer',
    porQue: 'Sin importar el resultado. Has hecho lo que el 99 % no hace.',
    dias: 1,
    propuesto: true,
  },
  {
    id: 'manda_la_grabacion_a_quien_no_vino',
    fase: 'fase_de_lanzamiento',
    titulo: 'Manda la grabación a quien no vino',
    porQue: 'Con fecha de caducidad, para que la vean de verdad.',
    dias: 1,
    propuesto: true,
  },
  {
    id: 'contacta_uno_a_uno_con_todos_los_inscrit',
    fase: 'fase_de_lanzamiento',
    titulo: 'Contacta uno a uno con todos los inscritos',
    porQue: 'Para pedirles su opinión, invitarles al replay o agendar la llamada.',
    dias: 2,
    propuesto: true,
  },
  {
    id: 'haz_tus_llamadas_de_venta',
    fase: 'fase_de_lanzamiento',
    titulo: 'Haz tus llamadas de venta',
    porQue: 'Aquí es donde se cobra. Todo lo anterior era para llegar hasta aquí.',
    dias: 3,
    propuesto: true,
    ruta: '/ventas/ofrenda',
  },
  {
    id: 'cierra_el_carrito',
    fase: 'fase_de_lanzamiento',
    titulo: 'Cierra el carrito',
    porQue: 'En la fecha que dijiste. Si la mueves, la próxima vez nadie te creerá.',
    dias: 7,
    propuesto: true,
  },
  {
    id: 'mete_tus_numeros_y_mira_que_mejorar',
    fase: 'post_lanzamiento',
    titulo: 'Mete tus números y mira qué mejorar',
    porQue: 'Inversión, registros, asistentes, llamadas y ventas. Sin esto no sabrás qué repetir.',
    dias: 8,
    propuesto: true,
    ruta: '/post-lanzamiento',
  },
  {
    id: 'da_todo_por_los_clientes_que_han_entrado',
    fase: 'post_lanzamiento',
    titulo: 'Da todo por los clientes que han entrado',
    porQue: 'La entrega es lo que hace que el siguiente lanzamiento sea más fácil.',
    dias: 9,
    propuesto: true,
  },
  {
    id: 'pon_la_fecha_del_siguiente',
    fase: 'post_lanzamiento',
    titulo: 'Pon la fecha del siguiente',
    porQue: 'El mejor momento para decidirla es ahora, con los números delante.',
    dias: 10,
    propuesto: true,
    ruta: '/mi-lanzamiento/evento',
  },
]

/** El día que arranca el tráfico de pago. Ancla del método, no se mueve. */
export const DIA_CAPTACION = -10
