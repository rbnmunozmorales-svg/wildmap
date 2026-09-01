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
    // Las seis clases son de Rubén, tal y como están en la academia.
    // Los enlaces todavía no: en cuanto los pase, se añade `youtube`
    // a cada una y el reproductor las coge solo.
    lecciones: [
      {
        titulo: 'Visión',
        youtube: '0V6Uefy329k',
        texto:
          '¿Qué podría PASAR?, ¿Qué podrías CREAR si no te rindes?\n\n' +
          'Antes de aventurarte de lleno en este viaje de expansión personal y ' +
          'profesional para llevar tu mensaje al mundo y vivir de ello, grábate ' +
          'a fuego esta frase: "Tu éxito es INSTANTÁNEO e INEVITABLE"\n\n' +
          'La primera parte de la ecuación (instantáneo) ya la has experimentado ' +
          'permitiéndote creer en ti accediendo a 11.10k, ahora trabajemos juntos ' +
          'en hacer tu éxito INEVITABLE gracias a aplicar la metodología sin ' +
          'cuestionar, sin dudar y sin rendirnos.\n\n' +
          'El 100% de nuestra parte está sobre la mesa, ¿está el tuyo?',
      },
      { titulo: 'Cómo aprovechar al máximo la formación' },
      { titulo: 'Domina las herramientas de 11.10K' },
      { titulo: 'El Rito del Fuego' },
      { titulo: 'Tu mapa de ruta' },
      { titulo: 'Recupera tu inversión' },
    ],
  },
  {
    numero: 2,
    id: 'mindset',
    nombre: 'Mindset',
    proposito: 'La identidad desde la que vas a hacer todo lo demás.',
    lecciones: [],
  },
  {
    numero: 3,
    id: 'fundamentos',
    nombre: 'Fundamentos',
    proposito: 'Tu avatar y tu Oferta Rompe-Mercados.',
    lecciones: [],
  },
  {
    numero: 4,
    id: 'marca',
    nombre: 'Marca personal',
    proposito: 'Tu Brand Book y tu sistema de contenido.',
    lecciones: [],
  },
  {
    numero: 5,
    id: 'evento',
    nombre: 'Estrategia del evento',
    proposito: 'La estructura de tu evento y la visión global del lanzamiento.',
    lecciones: [],
  },
  {
    numero: 6,
    id: 'ventas',
    nombre: 'Comunicación y venta',
    proposito: 'El guion de tu llamada, el Método OFRENDA.',
    lecciones: [],
  },
  {
    numero: 7,
    id: 'captacion',
    nombre: 'Captación',
    proposito: 'Cómo llenar tu evento, con y sin publicidad.',
    lecciones: [],
  },
  {
    numero: 8,
    id: 'calentamiento',
    nombre: 'Calentamiento',
    proposito: 'Preparar a tu gente para que venga y se quede.',
    lecciones: [],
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
    lecciones: [],
  },
  {
    numero: 11,
    id: 'lanzamiento',
    nombre: 'Lanzamiento',
    proposito: 'Captación avanzada y el lanzamiento con sistema.',
    lecciones: [],
  },
]

export const buscarModulo = (id: string) => MODULOS.find((m) => m.id === id)

export const rutaFormacion = (id: string) => `/formacion/${id}`
