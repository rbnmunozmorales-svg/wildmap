import { createHmac, timingSafeEqual } from 'node:crypto'

/**
 * ¿DE VERDAD LO MANDA WHOP?
 *
 * Whop firma cada aviso (Standard Webhooks): HMAC-SHA256 de
 * `{webhook-id}.{webhook-timestamp}.{cuerpo tal cual}` con el secreto
 * entero (`ws_…`, como texto, sin decodificar), en base64, y lo manda en
 * `webhook-signature` como `v1,<firma>` (puede haber varias separadas
 * por espacios). Un aviso con más de 5 minutos se rechaza: así una copia
 * capturada no sirve para colarse más tarde.
 */
const TOLERANCIA_S = 5 * 60

export function firmaValida(
  secreto: string,
  cabeceras: { id: string | null; ts: string | null; firma: string | null },
  cuerpo: string,
  ahora = Date.now(),
): boolean {
  const { id, ts, firma } = cabeceras
  if (!secreto || !id || !ts || !firma) return false
  const segundos = Number(ts)
  if (!Number.isFinite(segundos) || Math.abs(ahora / 1000 - segundos) > TOLERANCIA_S) return false

  const esperada = createHmac('sha256', Buffer.from(secreto, 'utf8'))
    .update(`${id}.${ts}.${cuerpo}`)
    .digest()

  return firma.split(' ').some((parte) => {
    const [version, valor] = parte.split(',')
    if (version !== 'v1' || !valor) return false
    const recibida = Buffer.from(valor, 'base64')
    return recibida.length === esperada.length && timingSafeEqual(recibida, esperada)
  })
}
