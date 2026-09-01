/**
 * LOS 11 BLOQUES DE 11.10K
 *
 * El camino del alumno, de no tener sistema a sus primeros 10.000€.
 * Fuente oficial, confirmada por Rubén el 27 ago 2026.
 *
 * Un bloque NO se cierra por ver el vídeo. Se cierra por ENTREGAR su
 * activo. Por eso cada uno declara qué hay que entregar y, cuando se
 * puede, cómo detectarlo solo desde los datos reales.
 *
 * Este fichero NO lleva 'use server': ahí solo pueden exportarse
 * funciones asíncronas.
 */

export type Acto = 'primero' | 'segundo'

/**
 * Las señales comprobables en la base de datos. Cada una la lee
 * caminoService de una tabla real; si añades una aquí, tienes que
 * darle su lectura allí o TypeScript se queja.
 */
export type Señal =
  | 'avatar_y_oferta'
  | 'marca'
  // La fecha NO se decide en Brújula: mucha gente todavía no la sabe.
  // Se decide en Planificación, junto con la estructura del evento, y
  // por eso ese bloque exige las dos cosas.
  | 'evento_planificado'
  | 'pagina_registro'

export interface Bloque {
  numero: number
  nombre: string
  /**
   * Nombre para el mapa, donde cada punto tiene 90px de ancho. Sin
   * esto, "Planificación del Lanzamiento" se parte en tres líneas y
   * desalinea toda la fila. El nombre largo se sigue usando en la
   * tarjeta de acción, que sí tiene sitio.
   */
  corto?: string
  /** Qué se lleva el alumno al cerrarlo. En primera persona del logro. */
  entregable: string
  /** La acción concreta que toca hacer. Una sola. */
  accion: string
  /** A dónde va a hacerla, si ya existe esa pantalla. */
  ruta?: string
  acto: Acto
  /**
   * Si se puede comprobar solo desde los datos, aquí va la clave de la
   * señal. Si no, el alumno lo marca a mano.
   */
  señal?: Señal
  /**
   * Para los bloques con señal: qué gesto exacto lo cierra. Se le dice
   * al alumno para que no busque un botón que no existe.
   */
  cierre?: string
  /**
   * Qué secciones del menú de la izquierda se trabajan en este bloque.
   *
   * El mapa enseña el CAMINO (qué toca aprender ahora) y el menú
   * enseña el TALLER (dónde vive cada activo). No son la misma lista y
   * nunca lo van a ser: hay bloques sin herramienta (Mindset) y
   * bloques que usan dos (Llenar Tu Evento usa Calentamiento y
   * Captación). Sin decirlo en voz alta, el alumno cree que el menú
   * está desordenado.
   */
  herramientas?: string[]
  /**
   * LA BISAGRA del programa.
   *
   * Aquí el alumno pone la fecha de su evento, y eso desencadena el
   * checklist. Antes de este módulo solo se aprende; a partir de aquí
   * el aprendizaje sigue Y la ejecución corre en paralelo.
   */
  bisagra?: boolean
  /**
   * Para los bloques que TODAVIA no tienen pantalla propia: donde se
   * hace mientras tanto.
   *
   * Se escribe en voz alta en vez de mandar al alumno a una ruta que
   * no existe. Un boton que no lleva a ningun sitio hace creer que el
   * fallo es suyo.
   */
  sinPantalla?: string
  /**
   * Qué cubre el bloque, dicho con las palabras del menú.
   *
   * El nombre del módulo es de marca ("Brújula", "Mindset") y el
   * alumno no siempre deduce de él qué va a trabajar. Esta línea lo
   * traduce. Lista oficial confirmada por Rubén el 29 ago 2026.
   */
  contenido: string
}

