/**
 * UNA DIAPOSITIVA.
 *
 * La misma forma para las cincuenta. No hay un tipo por plantilla:
 * hay un tipo con huecos, y cada plantilla usa los que necesita.
 *
 * Eso es lo que permite que el presentador sea UN componente y no
 * quince, y que añadir una diapositiva sea añadir un objeto.
 */
export interface Diapositiva {
  /** Estable entre regeneraciones: por él se conservan las imágenes. */
  id: string
  fase: Fase
  /** Qué es esta diapositiva. Lo ve el creador, no la sala. */
  rotulo: string
  /** Lo que se lee en grande. */
  titulo: string
  /** La línea de debajo, cuando hace falta. */
  entradilla?: string
  /**
   * Lo que se va revelando con cada clic. Vacío en las de portada.
   *
   * Se revela de uno en uno a propósito: una diapositiva con cinco
   * puntos a la vista se lee entera en dos segundos y la sala deja de
   * escuchar al que habla.
   */
  bloques: string[]
  /** El guion del que presenta. No se proyecta. */
  nota?: string
  /** Cifra grande, para precio y anclajes. */
  cifra?: string
  /**
   * El hueco de imagen propia, con lo que debería mostrarse ahí.
   *
   * `modo` dice dónde va. De fondo ocupa la lámina entera y el texto va
   * encima, que es lo que se quiere en una portada. A un lado, la
   * lámina se parte en dos y la imagen se ve entera, que es lo que se
   * quiere en un caso de éxito o en un mockup. Sin `modo`, fondo: es
   * como funcionaban las que ya existen.
   */
  imagen?: {
    descripcion: string
    url?: string
    modo?: ColocacionImagen
    /**
     * ENTERA O RECORTADA.
     *
     * Una foto de alguien se recorta sin pena, lo que importa es la
     * cara. Un mockup no: recortarle el borde a un portátil lo deja
     * en un trozo de portátil, y el entregable deja de parecer una
     * cosa que se puede tocar. Con esto se ve completo, centrado y
     * sobre el fondo de la lámina.
     */
    entera?: boolean
    /** Con qué versión del generador se pintó. Ver `pintar.ts`. */
    gen?: number
  }
  /**
   * LA LÍNEA PEQUEÑA DEL PIE.
   *
   * Donde va el valor suelto de un entregable. Cada lámina deja caer
   * su número y para cuando llega el desglose la sala ya lo ha sumado
   * sola, así que el total no sorprende: confirma.
   */
  apunte?: string
  /**
   * Cómo se coloca el texto en la lámina.
   *
   * Sin esto, todas las láminas escriben igual, y la que lleva dos
   * líneas se ve tan pequeña como la que lleva diez. Son tres mandos y
   * ninguno más: cuánto ocupa, dónde se apoya y cómo se alinea.
   */
  texto?: {
    tamano?: 'S' | 'M' | 'L'
    vertical?: 'arriba' | 'centro' | 'abajo'
    alineacion?: 'izquierda' | 'centro'
  }
  /**
   * Qué marca cada punto de la lista.
   *
   * No es adorno: en una lámina de errores, una cruz dice en medio
   * segundo lo que la frase tarda tres en decir. Y en una de lo que se
   * llevan, la marca de visto hace el mismo trabajo al revés.
   */
  vinetas?: Vineta
  /**
   * LO QUE SE HA COLOCADO A MANO.
   *
   * Vacío quiere decir que la lámina se coloca sola, que es como sale
   * de fábrica y como se queda el 90 % de las veces. En cuanto se
   * arrastra una pieza, esa pieza pasa a tener su sitio y su tamaño
   * guardados aquí, y deja de seguir al resto.
   *
   * Se guarda en porcentaje y no en píxeles: la lámina se ve a tamaños
   * distintos, en la rejilla, en el visor y a pantalla completa, y en
   * los tres tiene que quedar en el mismo sitio.
   */
  cajas?: Partial<Record<ClaveCaja, Caja>>
  /** El prompt que se pega en ChatGPT para sacar el mockup. */
  mockup?: string
  /**
   * ESTA LÁMINA SE QUEDÓ SIN ESCRIBIR.
   *
   * El servidor corta al minuto. Cuando una tanda no llega a tiempo, su
   * lámina se guarda igual, con el rótulo del plan y esta marca, en vez
   * de tirar la generación entera y dejarlo todo como estaba. La
   * pantalla vuelve a llamar y en la vuelta siguiente se escriben solo
   * las que llevan esta marca.
   *
   * Nunca se enseña como un error: para quien mira es una presentación
   * que todavía se está escribiendo.
   */
  pendiente?: boolean
  /**
   * EL DESGLOSE, LÍNEA A LÍNEA CON SU PRECIO.
   *
   * La lámina donde la sala ve sumarse todo lo que se lleva antes de
   * oír lo que cuesta. Los importes no se escriben aquí: salen de los
   * entregables y los bonus de Fundamentos, cada uno con el suyo.
   */
  desglose?: { concepto: string; precio: string; bonus?: boolean; total?: boolean }[]
  /**
   * LOS PRECIOS DEL ANCLAJE, EN ORDEN.
   *
   * Todos menos el último salen tachados. Son tres: lo que vale todo
   * con los bonus, lo mismo sin ellos, y lo que cuesta de verdad. En
   * ese orden y no en otro: el último parece pequeño porque llega
   * detrás de los dos primeros.
   */
  precios?: string[]
  /**
   * LA PLANTILLA DE LA LÁMINA.
   *
   * Sin esto, todas se dibujan igual, y eso está bien para cuarenta de
   * las setenta. La de un entregable no: ahí el titular manda arriba a
   * todo lo ancho, el mockup ocupa la mitad derecha y debajo solo
   * quedan tres etiquetas cortas y una cifra. Es la lámina que vende, y
   * por eso es la que menos texto puede permitirse.
   */
  plantilla?:
    | 'centro'
    | 'portada'
    | 'centro-medio'
    | 'lista'
    | 'columnas'
    | 'entregable'
    | 'banda'
    | 'tarjetas'
    | 'historia'
    | 'iconos'
    | 'caso'
    | 'desglose'
    | 'precios'
    | 'garantia'
  /**
   * EL LOGO DE LA FORMACIÓN, arriba en la esquina.
   *
   * El mismo que subió para la página de captación. Va discreto y
   * siempre en el mismo sitio: lo que hace marca no es que se vea
   * grande, es que se vea en las treinta.
   */
  logo?: string
  /**
   * UN DIBUJO POR TARJETA.
   *
   * Solo en la lámina del índice. Tres iconos simples, uno por clave,
   * en el estilo de su marca. Un índice de tres cajas de texto se lee;
   * uno con tres dibujos se recuerda, y el índice existe justamente
   * para que recuerden lo que viene.
   */
  iconos?: (string | null)[]
  /** El código QR del enlace de reserva, ya dibujado. */
  qr?: string
  /**
   * El fondo, cuando la persona quiere otro.
   *
   * Sin esto, lo decide la lámina sola: oscura si es portada o si hay
   * foto, clara si lleva contenido. Es un buen automatismo el 90 % de
   * las veces, y el 10 % restante es justo lo que se retoca al final.
   */
  fondo?: 'claro' | 'oscuro'
}

