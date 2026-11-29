import { PLANTILLA_EVENTO } from '@/features/checklist/plan'

/**
 * LA FORMACIÓN · los vídeos de cada módulo.
 *
 * Los vídeos viven en YouTube y aquí solo se incrustan. Cada módulo
 * del camino tiene su lección o lecciones, y se llega desde el menú,
 * dentro del bloque al que pertenecen.
 *
 * IMPORTANTE: las lecciones se declaran vacías a propósito. Los
 * títulos y los enlaces son de Rubén y no me los invento: en cuanto
 * pase los enlaces, se rellenan aquí y la pantalla los pinta sola.
 *
 * Para añadir una lección basta con esto:
 *
 *   {
 *     titulo: 'Cómo se escribe tu Decreto',
 *     youtube: 'ABC123xyz',
 *     texto: 'Lo que va debajo del vídeo.\n\nAdmite varios párrafos.',
 *     recurso: { texto: 'Descargar la plantilla', url: 'https://…' },
 *   }
 *
 * donde `youtube` es el identificador del vídeo, lo que va detrás de
 * `watch?v=` en la URL. `texto` y `recurso` son opcionales.
 *
 * Este fichero NO lleva 'use server': ahí solo pueden exportarse
 * funciones asíncronas.
 */

export interface Leccion {
  titulo: string
  /**
   * Las sesiones grabadas EN DIRECTO del módulo.
   *
   * Se marcan con el mismo rojo metalizado de los Directos, para que
   * se distingan de una clase de la academia sin leer el título: una
   * es la lección, la otra es la sesión de aquel día.
   */
  directo?: boolean
  /** El id del vídeo de YouTube, no la URL entera. */
  youtube?: string
  /**
   * El texto que va debajo del vídeo.
   *
   * Admite varios párrafos: se separan con un salto de línea y se
   * pintan con su aire. Es la explicación de la clase, no un resumen
   * de una línea.
   */
  texto?: string
  /**
   * El botón de debajo, cuando la clase entrega algo: una plantilla
   * para descargar, un documento, un enlace a otra herramienta.
   */
  recurso?: {
    texto: string
    url: string
  }
  /**
   * El botón que lleva a HACER lo que la clase acaba de explicar,
   * dentro de la propia plataforma.
   *
   * No es lo mismo que `recurso`: aquel saca de aquí para descargar
   * algo, este lleva a la pantalla donde se trabaja. Ver el vídeo de
   * cómo se crea un avatar y no tener el botón para crearlo al lado
   * es pedirle a alguien que se acuerde de volver.
   */
  accion?: {
    texto: string
    ruta: string
  }
  /**
   * LO QUE VA DESPUÉS DEL BOTÓN DEL RECURSO.
   *
   * `texto` explica algo, y `enlace` es un segundo botón, hacia fuera.
   *
   * Existe porque el orden importa: en el Ritual de Fuego, primero se
   * descargan las preguntas y DESPUÉS se cuenta lo de programar el
   * envío de la carta. Contarlo antes sería explicar el segundo paso a
   * quien todavía no ha dado el primero.
   */
  despues?: {
    texto: string
    enlace?: { texto: string; url: string }
  }
}

export interface ModuloFormacion {
  /** Coincide con el número del módulo en el camino. */
  numero: number
  id: string
  nombre: string
  /** Qué se aprende aquí, en una línea. */
  proposito: string
  lecciones: Leccion[]
}

