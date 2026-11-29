/**
 * LOS MENSAJES DEL GRUPO, DE PRINCIPIO A FIN.
 *
 * Cuatro fases y veinte piezas. No es una lista de ideas: cada una
 * tiene su día, su hora y su texto, y el día se calcula solo desde la
 * fecha del evento. Quien entra aquí no decide cuándo escribir, decide
 * qué retocar.
 *
 * El día CERO es el del evento. Los negativos son antes, los positivos
 * después. El carrito cierra el día +5.
 *
 * Los textos son plantillas: lo que va entre llaves se sustituye por
 * los datos de su lanzamiento. Si un dato falta, se ve el hueco entre
 * corchetes en vez de una frase rota.
 */

export type FaseCalentamiento = 'pre' | 'dia' | 'post' | 'despues'

/**
 * LAS CINCO PALANCAS.
 *
 * La regla madre del módulo: antes de escribir un mensaje hay que saber
 * qué palanca mueve. Si no hay palanca clara, el mensaje sobra.
 *
 * Esto no es decoración pedagógica. Es lo que permite que alguien
 * escriba sus propios mensajes cuando cambie de evento o de nicho, en
 * vez de depender para siempre de copiar veintitantas plantillas.
 */
export const REGLA_MADRE =
  'Recuerda que antes de escribir cualquier mensaje, has de hacerte una pregunta: ¿qué palanca muevo hoy? Si no hay palanca clara, el mensaje sobra.'

export type Palanca =
  | 'si-pequeno'
  | 'misterio'
  | 'espejo'
  | 'ver-a-otros'
  | 'voz-alta'
  | 'recordar'
  | 'cerrar'

export const PALANCAS: Record<Palanca, { nombre: string; que: string }> = {
  'si-pequeno': {
    nombre: 'El sí pequeño',
    que: 'Quien dice un sí pequeño hoy dice uno grande mañana. Un emoji, un voto, un clic. No pidas mucho, pide algo.',
  },
  misterio: {
    nombre: 'El misterio',
    que: 'Le enseñas la caja, no lo que hay dentro. Su cabeza empieza a buscar la respuesta antes de que llegues tú.',
  },
  espejo: {
    nombre: 'El espejo',
    que: 'Verse en un grupo de gente igual relaja y compromete. Rompe la sensación de estar solo en esto.',
  },
  'ver-a-otros': {
    nombre: 'Ver a otros ir',
    que: 'Si a otros les cambió algo, yo también voy. Prueba social, no promesa tuya.',
  },
  'voz-alta': {
    nombre: 'La voz alta',
    que: 'Lo que se declara delante de otros, se cumple. Votar en público es decirlo en voz alta.',
  },
  recordar: {
    nombre: 'Estar presente',
    que: 'No mueve a nadie por dentro, le quita una excusa por fuera: que se le pasara la hora.',
  },
  cerrar: {
    nombre: 'Cerrar la puerta',
    que: 'Lo que siempre está disponible no se decide nunca. Una fecha que se acaba obliga a elegir.',
  },
}

export interface Mensaje {
  id: string
  fase: FaseCalentamiento
  /** Qué mueve por dentro. Sin esto, el mensaje sobra. */
  palanca: Palanca
  /**
   * FUERA DEL NÚCLEO.
   *
   * Los que se quedan son doce. Para quien lanza por primera vez,
   * veintiséis mensajes no son un sistema, son una carga: se agobia,
   * manda la mitad mal y acaba sin mandar ninguno.
   *
   * Los marcados aquí NO se borran, se guardan. Son buenos y entran
   * solos el día que tengamos gente en su segundo o tercer
   * lanzamiento. Quitarles la marca es todo el trabajo.
   */
  reserva?: true
  /**
   * La estructura en dos o tres líneas, para que pueda escribir el
   * suyo cuando cambie de evento. La plantilla se copia; la fórmula se
   * aprende.
   */
  formula: string
  /**
   * Las encuestas nativas de WhatsApp.
   *
   * Son la pieza que faltaba: en un grupo unidireccional, donde solo
   * escribe el dueño, votar es lo único que puede hacer la gente
   * además de reaccionar. Y cada voto es un compromiso pequeño que
   * luego se cobra en asistencia.
   */
  encuesta?: { pregunta: string; opciones: string[] }
  /** Días respecto al evento. 0 es el día del evento. */
  dia: number
  /** Hora sugerida, o null si es la descripción del grupo. */
  hora: string | null
  titulo: string
  /** Para qué sirve este mensaje. Lo lee el cliente, no el grupo. */
  proposito: string
  plantilla: string
  /**
   * EL ENCARGO DE LA IMAGEN.
   *
   * No es la imagen: es lo que hay que pedirle a ChatGPT para que la
   * haga, con la foto de la persona adjunta y los colores de su marca
   * dentro. Solo lo llevan los mensajes que piden imagen; en los demás
   * una imagen sobra y encima le da trabajo.
   *
   * Va aquí la parte que cambia de un mensaje a otro. Lo que se repite
   * (el estilo, la paleta, el formato, las prohibiciones) se añade
   * después en un solo sitio, para que mejorarlo lo mejore en los doce.
   */
  imagen?: {
    encuadre: string
    rotulo: string
    /**
     * LA POSTURA, Y POR QUÉ MANDA.
     *
     * La cara se saca de la foto que adjunta la persona, pero el cuerpo
     * se dirige. Una foto de estudio mirando a cámara vale para todo y
     * por eso no dice nada: si el mensaje pone "faltan dos horas", la
     * mano tiene que estar diciendo dos. El gesto es la mitad del
     * mensaje y es lo que separa una foto de perfil de una campaña.
     */
    pose: string
    nota?: string
  }
}