/**
 * CUÁNTAS VECES HAY QUE HACER CLIC EN UNA LÁMINA.
 *
 * El titular aparece solo al cambiar de lámina. Todo lo demás entra de
 * uno en uno, con cada clic, subiendo desde abajo.
 *
 * No es un adorno. Una lámina que se ve entera de golpe se lee en dos
 * segundos y la sala deja de escuchar al que habla. Revelando pieza a
 * pieza, la atención va donde tú la llevas, y en el desglose además se
 * ve la cifra crecer, que es media venta.
 */
export function pasosRevelables(d: Diapositiva): number {
  return (
    (d.entradilla ? 1 : 0) +
    d.bloques.length +
    (d.imagen?.url && d.imagen.modo !== 'fondo' ? 1 : 0) +
    (d.desglose?.length ?? 0) +
    (d.precios?.length ? 1 : 0) +
    (d.cifra || d.apunte ? 1 : 0)
  )
}

export type ColocacionImagen = 'fondo' | 'izquierda' | 'derecha'

export type Vineta = 'raya' | 'punto' | 'check' | 'cruz'

/**
 * LAS PIEZAS DE UNA LÁMINA.
 *
 * Todas se colocan igual y todas se pueden mover: la posición de cada
 * una es un número guardado, no una regla escrita en el componente. Es
 * lo que permite arrastrarlas con el ratón como en cualquier editor de
 * hoy, en vez de elegir entre tres colocaciones fijas.
 */
export type ClaveCaja =
  | 'titulo'
  | 'entradilla'
  | 'bloques'
  | 'cifra'
  | 'imagen'
  | 'apunte'
  | 'desglose'
  | 'precios'
  | 'logo'

export interface Caja {
  /** Esquina superior izquierda, en % del ancho y del alto. */
  x: number
  y: number
  /** Ancho, en % del ancho de la lámina. */
  an: number
  /** Cuerpo del texto en píxeles, medido sobre la lámina de 1280×720. */
  cuerpo?: number
}

export type Fase = 'despegue' | 'vuelo' | 'aterrizaje' | 'cierre'

export const NOMBRE_FASE: Record<Fase, string> = {
  despegue: 'Despegue',
  vuelo: 'Vuelo',
  aterrizaje: 'Aterrizaje',
  cierre: 'Cierre',
}

/** Las cinco respuestas de las que sale el evento entero. */
export interface Entradas {
  nombre_evento: string
  promesa: string
  clave_1: string
  clave_2: string
  clave_3: string
}

export const ENTRADAS_VACIAS: Entradas = {
  nombre_evento: '',
  promesa: '',
  clave_1: '',
  clave_2: '',
  clave_3: '',
}

export interface Presentacion extends Entradas {
  id: string
  diapositivas: Diapositiva[]
  token: string
  publica: boolean
  generada_en: string | null
  /** true si la oferta se ha tocado después de escribir las láminas. */
  vieja?: boolean
}
