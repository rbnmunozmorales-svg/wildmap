/**
 * DÓNDE VA CADA COSA EN CADA LÁMINA.
 *
 * Las posiciones no están sacadas del gusto de nadie: salen medidas,
 * una a una, de las treinta páginas del PDF de la oferta. Cada número
 * de aquí es el sitio real que ocupa esa pieza en esa página, en tanto
 * por ciento del ancho y del alto, para que valga igual en la
 * miniatura, en el visor y proyectado en una pared.
 *
 * Y hay una razón de fondo para que esto sea un DATO y no código: si la
 * posición de cada pieza es un número guardado, mover una pieza con el
 * ratón es cambiar ese número. Antes el diseño estaba escrito en el
 * componente y arrastrar algo era pelearse con él. Por eso el editor
 * parecía de hace veinte años: lo era.
 *
 * Sin 'use server': aquí solo hay constantes.
 */
import type { Caja, ClaveCaja, Diapositiva } from './tipos'

/**
 * Las diez maquetas. Cada una sale de un grupo de páginas del PDF:
 *   centro        una frase sola en medio. p1, p11, p16, p17, p20, p23, p25, p27, p30
 *   portada       el logo grande y el nombre debajo. p1
 *   centro-medio  título arriba centrado y el mockup debajo. p2, p6
 *   lista         título centrado y cinco situaciones. p3, p4
 *   columnas      título arriba y tres bloques grandes. p5
 *   entregable    título ancho, tres puntos y el mockup. p7-p10, p12, p14, p26
 *   caso          la captura grande y el nombre al lado. p13, p15, p18, p19
 *   desglose      la lista con precios. p21
 *   precios       las tres cifras y el mockup. p22
 *   garantia      el sello arriba y la promesa debajo. p24
 */
export type Plantilla = NonNullable<Diapositiva['plantilla']>

/** La caja de una pieza, más cómo se escribe dentro. */
export interface Hueco extends Caja {
  /** Alto reservado, en % del alto. Solo lo usan las imágenes. */
  al?: number
  alineacion?: 'izquierda' | 'centro'
  /** Grueso del trazo. 700 en titulares, 400 en texto corrido. */
  peso?: number
}

export type Huecos = Partial<Record<ClaveCaja, Hueco>>

/** El logo, en el mismo sitio en todas: abajo y centrado, como el PDF. */
const LOGO: Hueco = { x: 44, y: 85, an: 12, al: 8 }