export const BLOQUES: Bloque[] = [
  {
    numero: 1,
    contenido: 'Visión y decreto',
    nombre: 'Brújula',
    entregable: 'Tu destino escrito y tu Decreto declarado',
    accion: 'Escribe tu visión y tu Decreto',
    acto: 'primero',
    sinPantalla: 'Se escribe a mano, con el vídeo del módulo. Cuando lo tengas, márcalo aquí.',
  },
  {
    numero: 2,
    contenido: 'Identidad',
    nombre: 'Mindset',
    entregable: 'Tu identidad de referente instalada',
    accion: 'Instala tu identidad de referente',
    acto: 'primero',
    sinPantalla: 'Se trabaja con el vídeo del módulo. Cuando esté, márcalo aquí.',
  },
  {
    numero: 3,
    contenido: 'Avatar y oferta',
    nombre: 'Fundamentos',
    herramientas: ['Fundamentos'],
    entregable: 'Tu avatar profundo y tu Oferta Rompe-Mercados',
    accion: 'Cierra tu avatar y tu oferta',
    ruta: '/mi-lanzamiento/oferta',
    acto: 'primero',
    señal: 'avatar_y_oferta',
    cierre: 'Se cierra solo en cuanto tu avatar y tu promesa estén escritos.',
  },
  {
    numero: 4,
    contenido: 'Marca y sistema de contenido',
    nombre: 'Marca personal',
    herramientas: ['Marca'],
    corto: 'Marca',
    entregable: 'Tu Factor X, tu enemigo y tus colores decididos',
    accion: 'Decide tu Factor X, tu enemigo y tus colores',
    ruta: '/marca/quien',
    acto: 'primero',
    señal: 'marca',
    cierre: 'Se cierra solo cuando hayas elegido tu Factor X, tu enemigo y tu paleta.',
  },
  {
    numero: 5,
    contenido: 'Estructura del evento y visión global',
    nombre: 'Estrategia del evento',
    herramientas: ['Evento'],
    entregable: 'La estructura de tu evento y su fecha puesta',
    accion: 'Diseña tu evento y ponle fecha',
    ruta: '/mi-lanzamiento/evento',
    bisagra: true,
    acto: 'primero',
    señal: 'evento_planificado',
    cierre: 'Se cierra solo cuando tengas fecha y tus diapositivas estén generadas.',
  },
  {
    numero: 6,
    contenido: 'Guion de ventas',
    nombre: 'Comunicación y venta',
    herramientas: ['Ventas'],
    corto: 'Ventas',
    entregable: 'El guion de tu llamada dominado',
    accion: 'Practica tu guion de venta',
    ruta: '/ventas/ofrenda',
    acto: 'segundo',
  },
  {
    numero: 7,
    contenido: 'Cómo llenar tu evento',
    nombre: 'Captación',
    herramientas: ['Captación'],
    entregable: 'Tu página publicada y tu campaña en marcha',
    accion: 'Llena tu evento',
    ruta: '/mi-lanzamiento/captacion',
    acto: 'segundo',
    señal: 'pagina_registro',
    cierre: 'Se cierra solo en cuanto publiques tu página.',
  },
  {
    numero: 8,
    contenido: 'Preparar a tu gente',
    nombre: 'Calentamiento',
    herramientas: ['Calentamiento'],
    entregable: 'Tu grupo activo y tu gente lista para venir',
    accion: 'Calienta a tu gente',
    ruta: '/mi-lanzamiento/calentamiento',
    acto: 'segundo',
  },
  {
    numero: 9,
    contenido: 'Cómo entregar el servicio',
    nombre: 'Entrega',
    herramientas: ['Entrega'],
    entregable: 'Tu servicio entregado y tus clientes acompañados',
    accion: 'Monta la entrega de tu servicio',
    acto: 'segundo',
    sinPantalla: 'La pantalla de Entrega está en construcción. De momento se monta con el vídeo del módulo.',
  },
  {
    numero: 10,
    contenido: 'Ventas y métricas',
    nombre: 'Post evento',
    herramientas: ['Post lanzamiento'],
    entregable: 'Tus datos, tus testimonios y tu siguiente ciclo diseñado',
    accion: 'Cierra el ciclo y mete tus números',
    ruta: '/post-lanzamiento',
    acto: 'segundo',
  },
  {
    numero: 11,
    contenido: 'Captación avanzada',
    nombre: 'Lanzamiento',
    herramientas: ['Lanzamiento Pro'],
    entregable: 'Tu siguiente lanzamiento, ya con sistema',
    accion: 'Repite el ciclo, ahora con sistema',
    ruta: '/mi-lanzamiento/captacion',
    acto: 'segundo',
  },
]

export const ACTOS: Record<Acto, { titulo: string; apoyo: string }> = {
  primero: {
    titulo: 'Tu primer lanzamiento',
    apoyo: 'Sin web propia y sin publicidad',
  },
  segundo: {
    titulo: 'Tu segundo lanzamiento',
    apoyo: 'Ya con dinero cobrado',
  },
}


/**
 * LA META. No es un bloque ni un módulo: es el trofeo.
 *
 * Se gana al superar los 10.000€ de facturación, que es exactamente la
 * promesa de 11.10K. Va al final del mapa para que el camino tenga
 * línea de meta y no se acabe en un bloque más.
 */
export const META = {
  nombre: 'Líder Salvaje',
  descripcion: 'La insignia que ganas al superar los 10.000€',
} as const