export const FASES: { id: FaseCalentamiento; nombre: string; cuando: string }[] = [
  { id: 'pre', nombre: 'Antes del evento', cuando: 'Desde siete días antes' },
  { id: 'dia', nombre: 'El día del evento', cuando: 'De la mañana a la sala abierta' },
  { id: 'post', nombre: 'Del evento al cierre', cuando: 'Los cinco días de carrito' },
  { id: 'despues', nombre: 'Después del cierre', cuando: 'El día siguiente' },
]

export const MENSAJES: Mensaje[] = [
  // ─────────────── ANTES DEL EVENTO ───────────────
  {
    id: 'descripcion',
    palanca: 'si-pequeno',
    formula:
      'Qué es, cuándo es y qué se lleva. Acaba siempre con UNA acción pequeña: la alarma y el regalo.',
    fase: 'pre',
    dia: -7,
    hora: null,
    titulo: 'Descripción del grupo',
    proposito:
      'No es un mensaje: es el texto que se pone en la descripción del grupo. Quien entra lo lee antes que nada.',
    plantilla: `{evento}

{promesa}

📅 {fecha} · {hora}
⏰ Ponte una alarma AHORA con este día y esta hora. Es lo único que separa a quien entra de quien se entera al día siguiente.
📍 Es aquí dentro. No hace falta nada más.

Esto es lo que te llevas:
1. {clave1}
2. {clave2}
3. {clave3}

Guarda este grupo arriba del todo para no perderte el enlace de acceso.

🎁 TU PRIMER REGALO
Antes del evento ya te llevas algo. Rellena esto y te lo mando:
[pega aquí el enlace de tu formulario]

Son dos minutos y me sirve para preparar el evento pensando en ti.`,
  },
  {
    id: 'formulario',
    palanca: 'si-pequeno',
    formula:
      'Primero lo que gana, después lo que le pides. Y el motivo de contestar bien tiene que ser suyo, no tuyo.',
    fase: 'pre',
    dia: -7,
    hora: null,
    titulo: 'Entrada de tu formulario',
    proposito:
      'No es un mensaje del grupo: es el texto que va arriba de tu formulario del regalo, antes de la primera pregunta. Decide cuánta gente lo termina.',
    plantilla: `Aquí tienes tu primer regalo.

Algo que puedes usar hoy para {promesa}. No es un adelanto del evento, es tuyo pase lo que pase, aunque luego no puedas venir.

Para dártelo solo te pido dos minutos. Las preguntas de abajo las leo yo, una por una, y con eso preparo el directo. Si contestas en general, tendrás algo general. Si te mojas, tendrás algo tuyo.

Sé honesto. Aquí no te lee nadie más.`
  },
  {
    id: 'bienvenida',
    palanca: 'si-pequeno',
    formula:
      'Le das la bienvenida, le recuerdas el regalo y le pides UN gesto de un segundo. El primer sí es el que abre los demás.',
    fase: 'pre',
    dia: -7,
    hora: '10:00',
    titulo: 'Bienvenida',
    proposito:
      'El primero que leen. Dice dónde han entrado, qué va a pasar y qué tienen que hacer ahora.',
    plantilla: `Bienvenido a {evento}.

Soy {autor} y voy a estar por aquí estos días.

El {fecha} a las {hora} nos vemos en directo. Te voy a contar {promesa}

Dos cosas y te dejo:

1. Silencia el grupo si quieres, pero déjalo arriba. El enlace del directo se manda por aquí.
2. Reacciona a este mensaje con 🔥. Un segundo, y es la única forma que tengo de ver que estás ahí.

Nos vemos dentro.`,
    imagen: {
      encuadre:
        'de medio cuerpo, mirando a cámara con gesto tranquilo y seguro, ligeramente descentrada a la derecha',
      rotulo: 'BIENVENIDO',
      pose:
        'de pie, con los dos brazos abiertos y las palmas hacia delante, a la altura del pecho, como quien recibe a alguien en su casa. Sonrisa contenida, de las que no enseñan los dientes. Hombros bajos',
      nota: 'Abajo del todo y centrado, separado del rótulo por todo el alto de la imagen, el nombre del evento: «{evento}».',
    },
  },
  {
    id: 'pre-5',
    palanca: 'espejo',
    formula:
      'Nombra el problema con SUS palabras, no con las tuyas. Que piense "esto lo he pensado yo". Cero solución todavía.',
    fase: 'pre',
    dia: -5,
    hora: '10:00',
    titulo: 'El problema',
    proposito:
      'Poner delante el problema que trae a la gente. Todavía no se vende nada: se nombra lo que les pasa.',
    plantilla: `Una pregunta para empezar.

[El síntoma más reconocible de tu avatar, en una línea]

Si te ha pasado, no es que hagas poco. Es que nadie te enseñó [lo que tú enseñas].

El {fecha} lo vemos entero.`,
  },
  {
    id: 'encuesta-espejo',
    palanca: 'espejo',
    formula:
      'Una pregunta sobre DÓNDE está hoy, con cuatro respuestas que sean las cuatro situaciones reales de tu gente. Ninguna puede dar vergüenza de votar.',
    fase: 'pre',
    dia: -4,
    hora: '10:00',
    titulo: 'Encuesta · dónde estás hoy',
    proposito:
      'Encuesta nativa de WhatsApp. Al ver los votos descubre que hay más gente en su mismo punto, y eso baja la guardia. Deja de sentirse el único que no lo tiene resuelto.',
    encuesta: {
      pregunta: '¿Dónde estás hoy con esto?',
      opciones: [
        '[la situación más común de tu gente]',
        '[la segunda más común]',
        '[la de quien ya lo intentó y no le salió]',
        '[la de quien va más adelantado]',
      ],
    },
    plantilla: `Una pregunta rápida, y la respuesta la ve todo el grupo.

No hay respuesta mala. Y te vas a sorprender de cuánta gente está justo donde estás tú.`,
  },
  {
    id: 'pre-4',
    palanca: 'misterio',
    formula:
      'Señala el error que casi todos cometen sin decir cuál es el acierto. La respuesta la das en el directo.',
    fase: 'pre',
    dia: -3,
    hora: '10:00',
    titulo: 'El error que casi todos cometen',
    proposito:
      'Romper una creencia. Que entiendan que lo que están haciendo mal no es culpa suya.',
    plantilla: `Casi todo el mundo empieza por [el error habitual].

Y es lógico, porque es lo que se ve por todas partes.

El problema es que [por qué no funciona].

En el directo te enseño por dónde se empieza de verdad.

{fecha} a las {hora}.`,
  },
  {
    id: 'pre-3',
    reserva: true,
    palanca: 'ver-a-otros',
    formula:
      'Una historia real y corta de alguien que estaba donde están ellos. Lo que cambió, no lo que vendes.',
    fase: 'pre',
    dia: -3,
    hora: '10:00',
    titulo: 'Una historia',
    proposito:
      'Que te conozcan. Una escena tuya o de alguien a quien ayudaste, no un currículum.',
    plantilla: `Te cuento algo.

[Una escena concreta: dónde estabas, qué pasó, qué cambió]

Por eso hago lo que hago.

Y por eso el {fecha} te voy a contar exactamente cómo.`,
  },
  {
    id: 'pre-2',
    reserva: true,
    palanca: 'misterio',
    formula:
      'Las tres cosas que se lleva, en titular. Se enseña la caja, no lo de dentro.',
    fase: 'pre',
    dia: -2,
    hora: '10:00',
    titulo: 'Qué te llevas',
    proposito:
      'Vender el contenido del evento. Las tres claves, con el beneficio de cada una.',
    plantilla: `Pasado mañana nos vemos.

Esto es lo que te llevas:

1. {clave1}
2. {clave2}
3. {clave3}

Y una cosa más que te voy a contar solo ahí.

{fecha} · {hora}`,
    imagen: {
      encuadre:
        'de medio cuerpo, a la izquierda del encuadre, dejando la mitad derecha libre para el texto',
      rotulo: 'LO QUE TE LLEVAS',
      pose:
        'de pie, girada tres cuartos hacia el texto, con la mano más cercana abierta y la palma hacia arriba, presentándolo. La otra mano relajada a un lado',
      nota: 'A la derecha, tres líneas numeradas y muy cortas: 1, 2 y 3, sin escribir su contenido, solo los números con una raya al lado.',
    },
  },
  {
    id: 'encuesta-siembra',
    palanca: 'misterio',
    formula:
      'Una pregunta y tus tres claves como opciones. No se vota lo que ya se sabe, se vota lo que se quiere saber.',
    fase: 'pre',
    dia: -2,
    hora: '10:00',
    titulo: 'Encuesta · qué quieres descubrir',
    proposito:
      'Encuesta nativa de WhatsApp. Al votar, su cabeza se queda con la pregunta abierta y llega al directo queriendo la respuesta. Y de paso te dice qué clave le importa más.',
    encuesta: {
      pregunta: '¿Qué es lo que más ganas tienes de descubrir el {fecha}?',
      opciones: ['{clave1}', '{clave2}', '{clave3}'],
    },
    plantilla: `Antes del {fecha} quiero saber por dónde empezar.

Vota en la encuesta de aquí abajo. Lo más votado es por donde arranco el directo.`,
  },
  {
    id: 'testimonio',
    palanca: 'ver-a-otros',
    formula:
      'Alguien que estaba donde están ellos, qué hizo y qué cambió. Sin vender nada y sin nombrarte a ti más de lo justo.',
    fase: 'pre',
    dia: -1,
    hora: '10:00',
    titulo: 'Lo que se llevó otro',
    proposito:
      'El único mensaje donde no hablas tú. Manda un audio corto, de dos minutos, o una captura de lo que te escribió alguien que vino a un evento anterior. La prueba de otro vale más que tu promesa.',
    plantilla: `Mañana es el día. {fecha}, a las {hora}.

Te dejo lo que me escribió [nombre de la persona] después del último. No lo pongo para venderte nada, lo pongo porque estaba exactamente donde estás tú ahora.

[pega aquí su audio, su mensaje o la captura]

Mañana nos vemos. Pon la alarma ahora si no la tienes.`,
  },
  {
    id: 'pre-1',
    reserva: true,
    palanca: 'recordar',
    formula:
      'Mañana, la hora y una sola instrucción. Un mensaje que se lee de pie y en cinco segundos.',
    fase: 'pre',
    dia: -1,
    hora: '19:00',
    titulo: 'Mañana',
    proposito:
      'Recordatorio y compromiso. Que reserven el hueco de verdad y preparen con qué tomar notas.',
    plantilla: `Mañana es el día.

{fecha} a las {hora}.

Tres cosas para aprovecharlo:

1. Conéctate desde un sitio donde puedas estar tranquilo.
2. Ten algo para tomar notas. Vas a querer apuntar.
3. Entra puntual. Lo primero es lo que más te va a servir.

El enlace lo mando por aquí mañana.`,
    imagen: {
      encuadre:
        'de cuerpo entero o tres cuartos, pequeña dentro del encuadre, con mucho aire alrededor',
      rotulo: 'MAÑANA',
      pose:
        'de pie, quieta, las manos en los bolsillos, el peso en una pierna. La mirada al frente, serena, sin sonreír. Es la calma de quien ya lo tiene listo',
      nota: 'Debajo, en cuerpo pequeño: «{fecha} · {hora}».',
    },
  },

  // ─────────────── EL DÍA DEL EVENTO ───────────────
  {
    id: 'dia-manana',
    palanca: 'voz-alta',
    formula:
      'Hoy es hoy. Recuérdale la hora y pídele que lo diga con un gesto público.',
    fase: 'dia',
    dia: 0,
    hora: '09:00',
    titulo: 'Por la mañana',
    proposito: 'Abrir el día. Que sepan que es hoy antes de meterse en sus cosas.',
    plantilla: `Hoy es el día.

{hora} de esta tarde, aquí mismo.

{promesa}

Deja el hueco reservado. Nos vemos en unas horas.`,
    imagen: {
      encuadre:
        'de medio cuerpo, centrada, con la mirada al frente',
      rotulo: 'HOY',
      pose:
        'de pie, de frente, la barbilla ligeramente alta y una mano apoyada en el pecho. Gesto de compromiso, no de celebración',
      nota: 'Debajo, en cuerpo pequeño: «{hora}».',
    },
  },
  {
    id: 'encuesta-compromiso',
    palanca: 'voz-alta',
    formula:
      'Cómo llega HOY, con cuatro opciones. Las dos primeras son un compromiso en voz alta. Quien las vota, viene.',
    fase: 'dia',
    dia: 0,
    hora: '12:00',
    titulo: 'Encuesta · cómo llegas hoy',
    proposito:
      'Encuesta nativa de WhatsApp, y la que más asistencia mueve de todas. Votar delante de los demás es decirlo en voz alta, y lo que se dice en voz alta se cumple. Además te deja ver quién va a faltar, con nombre.',
    encuesta: {
      pregunta: '¿Cómo llegas al directo de hoy?',
      opciones: [
        'Con muchas ganas, llevo días esperándolo',
        'Cuaderno y hora bloqueada, ahí estaré',
        'Voy a intentarlo, ando liado',
        'Hoy no puedo en directo',
      ],
    },
    plantilla: `Hoy a las {hora}.

Vota cómo llegas. Y si has votado que hoy no puedes, escríbeme por privado y vemos.`,
  },
  {
    id: 'dia-3h',
    palanca: 'recordar',
    formula:
      'La cuenta atrás y nada más. Cuanto más cerca, más corto.',
    fase: 'dia',
    dia: 0,
    hora: '—  3 h antes',
    titulo: 'Quedan 3 horas',
    proposito: 'Primer aviso de cuenta atrás. Recordar qué se llevan.',
    plantilla: `Quedan 3 horas.

Recuerda lo que vamos a ver:

1. {clave1}
2. {clave2}
3. {clave3}

A las {hora}, aquí.`,
    imagen: {
      encuadre:
        'de perfil o tres cuartos, a un lado, ocupando menos de un tercio del encuadre',
      rotulo: '3 HORAS',
      pose:
        'de perfil, mirando su reloj de muñeca, con la muñeca girada hacia ella y el codo recogido. La cara concentrada, ni sonrisa ni tensión',
    },
  },
  {
    id: 'dia-2h',
    palanca: 'recordar',
    formula:
      'Una línea. La hora que falta y la promesa en seis palabras.',
    fase: 'dia',
    dia: 0,
    hora: '—  2 h antes',
    titulo: 'Quedan 2 horas',
    proposito: 'Mantener el grupo despierto. Corto y sin adornos.',
    plantilla: `2 horas.

Ve terminando lo que tengas entre manos y prepárate el hueco.

Esto no lo vas a querer ver a medias.`,
    imagen: {
      encuadre:
        'de perfil o tres cuartos, a un lado, ocupando menos de un tercio del encuadre',
      rotulo: '2 HORAS',
      pose:
        'de frente, levantando dos dedos, índice y corazón, a la altura del pecho, con el resto de la mano cerrada. La mirada directa a cámara, cejas ligeramente levantadas',
    },
  },
  {
    id: 'dia-1h',
    palanca: 'recordar',
    formula:
      'La última llamada antes del enlace. Aquí entra la razón para estar EN DIRECTO y no ver la grabación.',
    fase: 'dia',
    dia: 0,
    hora: '—  1 h antes',
    titulo: 'Queda 1 hora',
    proposito: 'La última hora es cuando más gente se cae. Aquí se recupera.',
    plantilla: `1 hora.

Coge algo para escribir.

Y ven en directo. Hay una parte que solo pasa ahí y que no va a estar en la grabación.`,
    imagen: {
      encuadre:
        'de medio cuerpo, más cerca que en las anteriores, para que la cuenta atrás se note también en el encuadre',
      rotulo: '1 HORA',
      pose:
        'de frente, levantando un solo dedo índice junto a la cara, gesto de atención. El cuerpo ligeramente inclinado hacia cámara, como quien va a decir algo importante',
    },
  },
  {
    id: 'dia-sala',
    palanca: 'recordar',
    formula:
      'El enlace, grande y solo. Todo lo demás estorba.',
    fase: 'dia',
    dia: 0,
    hora: '—  10 min antes',
    titulo: 'Abrimos sala',
    proposito: 'El enlace. Es el mensaje más importante de todo el calentamiento.',
    plantilla: `Abrimos 🔓

Entra ya y coge sitio:
[pega aquí el enlace del directo]

Empezamos en 10 minutos. Lo de hoy en directo no se repite ni se graba.`,
    imagen: {
      encuadre:
        'de medio cuerpo, mirando a cámara, con gesto de invitación',
      rotulo: 'ESTAMOS DENTRO',
      pose:
        'de perfil parcial, con un brazo extendido hacia el lado, la palma abierta hacia arriba, invitando a pasar. La cabeza girada a cámara con media sonrisa',
      nota: 'El rótulo, más grande que en las anteriores. Es el mensaje que más se mira.',
    },
  },
  {
    id: 'dia-empezado',
    palanca: 'recordar',
    formula:
      'Ya ha empezado. Que entrar tarde parezca mejor que no entrar.',
    fase: 'dia',
    dia: 0,
    hora: '—  al empezar',
    titulo: 'Hemos empezado',
    proposito: 'Rescatar a quien se ha despistado. Los primeros minutos aún se salvan.',
    plantilla: `Ya hemos empezado.

Todavía llegas:
[pega aquí el enlace del directo]

Entra y ponte al día en dos minutos.`,
  },

  // ─────────────── DEL EVENTO AL CIERRE ───────────────
  {
    id: 'post-1',
    palanca: 'cerrar',
    formula:
      'La grabación, con su fecha de caducidad puesta desde la primera línea.',
    fase: 'post',
    dia: 1,
    hora: '10:00',
    titulo: 'La grabación',
    proposito:
      'Quien no vino todavía puede entrar. Y quien vino, repasar. Con fecha de caducidad.',
    plantilla: `Ayer estuvo muy bien.

Te dejo la grabación por si te lo perdiste o quieres repasarlo:
[pega aquí el enlace de la grabación]

Está disponible hasta el {cierre}. Después se cae.

Y si ya has decidido dar el paso, aquí tienes todo:
[pega aquí tu enlace]`,
    imagen: {
      encuadre:
        'de medio cuerpo, a un lado, sobre un fondo liso',
      rotulo: 'LA GRABACIÓN',
      pose:
        'de pie, señalando hacia abajo con el índice, hacia donde estará el enlace. El otro brazo relajado. Gesto tranquilo, de quien enseña dónde está lo suyo',
      nota: 'Debajo, en cuerpo pequeño: «disponible hasta el {cierre}».',
    },
  },
  {
    id: 'post-2',
    palanca: 'espejo',
    formula:
      'Por qué AHORA y no dentro de seis meses. Habla de su coste de esperar, no de tu oferta.',
    fase: 'post',
    dia: 2,
    hora: '10:00',
    titulo: 'Por qué ahora',
    proposito: 'Trabajar la objeción del momento. La de "más adelante".',
    plantilla: `La duda de siempre no es si funciona.

Es si es el momento.

Y te digo una cosa: [por qué esperar sale más caro que empezar].

Hasta el {cierre}:
[pega aquí tu enlace]`,
  },
  {
    id: 'post-3',
    palanca: 'cerrar',
    formula:
      'Quedan 48 horas. Solo el dato y la consecuencia de dejarlo pasar.',
    fase: 'post',
    dia: 3,
    hora: '10:00',
    titulo: 'Faltan 48 horas',
    proposito: 'Primer aviso de cierre. Aquí empieza la cuenta atrás de verdad.',
    plantilla: `48 horas.

El {cierre} esto se cierra y no vuelve a abrirse hasta [cuándo].

Si lo estás pensando, este es el momento de decidir, no el viernes a las once de la noche.

[pega aquí tu enlace]`,
    imagen: {
      encuadre:
        'de medio cuerpo, centrada, con gesto serio y sereno',
      rotulo: '48 HORAS',
      pose:
        'de frente, brazos cruzados sobre el pecho, hombros abiertos, mandíbula relajada. Serena y firme. Nada de brazos cruzados a la defensiva, es postura de quien sostiene lo que dice',
    },
  },
  {
    id: 'post-4',
    palanca: 'ver-a-otros',
    formula:
      'Quién ya ha entrado y por qué. Sin nombres si no tienes permiso, pero con su motivo real.',
    fase: 'post',
    dia: 4,
    hora: '10:00',
    titulo: 'Quién ya está dentro',
    proposito:
      'Prueba social. Que vean que gente como ellos ya ha decidido.',
    plantilla: `[Nombre] entró el martes y ya ha [lo que ha hecho].

No tenía nada más que tú.

Solo decidió antes.

Mañana cerramos:
[pega aquí tu enlace]`,
  },
  {
    id: 'cierre-manana',
    palanca: 'cerrar',
    formula:
      'Último día, a la mañana. Que sepa que hoy se decide, no mañana.',
    fase: 'post',
    dia: 5,
    hora: '09:00',
    titulo: 'Último día · por la mañana',
    proposito: 'Abrir el último día. Sin dramatismo: un hecho.',
    plantilla: `Hoy es el último día.

Esta noche se cierra.

Si has llegado hasta aquí leyendo todo, ya sabes lo que quieres. Lo único que falta es decirlo.

[pega aquí tu enlace]`,
    imagen: {
      encuadre:
        'de tres cuartos, a un lado, con mucho aire',
      rotulo: 'ÚLTIMO DÍA',
      pose:
        'de tres cuartos, una mano en el bolsillo, la otra suelta, el cuerpo ligeramente girado y la mirada directa a cámara. Ni prisa ni súplica',
    },
  },
  {
    id: 'cierre-6h',
    palanca: 'cerrar',
    formula:
      'Seis horas. El dato, la hora exacta y el enlace.',
    fase: 'post',
    dia: 5,
    hora: '18:00',
    titulo: 'Último día · faltan 6 horas',
    proposito: 'La franja donde más se decide. Corto y con el enlace delante.',
    plantilla: `6 horas.

A medianoche se cierra y esto se acaba.

[pega aquí tu enlace]`,
    imagen: {
      encuadre:
        'de medio cuerpo, cerca, mirando a cámara',
      rotulo: '6 HORAS',
      pose:
        'de perfil, la mano abierta con la palma hacia cámara a la altura del hombro, como quien pide un momento de atención. El gesto sereno',
    },
  },
  {
    id: 'cierre-ultima',
    palanca: 'cerrar',
    formula:
      'La última. Corto, sereno y sin súplica. Cierras una puerta, no pides un favor.',
    fase: 'post',
    dia: 5,
    hora: '22:00',
    titulo: 'Última oportunidad',
    proposito:
      'El último. Sin culpa y sin súplica: la puerta se cierra y ya está.',
    plantilla: `Última llamada.

En dos horas cierro y me voy a dormir.

Si entras, mañana empezamos.
Si no, no pasa nada: seguiré por aquí.

[pega aquí tu enlace]`,
    imagen: {
      encuadre:
        'de medio cuerpo, en penumbra suave, con una sola luz lateral',
      rotulo: 'SE CIERRA',
      pose:
        'de frente, cerca, las manos juntas a la altura del pecho, los dedos entrelazados sin apretar. Mirada directa y tranquila. Es una despedida, no una amenaza',
    },
  },

  // ─────────────── DESPUÉS DEL CIERRE ───────────────
  {
    id: 'gracias',
    palanca: 'espejo',
    formula:
      'Gracias de verdad y qué viene después. El que no compró también lee esto.',
    fase: 'despues',
    dia: 6,
    hora: '11:00',
    titulo: 'Gracias y lo que viene',
    proposito:
      'Cerrar bien con quien no compró. Son los que vendrán al siguiente si les dejas buen sabor.',
    plantilla: `Se cerró anoche.

Gracias a todos los que habéis estado estos días, hayáis entrado o no.

A los que estáis dentro: nos vemos [cuándo empezáis].

A los que no: no os vayáis del grupo. Voy a seguir compartiendo cosas por aquí y [lo próximo que vas a hacer].

Nos leemos.`,
  },
]