export const MODULOS: ModuloFormacion[] = [
  {
    numero: 1,
    id: 'brujula',
    nombre: 'Brújula',
    proposito: 'Tu visión y tu Decreto. Adónde vas antes de andar.',
    // El módulo tenía siete clases, con cinco sin enlazar y una,
    // "Recupera tu inversión", que ponía a alguien que acaba de pagar
    // sus primeros 2.500€ a pensar en cómo recuperarlos. Rubén la sacó
    // el 7 sep 2026 y regrabó el resto.
    //
    // "Tu camino" estaba aquí sin enlace, para que se viera que
    // faltaba. Rubén la sacó el 9 sep 2026: una clase vacía delante de
    // un cliente no dice "esto viene", dice "esto está a medias".
    // Vuelve cuando esté grabada.
    lecciones: [
      { titulo: 'Sesión Brújula en directo', youtube: 'IpZV6l3tS18', directo: true },
      {
        titulo: 'Visión',
        youtube: '0V6Uefy329k',
        accion: { texto: 'Escribir mi misión', ruta: '/mision' },
      },
      {
        titulo: 'Ritual de Fuego',
        youtube: '_TXrrLUKknE',
        recurso: {
          texto: 'Las preguntas de tu Carta',
          url: '/carta-desde-el-futuro.pdf',
        },
        despues: {
          texto:
            'Si quieres que tu carta desde el futuro llegue a tu bandeja de entrada, aquí te dejamos una herramienta para que puedas programar la fecha en la que quieres recibir esa carta por correo.',
          enlace: {
            texto: 'Programar el envío de mi carta',
            url: 'https://www.futureme.org',
          },
        },
      },
      {
        titulo: 'Cómo aprovechar esta formación',
        youtube: 'x_D-cHq561Y',
        // La ficha no es una tarea más del módulo: es lo que te hace
        // existir para el resto de la familia. Va aquí, en la clase que
        // explica cómo funciona la casa, y el primer día.
        accion: { texto: 'Hacerme mi ficha salvaje', ruta: '/familia/mi-ficha' },
      },
    ],
  },
  {
    numero: 2,
    id: 'mindset',
    nombre: 'Mindset',
    proposito: 'La identidad desde la que vas a hacer todo lo demás.',
    lecciones: [
      { titulo: 'Tu propósito eres tú', youtube: 'kD7fSNb0f_0' },
      { titulo: 'Mentalidad de éxito inevitable', youtube: '-Z8x4eGJjAs' },
      { titulo: 'Compañeros de viaje', youtube: '1bchfH6adM4' },
      { titulo: 'Síndrome del impostor', youtube: 'Vg1uORg1_xY' },
      { titulo: 'Perfeccionismo', youtube: 'pnc7fV7rEoc' },
      { titulo: 'Miedo al qué dirán (haters)', youtube: 'Egi2c5NTbAE' },
      { titulo: 'Síndrome del objeto brillante', youtube: '3wBgDGiKj-M' },
      { titulo: 'Ya eres perfecto', youtube: 'UwMAuc4jVQM' },
      { titulo: 'Antifrágil', youtube: 'fpHkcol1xX4' },
      { titulo: 'Las 5 etapas del emprendimiento', youtube: 'jC5ONRgbSF8' },
      { titulo: 'La falacia de la falsa elección', youtube: 'yUEVMDJv8hU' },
      { titulo: 'Cómo tener grandes ideas', youtube: '0umeZP5t5rE' },
    ],
  },
  {
    numero: 3,
    id: 'fundamentos',
    nombre: 'Fundamentos',
    proposito: 'Tu avatar y tu Oferta Rompe-Mercados.',
    lecciones: [
      { titulo: 'Fundamentos Live 1', youtube: 'eYakRew_C90', directo: true },
      { titulo: 'Fundamentos Live 2', youtube: 'IgJr0y0Drsg', directo: true },
      {
        titulo: 'Cómo estructurar y comunicar tu oferta',
        youtube: 'uwf0R25zGcA',
        directo: true,
      },
      {
        titulo: 'Cómo mostrar una oferta que vende',
        youtube: 'K1oflacpE8M',
        directo: true,
      },
      {
        titulo: 'Si no tienes una idea clara por dónde empezar',
        youtube: 'tvWf4Rl9d3Q',
        texto:
          'Regálate la experiencia de profundizar en una sola idea y ver hasta dónde te puede llevar.\n\nBusca en aquello que ha sido un dolor para ti, una obsesión o una profesión.',
      },
      {
        titulo: 'Elige tu micronicho',
        youtube: '8f3hLxntGL0',
        texto:
          '«La claridad de a quién sirves determina la magnitud de lo que logras.»',
      },
      {
        titulo: 'Crea en retrospectiva',
        youtube: 'q0_EYo69lZ0',
        texto:
          'Ve al futuro, observa el estilo de vida que quieres vivir, regresa al presente y actúa con convicción para crearlo.',
      },
      {
        titulo: 'Escucha esto antes de crear tu avatar',
        youtube: 'OPDUxFoj6Pg',
        texto:
          'Tu propósito ERES TÚ. Crea tu mejor versión y entrégala al mundo.',
      },
      {
        titulo: 'Crea tu avatar ideal · 1 de 5: introducción',
        youtube: 'sVa9e4vY1Mg',
        texto:
          'OBSERVA LOS PUNTOS DE INFLEXIÓN DE TU GRAN HISTORIA\n\nSelecciona 3 momentos importantes de tu vida en los que tomaste una decisión que lo cambió todo.\n\nAnota cómo te sentías, qué pensabas, qué acciones tomaste y qué acciones no tomaste.\n\nQué opinaba tu entorno sobre tu situación y sobre lo que querías.\n\nHas de revivir por completo esos momentos y trabajar en la creación del mensaje que te hubiera gustado escuchar cuando te encontrabas en ellos.',
      },
      {
        titulo: 'Crea tu avatar ideal · 2 de 5: conoce a la perfección sus problemas',
        youtube: '_avJp9PoKJ0',
      },
      {
        titulo: 'Crea tu avatar ideal · 3 de 5: se acabó mentir, tú serás la verdad',
        youtube: 'bjYe0SFdXfc',
      },
      {
        titulo: 'Crea tu avatar ideal · 4 de 5: ayúdale a poner claridad a sus sueños',
        youtube: 'HHFt-dK8A-I',
      },
      {
        titulo: 'Crea tu avatar ideal · 5 de 5: ¿por qué no actúa?',
        youtube: 'oN6jyBqhK_Q',
        accion: { texto: 'Crear mi avatar', ruta: '/mi-lanzamiento/avatar' },
      },
      {
        titulo: 'Entrenando a la IA',
        youtube: 'eCXQADZNcZw',
        texto:
          'Imagina tener un equipo de expertos trabajando contigo las 24 horas: estrategas, marketers, psicólogos del avatar, diseñadores de producto y consultores de ventas.\n\nEn este vídeo descubrirás cómo entrenar la IA para que adopte estos roles como subagentes de tu negocio, convirtiéndose en tu socio estratégico para crecer más rápido y con menos esfuerzo.',
      },
      {
        titulo: 'Taller de IA con Claude Code · bonus',
        youtube: 'S2zHmAjVIiw',
      },
      {
        titulo: 'Propuesta única de valor',
        youtube: 'y7oEW5Ml4uI',
        texto:
          '«La única debilidad del ser humano es la debilidad de atención y la pobreza de imaginación.»\n\nTienes el poder de crear aquello que desees, pero para ello has de canalizar tu creatividad en una sola dirección en tus momentos de creación.\n\nPonla en práctica cuando vayas a crear esta obra de arte que estamos creando juntos.',
      },
      {
        titulo: 'Valida tu oferta',
        youtube: '99WRtiukJMs',
      },
      {
        titulo: 'Oferta irresistible high ticket',
        youtube: 'T8I7Wss1nUw',
        accion: { texto: 'Crear mi oferta', ruta: '/mi-lanzamiento/oferta' },
      },
      {
        titulo: 'Cómo presentar tu oferta para que todos quieran comprar',
        youtube: '0qVtY2aBniA',
      },
      {
        titulo: 'Money model',
        youtube: 'Ry52cztzkug',
        texto:
          'Visualiza el modelo de negocio que te gustaría crear con el tiempo. Visualiza el rumbo que tomamos, hacia dónde apuntamos y lo que iremos creando.\n\nPero una vez lo tengas claro, retorna todo tu foco y tu atención a la creación de tu metodología única, al pilar principal de toda esa escalera de valor.\n\nSi ponemos como ejemplo Emprendimiento Salvaje, es como olvidarme de todo, de Mindset Salvaje, de la Sala Salvaje, de 11.100K, de los retiros y los viajes, y poner todo mi foco y mi atención solo en 11.10K hasta tenerlo diseñado por completo.',
      },
      {
        titulo: 'Pricing',
        youtube: 'uCxHLWC2z50',
      },
      {
        titulo: 'Crea tu formación digital, método IMPACTO',
        youtube: 'K_hBV1hBliQ',
      },
      {
        titulo: 'Conoce lo que ofreces',
        youtube: 'U2QIfIyrOQc',
      },
      {
        titulo: 'Onboarding',
        youtube: 'xBg1A10w354',
      },
      {
        titulo: 'Prueba social, tu mayor activo',
      },
    ],
  },
  {
    numero: 4,
    id: 'marca',
    nombre: 'Marca personal',
    proposito: 'Tu Brand Book y tu sistema de contenido.',
    // LAS DOCE CLASES ANTERIORES, FUERA. 12 sep 2026.
    //
    // Estaban grabadas antes de que Marca tuviera sus cuatro pantallas
    // (historia, marca interna, branding y sistema de contenido) y
    // enseñaban el porqué sin llevar a rellenar ninguna. Diecisiete
    // piezas de contenido junto a cuatro pantallas no daban más
    // claridad, daban menos.
    //
    // Se sustituyen por la masterclass en directo, partida en cinco
    // tramos: uno por pantalla más el de apertura.
    lecciones: [
      {
        titulo: 'Los 3 Escalones de Tu Marca Personal',
        youtube: 'ZhxJmXIyPYA',
        directo: true,
      },
      {
        titulo: 'Crea tus historias destacadas de IG y tu primer reel viral',
        youtube: '7__AIF62bE0',
        directo: true,
      },
    ],
  },
  {
    numero: 5,
    id: 'evento',
    nombre: 'Evento',
    proposito: 'La estructura de tu evento y la visión global del lanzamiento.',
    lecciones: [
      {
        titulo: 'Estructura psicológica de un evento de ventas',
        youtube: 'A4Ba2yiI73g',
        recurso: {
          texto: 'Acceso a la plantilla',
          url: PLANTILLA_EVENTO,
        },
      },
      {
        titulo: 'Mentoría de Implementación 360 de Mariola',
        youtube: 'RedBR4eNTT0',
        directo: true,
      },
    ],
  },
  {
    numero: 6,
    id: 'ventas',
    nombre: 'Comunicación y ventas',
    proposito: 'El guion de tu llamada, el Método OFRENDA.',
    lecciones: [
      {
        titulo: 'Masterclass de Psicología de ventas 1 a 1 (2)',
        youtube: 'AV7lc4cF0f8',
        directo: true,
      },
      {
        titulo: 'Domina la psicología de la venta 1 a 1',
        youtube: 'fVczny-U39c',
        directo: true,
      },
      {
        titulo: 'Taller de Comunicación de Alto Impacto',
        youtube: '90qsLpZJq4c',
        directo: true,
      },
    ],
  },
  {
    numero: 7,
    id: 'captacion',
    nombre: 'Captación',
    proposito: 'Cómo llenar tu evento, con y sin publicidad.',
    lecciones: [
      {
        titulo: 'Cómo llenar tu evento',
        youtube: 'Ob347ghbKbY',
        directo: true,
        recurso: {
          texto: 'Descargar PDF de métricas',
          url: '/metricas-captacion.pdf',
        },
      },
    ],
  },
  {
    numero: 8,
    id: 'calentamiento',
    nombre: 'Calentamiento',
    proposito: 'Preparar a tu gente para que venga y se quede.',
    lecciones: [
      {
        titulo: 'Fase de Calentamiento antes de tu Evento',
        youtube: 'kCz1PT9j1C0',
        directo: true,
      },
    ],
  },
  {
    numero: 9,
    id: 'entrega',
    nombre: 'Entrega',
    proposito: 'Cómo entregar tu servicio sin morir en el intento.',
    lecciones: [],
  },
  {
    numero: 10,
    id: 'post-evento',
    nombre: 'Post evento',
    proposito: 'Tus ventas, tus números y el siguiente ciclo.',
    lecciones: [
      {
        titulo: 'Feedback del lanzamiento de Irina',
        youtube: 'STKOm8ylzqk',
        directo: true,
      },
      {
        titulo: 'Feedback del lanzamiento de Miriam',
        youtube: 'nrqzt8hZiD4',
        directo: true,
      },
    ],
  },
  {
    numero: 11,
    id: 'lanzamiento',
    // "Lanzamiento Pro", como en el menú y como en el camino. Se
    // llamaba "Lanzamiento" a secas y no era lo mismo: el 11 no es
    // lanzar, es repetir el ciclo ya con sistema.
    nombre: 'Lanzamiento Pro',
    proposito: 'Captación avanzada y el lanzamiento con sistema.',
    lecciones: [],
  },
]

export const buscarModulo = (id: string) => MODULOS.find((m) => m.id === id)

/**
 * El módulo de formación de un punto del camino.
 *
 * El camino y la formación se atan por el número, que es el mismo en
 * los dos. Vive aquí y no en cada pantalla porque lo usan el mapa y el
 * panel del punto actual, y los dos tienen que llevar al mismo sitio.
 */
export const idModuloDe = (numero: number) =>
  MODULOS.find((m) => m.numero === numero)?.id ?? ''

/** El número de camino de un módulo de formación. El inverso del de
 *  arriba: lo usa el menú para saber qué secciones van con candado. */
export const numeroModuloDe = (id: string) =>
  MODULOS.find((m) => m.id === id)?.numero ?? null

export const rutaFormacion = (id: string) => `/formacion/${id}`
