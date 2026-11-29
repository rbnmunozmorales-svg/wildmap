/**
 * EL TEXTO CON FORMATO DE UNA LÁMINA.
 *
 * Dentro de una lámina se puede poner una palabra en negrita, en
 * cursiva o de otro color. Eso obliga a guardar el texto como HTML, y
 * guardar HTML que después se pinta obliga a limpiarlo: la
 * presentación se comparte por un enlace público, así que lo que se
 * guarda aquí acaba en el navegador de otra persona.
 *
 * La lista de lo permitido es cortísima a propósito. Todo lo que no
 * esté en ella se cae, incluidas las etiquetas raras que pega un
 * navegador cuando copias desde Word o desde una página.
 */

const PERMITIDAS = /^\/?(b|strong|i|em|u|br|span)$/i

/** Un color que se puede pintar sin miedo. Nada de `url()` ni funciones. */
const COLOR_SEGURO = /^(#[0-9a-f]{3,8}|rgba?\(\s*[\d.\s,%]+\)|[a-z]{3,20})$/i

export function sanear(html: string): string {
  if (!html) return ''
  return html
    // 1 · fuera todo lo que no esté en la lista
    .replace(/<\/?\s*([a-z0-9-]+)\b[^>]*>/gi, (etiqueta, nombre: string) => {
      if (!PERMITIDAS.test(nombre)) return ''
      if (!/^<span/i.test(etiqueta)) return `<${etiqueta.startsWith('</') ? '/' : ''}${nombre.toLowerCase()}>`
      return limpiarSpan(etiqueta)
    })
    // 2 · y fuera cualquier manejador que se haya colado suelto
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]*)/gi, '')
}

/** De un `<span>` solo sobreviven el color y la negrita. */
function limpiarSpan(etiqueta: string): string {
  const estilo = /style\s*=\s*"([^"]*)"|style\s*=\s*'([^']*)'/i.exec(etiqueta)
  const css = (estilo?.[1] ?? estilo?.[2] ?? '').trim()
  const color = /(?:^|;)\s*color\s*:\s*([^;]+)/i.exec(css)?.[1]?.trim()
  const negrita = /font-weight\s*:\s*(bold|[5-9]00)/i.test(css)
  const partes = [
    color && COLOR_SEGURO.test(color) ? `color:${color}` : '',
    negrita ? 'font-weight:700' : '',
  ].filter(Boolean)
  return partes.length ? `<span style="${partes.join(';')}">` : '<span>'
}

/**
 * El texto tal cual, sin formato.
 *
 * Para el carril de la izquierda y para cualquier sitio donde una
 * etiqueta suelta se leería como parte del título.
 */
export function enLimpio(html: string): string {
  return sanear(html)
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