export const POR_FASE = (f: FaseCalentamiento) => MENSAJES.filter((m) => m.fase === f)

/**
 * EL ENCARGO COMPLETO PARA CHATGPT.
 *
 * Lo que se repite en las doce imágenes vive aquí y solo aquí: el
 * estilo, la paleta, el formato y, sobre todo, las prohibiciones. Las
 * prohibiciones son la mitad del trabajo: sin ellas, ChatGPT devuelve
 * una foto de banco de imágenes con destellos dorados y un logo
 * inventado, que es exactamente lo contrario de elegante.
 *
 * La foto la adjunta la persona. Por eso el encargo empieza pidiendo
 * que respete su cara: sin esa línea, devuelve a otra persona.
 */
/**
 * EL MUNDO DE CADA MARCA.
 *
 * El fondo no se elige al azar ni se deja liso: sale del estilo que la
 * persona eligió en Marca externa. Una terapeuta de lujo callado y un
 * consultor editorial no pueden salir sobre el mismo muro, porque su
 * cliente no es el mismo y la foto es lo primero que lo dice.
 *
 * Si todavía no ha elegido estilo, entra el primero, que es el más
 * neutro de los seis y no desentona con nada.
 */
const ESCENAS: Record<string, { lugar: string; ropa: string }> = {
  callado: {
    lugar:
      'un interior cálido y desnudo de luz de tarde, paredes de yeso crudo, una cortina de lino moviéndose apenas, una pieza de cerámica fuera de foco. Nada de muebles reconocibles. El sitio se intuye, no se enseña',
    ropa: 'prendas de lino o punto fino en tonos crudos, sin estampados, sin logos, cuello limpio',
  },
  editorial: {
    lugar:
      'un estudio de revista, ventanal alto a un lado, una mesa larga con papel y nada más, el fondo desenfocado en gris papel. Arquitectura recta, cero adornos',
    ropa: 'camisa de algodón de buen caer o jersey liso, en blanco roto o tinta, planchada, silueta limpia',
  },
  'casa-noble': {
    lugar:
      'la biblioteca de una casa antigua, estanterías de madera oscura de suelo a techo muy desenfocadas, una lámpara cálida fuera de cuadro y un rayo de luz de ventana alta',
    ropa: 'prendas oscuras de buen tejido, lana o algodón grueso, sin brillos, con caída de sastrería',
  },
  botanico: {
    lugar:
      'un invernadero o un rincón de selva, hojas grandes muy desenfocadas al fondo, luz verde filtrada entre ellas, humedad en el aire. La vegetación acompaña, nunca invade',
    ropa: 'tejidos naturales en verdes apagados o crudos, holgados pero cuidados, sin estampado',
  },
  sol: {
    lugar:
      'arquitectura mediterránea de cal, un muro encalado con una sombra dura cruzándolo, un vano de arco fuera de foco, luz de última hora dorada y rasante',
    ropa: 'lino claro o algodón, tonos arena y hueso, manga arremangada, silueta relajada',
  },
  minimo: {
    lugar:
      'un muro liso de hormigón pulido o de yeso gris, sin una sola junta ni textura que distraiga, una sombra larga y limpia entrando desde un lado',
    ropa: 'una sola pieza lisa, negra o gris, sin cuello marcado, sin adornos, silueta recta',
  },
}

