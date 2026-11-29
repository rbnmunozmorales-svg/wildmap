/**
 * CÓMO SE SACA EL PÍXEL, PASO A PASO.
 *
 * Vive aquí suelto y no en `acciones.ts`, que lleva 'use server' y de
 * esos ficheros solo pueden salir funciones asíncronas.
 *
 * El píxel es lo que separa una campaña que aprende de una que paga a
 * ciegas. Sin él, Meta no sabe quién se registró, así que no puede
 * buscar más gente parecida ni decirte cuánto te cuesta un registro de
 * verdad. Es el primer paso de la publicidad y es donde se atasca
 * absolutamente todo el mundo la primera vez.
 *
 * OJO CON EL NOMBRE. Meta ha dejado de llamarlo "píxel" dentro de su
 * panel: ahora la pantalla pone "conjunto de datos" y el número sale
 * como "identificador del conjunto de datos". Es el mismo número de
 * siempre, pero quien busque la palabra "píxel" no la encuentra y da
 * por hecho que no lo tiene. Por eso los pasos nombran las dos cosas.
 */

export interface PasoPixel {
  titulo: string
  detalle: string
}

export const PASOS_PIXEL: PasoPixel[] = [
  {
    titulo: 'Entra en business.facebook.com',
    detalle: 'Con la misma cuenta desde la que pagas los anuncios, no con otra.',
  },
  {
    titulo: 'Abre el Administrador de eventos',
    detalle: 'Está en el menú de la izquierda. En inglés sale como Events Manager.',
  },
  {
    titulo: 'Busca Orígenes de datos',
    detalle:
      'Si ya tienes uno, aparece en la lista. Si no tienes ninguno, dale a Conectar orígenes de datos, elige Web, ponle el nombre de tu negocio y créalo.',
  },
  {
    titulo: 'Entra en él y copia el número',
    detalle:
      'Debajo del nombre verás el identificador. Meta lo llama ahora conjunto de datos y antes lo llamaba píxel, pero el número es el mismo.',
  },
  {
    titulo: 'Pégalo aquí arriba',
    detalle: 'Son 15 o 16 cifras seguidas, sin letras, sin espacios y sin la palabra píxel.',
  },
]

/**
 * EL VÍDEO, CUANDO LO GRABE.
 *
 * El identificador de YouTube, los once caracteres del final de la
 * dirección. Mientras esté vacío, el hueco del vídeo no sale: una caja
 * negra vacía en mitad de la pantalla asusta más que ayuda.
 */
export const VIDEO_PIXEL = ''

/** Un identificador de Meta son 15 o 16 cifras, nada más. */
export function pixelValido(v: string | null | undefined): boolean {
  return /^\d{15,16}$/.test((v ?? '').trim())
}

/** Lo que se guarda: solo las cifras. Pegan la línea entera del panel de Meta. */
export function soloCifras(v: string): string {
  return v.replace(/\D/g, '').slice(0, 16)
}