export const PLANTILLAS: Record<Plantilla, Huecos> = {
  centro: {
    titulo: { x: 8, y: 36, an: 84, cuerpo: 64, alineacion: 'centro', peso: 700 },
    entradilla: { x: 18, y: 57, an: 64, cuerpo: 26, alineacion: 'centro' },
    logo: LOGO,
  },

  // LA PORTADA.
  // Todo al centro, y también en vertical: es la única lámina que la
  // sala mira mientras espera a que empieces, y una portada con el
  // titular pegado a un lado se lee como una diapositiva a medio hacer.
  portada: {
    imagen: { x: 33, y: 16, an: 34, al: 24 },
    titulo: { x: 8, y: 44, an: 84, cuerpo: 62, alineacion: 'centro', peso: 700 },
    entradilla: { x: 18, y: 66, an: 64, cuerpo: 24, alineacion: 'centro' },
  },

  'centro-medio': {
    titulo: { x: 12, y: 10, an: 76, cuerpo: 40, alineacion: 'centro', peso: 700 },
    entradilla: { x: 20, y: 23, an: 60, cuerpo: 22, alineacion: 'centro' },
    imagen: { x: 30, y: 33, an: 40, al: 46 },
    logo: LOGO,
  },

  lista: {
    titulo: { x: 10, y: 7, an: 80, cuerpo: 34, alineacion: 'centro', peso: 700 },
    bloques: { x: 14, y: 26, an: 72, cuerpo: 23 },
    logo: LOGO,
  },

  columnas: {
    titulo: { x: 6, y: 8, an: 66, cuerpo: 36, peso: 700 },
    entradilla: { x: 6, y: 19, an: 56, cuerpo: 21 },
    bloques: { x: 10, y: 32, an: 78, cuerpo: 25 },
    logo: LOGO,
  },

  // La que más vende. Titular a todo lo ancho arriba, los tres puntos
  // abajo a la izquierda, el mockup ocupando la derecha entera y la
  // cifra sola debajo de los puntos.
  entregable: {
    titulo: { x: 6, y: 8, an: 88, cuerpo: 50, peso: 700 },
    bloques: { x: 7, y: 34, an: 42, cuerpo: 22 },
    apunte: { x: 7, y: 68, an: 40, cuerpo: 46, peso: 700 },
    imagen: { x: 55, y: 26, an: 39, al: 48 },
    logo: LOGO,
  },

  // LA DE CONTENIDO, la que más se repite.
  // Titular dentro de una banda redondeada de lado a lado, como en el
  // PDF, y los puntos debajo con aire de sobra. La banda no es adorno:
  // fija el titular siempre a la misma altura, y eso es lo que hace que
  // veinte láminas seguidas no bailen delante de la sala.
  // LA DE CONTENIDO, la que más se repite.
  // Titular arriba a la izquierda, la entradilla PEGADA debajo y los
  // puntos con aire. La entradilla es la segunda línea del titular, no
  // un párrafo aparte: separarlas cuatro dedos rompe la frase en dos.
  banda: {
    titulo: { x: 7, y: 11, an: 80, cuerpo: 44, peso: 700 },
    entradilla: { x: 7, y: 24, an: 66, cuerpo: 21 },
    bloques: { x: 7, y: 30, an: 80, cuerpo: 23 },
    logo: LOGO,
  },

  // TRES TARJETAS EN FILA. El índice del evento: una por clave, con su
  // nombre y una línea que deja la pregunta abierta.
  tarjetas: {
    titulo: { x: 7, y: 11, an: 80, cuerpo: 44, peso: 700 },
    entradilla: { x: 7, y: 24, an: 66, cuerpo: 21 },
    bloques: { x: 6, y: 36, an: 88, cuerpo: 23 },
    logo: LOGO,
  },

  // LA HISTORIA. Tres puntos a la izquierda y su foto a la derecha, tal
  // cual lo pide el PDF en los seis pasos. Una historia sin cara es un
  // texto; con la cara de quien la cuenta, es una historia.
  historia: {
    titulo: { x: 6, y: 11, an: 46, cuerpo: 42, peso: 700 },
    entradilla: { x: 6, y: 25, an: 44, cuerpo: 20 },
    bloques: { x: 6, y: 38, an: 44, cuerpo: 21 },
    imagen: { x: 56, y: 14, an: 38, al: 62 },
    logo: LOGO,
  },

  // CINCO EN HORIZONTAL, para el repaso del final. Cinco cosas en fila
  // se abarcan de un vistazo; cinco en lista se leen y se olvidan.
  iconos: {
    titulo: { x: 7, y: 11, an: 80, cuerpo: 44, peso: 700 },
    bloques: { x: 5, y: 38, an: 90, cuerpo: 20 },
    logo: LOGO,
  },

  caso: {
    imagen: { x: 5, y: 13, an: 46, al: 64 },
    titulo: { x: 56, y: 22, an: 38, cuerpo: 44, peso: 700 },
    entradilla: { x: 56, y: 40, an: 38, cuerpo: 22 },
    bloques: { x: 56, y: 50, an: 38, cuerpo: 20 },
    logo: LOGO,
  },

  desglose: {
    titulo: { x: 7, y: 8, an: 86, cuerpo: 40, peso: 700 },
    desglose: { x: 7, y: 24, an: 86, cuerpo: 22 },
    logo: LOGO,
  },

  precios: {
    titulo: { x: 8, y: 8, an: 84, cuerpo: 40, alineacion: 'centro', peso: 700 },
    imagen: { x: 33, y: 24, an: 34, al: 40 },
    precios: { x: 8, y: 68, an: 84, cuerpo: 56, alineacion: 'centro', peso: 700 },
    logo: LOGO,
  },

  garantia: {
    imagen: { x: 40, y: 10, an: 20, al: 34 },
    titulo: { x: 12, y: 48, an: 76, cuerpo: 38, alineacion: 'centro', peso: 700 },
    entradilla: { x: 10, y: 61, an: 80, cuerpo: 22, alineacion: 'centro' },
    logo: LOGO,
  },
}

/**
 * QUÉ PLANTILLA LE TOCA A UNA LÁMINA.
 *
 * Manda la que tenga guardada. Si no tiene, se deduce de lo que lleva
 * dentro: las setenta y tres que ya existen se escribieron antes de que
 * esto existiera y tienen que seguir viéndose bien sin tocarlas.
 */
export function plantillaDe(d: Diapositiva): Plantilla {
  if (d.plantilla) return d.plantilla
  if (d.desglose?.length) return 'desglose'
  if (d.precios?.length) return 'precios'
  if (d.id === 'garantia') return 'garantia'
  if (d.id === 'oferta-logo' || d.id === 'portada') return 'portada'
  // Las portadas de fase, centradas. El orden importa: si este atajo
  // mirase también "no tiene puntos", se llevaría por delante las
  // láminas que sí tienen mockup y no tienen lista, como el destino de
  // la formación, y se quedarían sin hueco para la imagen.
  if (d.id.endsWith('-portada')) return 'centro'
  if (d.id.startsWith('caso-') || d.id.endsWith('-caso')) return 'caso'
  if (d.id === 'para-quien' || d.id === 'para-quien-no') return 'lista'
  if (d.imagen && d.bloques.length > 0) return 'entregable'
  if (d.imagen) return 'centro-medio'
  if (d.bloques.length > 0) return 'columnas'
  return 'centro'
}

/** El sitio de una pieza: el que movió a mano, o el de la plantilla. */
/** Donde cae una imagen en una maqueta que no le había reservado sitio. */
const IMAGEN_SUELTA: Hueco = { x: 56, y: 26, an: 38, al: 48 }

export function huecoDe(
  d: Diapositiva,
  clave: ClaveCaja,
  plantilla: Plantilla,
): Hueco | null {
  const base = PLANTILLAS[plantilla][clave]
  const suyo = d.cajas?.[clave]
  // Una imagen subida SIEMPRE tiene sitio, aunque su maqueta no lo
  // previera. Sin esto, subir una foto a una lámina de frase suelta la
  // guardaba y no la enseñaba en ningún lado, que es la peor manera
  // posible de perder el trabajo de alguien.
  if (!base && !suyo && clave === 'imagen' && d.imagen) {
    return IMAGEN_SUELTA
  }
  if (!base && !suyo) return null
  return { ...(base ?? { x: 10, y: 40, an: 50 }), ...(suyo ?? {}) }
}
