/**
 * La foto de una ficha, al tamaño al que se ve.
 *
 * Las fotos se suben tal cual (una de 1254 px pesa 2 MB) y se pintan en
 * un círculo de 36 o 54 px. Al abrir una lección, esa descarga competía
 * con el vídeo de YouTube y lo retrasaba segundos (Rubén, 29 dic 2026).
 * Supabase la sirve recortada: la misma foto en 14 KB.
 *
 * Solo toca las fotos públicas de nuestro Storage; cualquier otra
 * dirección vuelve igual. Si la versión pequeña fallara, `fotoOriginal`
 * pone la de siempre.
 */
const PUBLICA = '/storage/v1/object/public/'

export function fotoPequena(url: string, px: number): string {
  if (!url.includes(PUBLICA)) return url
  const lado = Math.round(px * 3) // nítida en pantallas retina
  const sep = url.includes('?') ? '&' : '?'
  return url.replace(PUBLICA, '/storage/v1/render/image/public/') +
    `${sep}width=${lado}&height=${lado}&resize=cover&quality=80`
}

/** onError de la <img>: si la pequeña no llega, la original. */
export function fotoOriginal(url: string) {
  return (e: { currentTarget: HTMLImageElement }) => {
    const i = e.currentTarget
    if (i.dataset.original !== '1') {
      i.dataset.original = '1'
      i.src = url
    }
  }
}