/**
 * EL ENCARGO DE LA IMAGEN.
 *
 * No es una descripción, es un briefing: el que le darías a un
 * fotógrafo y a un director de arte que no te conocen. Por eso va por
 * bloques y en imperativo, y por eso dice también lo que NO puede
 * salir: en un encargo visual, lo que prohíbes vale tanto como lo que
 * pides.
 *
 * Tres cosas mandan, en este orden:
 *   1. El texto se lee de un vistazo desde un móvil. Si no, no sirve.
 *   2. La cara es la suya, sacada de su foto. Reconocible o no vale.
 *   3. El cuerpo hace el gesto del mensaje, no una pose de catálogo.
 */
export function encargoDeImagen(
  m: Mensaje,
  d: {
    color: string
    fondo: string
    evento: string
    fecha: string
    hora: string
    cierre: string
    estilo?: string
  },
): string | null {
  if (!m.imagen) return null
  const sustituir = (t: string) =>
    t
      .replace(/\{evento\}/g, d.evento)
      .replace(/\{fecha\}/g, d.fecha)
      .replace(/\{hora\}/g, d.hora)
      .replace(/\{cierre\}/g, d.cierre)

  const escena = ESCENAS[d.estilo ?? 'callado'] ?? ESCENAS.callado

  return `Actúa como un director de arte y un fotógrafo de publicidad. Esto es un encargo, no una descripción: si algo no está aquí, no va en la imagen.

Adjunto una foto mía. De esa foto sale MI CARA, y solo mi cara: los rasgos, el peinado, el tono de piel y la edad. Tengo que ser reconocible al primer golpe de vista. El cuerpo, la ropa, la postura y el sitio NO salen de esa foto, los montas tú según lo que pongo abajo.

Formato: vertical, 1080 × 1350 px, para verse en un móvil dentro de un grupo de WhatsApp.

━━ 1. EL TEXTO, QUE MANDA SOBRE TODO ━━
El texto es el protagonista, no yo. Tiene que leerse entero de un vistazo desde un móvil sin acercarse.

Texto: «${m.imagen.rotulo}», en mayúsculas.

Tipografía de lujo y minimalista. Una de dos: una serif de alto contraste con remates finos y afilados, de revista de moda, o una sans-serif geométrica muy fina. Nada de letras redondeadas, gruesas, manuscritas ni de sistema. Muy separadas entre sí.

Tamaño grande: ocupa entre un tercio y la mitad del ancho. Si dudas, hazlo más grande.

Acabado metalizado, y esto es exacto: un degradado que cruza en diagonal, del tono más oscuro de ${d.color} en los bordes al más claro en el centro, con una franja de luz fina atravesando la mitad de cada letra, como metal cepillado bajo una luz de estudio.

Relieve: la letra está grabada en el material, como un estampado en seco de una papelería de lujo o un sello metálico sobre cartón grueso. Una luz muy fina en el canto de arriba, una sombra mínima y corta en el de abajo, y nada más. Relieve de imprenta cara, no de plantilla de 3D: si se nota que es un efecto, está mal.

Nada de dorado de plantilla, nada de biselados gruesos, nada de sombra proyectada lejos de la letra, nada de resplandor alrededor. El metal se ve por el degradado y por el canto, no por los efectos.

Colocación, y es un cartel, no una foto con letras encima: el rótulo va ARRIBA, centrado, con aire por encima. El texto pequeño, cuando lo haya, va ABAJO DEL TODO, centrado, separado del rótulo por todo el alto de la imagen. Yo quedo entre los dos. Si el bloque ADEMÁS pide otra colocación, manda ese.

Ni el rótulo ni el texto pequeño caen nunca encima de mi cara. Si caen sobre una zona con detalle, desenfoca más esa zona.

Si el rótulo es «BIENVENIDO» y en la foto que adjunto aparece una mujer, escríbelo «BIENVENIDA».

━━ 2. LA ESCENA ━━
${escena.lugar}.

Todo el fondo va desenfocado, con poca profundidad de campo, como un retrato de 85 mm a f/2. Se reconoce el lugar pero no distrae: yo y el texto estamos nítidos, lo demás está sugerido. Ningún elemento del fondo compite con las letras.

Luz de fotógrafo: una fuente grande y suave a un lado, sombras limpias y una separación clara entre yo y el fondo. Aire alrededor, mucho. La imagen tiene que parecer una campaña de una marca de relojes, no una foto de stock.

━━ 3. YO ━━
Ropa: ${escena.ropa}. Nada de logos, nada de estampados, nada de accesorios llamativos.

Postura: ${sustituir(m.imagen.pose)}.

La cara, y esto no cambia en ninguna imagen: firmeza, serenidad y seguridad. La calma de quien sabe lo que hace y no necesita demostrarlo. Mirada sostenida y tranquila, mandíbula relajada, hombros bajos, frente sin tensión. Ni sonrisa de foto de archivo, ni gesto duro, ni cara de esfuerzo. Si hay sonrisa, es leve y sin enseñar los dientes.

Encuadre: ${sustituir(m.imagen.encuadre)}.

El gesto es la mitad del mensaje. Si la postura y el texto no dicen lo mismo, la imagen está mal.

━━ 4. COLOR ━━
Toda la imagen vive en dos colores y sus variaciones:
· El fondo, en la familia de ${d.fondo}, apagado y sin saturar
· Las letras y cualquier detalle de luz, metalizados en ${d.color}

Ningún otro color saturado. La ropa y la escena van en tonos cercanos a esos dos, más claros o más oscuros. El color no grita: cuanto más callado, más caro se ve.${m.imagen.nota ? `

━━ 5. ADEMÁS ━━
${sustituir(m.imagen.nota)} En cuerpo mucho más pequeño que el texto principal, sin metalizar, sin competir con él.` : ''}

━━ NADA DE ESTO ━━
Sin marcas de agua. Sin logos inventados. Sin emojis. Sin destellos, brillos, partículas, purpurina ni degradados dorados de plantilla. Sin marcos, líneas decorativas ni adornos. Sin gente que no sea yo. Sin manos deformes ni dedos de más, cuida especialmente las manos. Sin texto que no te haya pedido, y sin una sola falta de ortografía en español.`
}
