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
  /**
   * La misma acción, dicha por él y en pasado.
   *
   * `accion` es la instrucción, "escribe tu carta", y así se lee bien
   * en el panel del camino. Pero en la casilla de cierre lo que se
   * marca es algo YA hecho, y ahí un imperativo suena a orden y no a
   * logro. Marcar "he escrito mi carta" es otra cosa.
   */
  hecho: string
  /**
   * LA SEGUNDA ACCIÓN, CUANDO EL MÓDULO TIENE DOS.
   *
   * Opcional. Casi todos se cierran con una sola cosa hecha; el que
   * tiene dos trabajos de verdad distintos pone aquí el segundo y le
   * sale una casilla más.
   */
  hecho2?: string
  /** A dónde va a hacerla, si ya existe esa pantalla. */
  ruta?: string
  acto: Acto
  /**
   * Si se puede comprobar solo desde los datos, aquí va la clave de la
   * el checklist de cierre.
   */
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
    entregable: 'Tu Carta desde el Futuro, con tu visión y tu Decreto',
    accion: 'Escribe tu Carta desde el Futuro',
    hecho: 'He escrito mi Carta desde el Futuro',
    acto: 'primero',
  },
  {
    numero: 2,
    contenido: 'Identidad',
    nombre: 'Mindset',
    entregable: 'Tu identidad de referente instalada',
    accion: 'Instala tu identidad de referente',
    hecho: 'He instalado mi identidad de referente',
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
    hecho: 'He cerrado mi avatar y mi oferta',
    ruta: '/mi-lanzamiento/oferta',
    acto: 'primero',
  },
  {
    numero: 4,
    contenido: 'Marca y sistema de contenido',
    nombre: 'Marca personal',
    herramientas: ['Marca'],
    corto: 'Marca',
    entregable: 'Tu historia, tu marca interna y tu marca externa',
    accion: 'Escribe tu historia y define tu marca',
    hecho: 'He escrito mi historia y definido mi marca',
    ruta: '/marca/historia',
    acto: 'primero',
  },
  {
    numero: 5,
    contenido: 'Estructura del evento y visión global',
    nombre: 'Evento',
    herramientas: ['Evento'],
    // ⛔ AQUÍ NO SE AÑADE UN `hecho2`.
    //
    // Se intentó el 21 oct 2026 y se deshizo en el acto: añadir una
    // segunda casilla a un bloque que ya tiene gente dentro los
    // devuelve a "sin cerrar", porque el cierre exige las dos. Anaïs y
    // Carol y Jorge lo tenían cerrado con la casilla antigua y habrían
    // retrocedido del 6 y el 7 al 4.
    //
    // La página de captación se entrega en este módulo, pero se dice
    // en el entregable, no con una casilla nueva. El progreso de quien
    // ya pasó por aquí no se toca.
    entregable: 'Tu evento con fecha y tu página de captación lista',
    accion: 'Diseña tu evento y prepara tu página',
    hecho: 'He diseñado mi evento y le he puesto fecha',
    ruta: '/mi-lanzamiento/evento',
    bisagra: true,
    acto: 'primero',
  },
  {
    numero: 6,
    contenido: 'Guion de ventas',
    nombre: 'Comunicación y ventas',
    herramientas: ['Comunicación y ventas'],
    corto: 'Comunicación',
    entregable: 'El guion de tu llamada dominado',
    accion: 'Practica tu guion de venta',
    // DOS ACCIONES, EN SU ORDEN NATURAL.
    //
    // Primero se escribe el guion con sus preguntas, y solo después se
    // practica. Juntarlas en una casilla obligaba a marcarla teniendo
    // hecha la mitad, que es como dejan de servir los checklists.
    hecho: 'He creado mi propio guion de ventas con las preguntas',
    hecho2: 'He practicado mi guion de venta',
    ruta: '/ventas/ofrenda',
    acto: 'segundo',
  },
  {
    numero: 7,
    contenido: 'Cómo llenar tu evento',
    nombre: 'Captación',
    herramientas: ['Captación'],
    entregable: 'Tu campaña en marcha y tu evento llenándose',
    accion: 'Llena tu evento',
    // DOS ACCIONES, Y SEPARADAS A PROPÓSITO.
    //
    // Crear el Business Manager es una tarde de configuración. Montar y
    // lanzar la campaña pasa días después y con dinero de por medio. En
    // una sola casilla obliga a mentir en la primera mitad o a esperar
    // a la segunda para poder marcar nada.
    hecho: 'He creado y configurado mi Business Manager',
    hecho2: 'He montado y lanzado mi campaña',
    ruta: '/formacion/captacion',
    acto: 'segundo',
  },
  {
    numero: 8,
    contenido: 'Preparar a tu gente',
    nombre: 'Calentamiento',
    herramientas: ['Calentamiento'],
    entregable: 'Tu grupo activo y tu gente lista para venir',
    accion: 'Calienta a tu gente',
    hecho: 'He calentado a mi gente',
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
    hecho: 'He montado la entrega de mi servicio',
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
    hecho: 'He cerrado el ciclo y metido mis números',
    ruta: '/post-lanzamiento',
    acto: 'segundo',
  },
  {
    numero: 11,
    contenido: 'Captación avanzada',
    nombre: 'Lanzamiento Pro',
    herramientas: ['Lanzamiento Pro'],
    entregable: 'Tu siguiente lanzamiento, ya con sistema',
    accion: 'Repite el ciclo, ahora con sistema',
    hecho: 'He repetido el ciclo, ahora con sistema',
    ruta: '/formacion/lanzamiento',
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
