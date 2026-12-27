import { darAltaIntensivo } from './alta'
import { correoPorApi, forma, leerPago } from './aviso'
import { marcarHecho } from './pendientes'

/**
 * QUÉ HACER CON UN AVISO DE WHOP (ya con la firma comprobada).
 *
 * Lo usan el webhook y el reintento de pendientes, para que los dos
 * decidan exactamente igual.
 *   · ignorado  → no es una compra cobrada del Intensivo. No se hace nada.
 *   · hecho     → alta completa (o ya lo estaba).
 *   · pendiente → es del Intensivo pero falta su correo: hay que guardarlo.
 *   · error     → algo falló y reintentar puede arreglarlo.
 */
export type Resultado =
  | { tipo: 'ignorado'; motivo: string }
  | { tipo: 'hecho'; pago: string; detalle: string }
  | { tipo: 'pendiente'; pago: string; motivo: string }
  | { tipo: 'error'; pago: string; motivo: string }

/** Estados de un pago que NO dan plaza. Cualquier otro (p. ej. «paid») sí. */
const SIN_COBRAR = new Set(['draft', 'open', 'pending', 'failed', 'canceled', 'void', 'uncollectible', 'refunded'])

function idsDelIntensivo() {
  return new Set(
    (process.env.WHOP_INTENSIVO_IDS ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  )
}

export async function procesarAviso(cuerpo: unknown): Promise<Resultado> {
  const p = leerPago(cuerpo)
  if (!p) return { tipo: 'ignorado', motivo: 'formato' }
  if (p.tipo !== 'payment.succeeded') return { tipo: 'ignorado', motivo: p.tipo || 'sin tipo' }
  if (p.estado && SIN_COBRAR.has(p.estado)) return { tipo: 'ignorado', motivo: `estado ${p.estado}` }

  const ids = idsDelIntensivo()
  if (!ids.size) {
    // Sin la lista no se sabe qué es del Intensivo: mejor que Whop reintente que perder ventas.
    console.error('[whop] falta WHOP_INTENSIVO_IDS')
    return { tipo: 'error', pago: p.pago, motivo: 'falta WHOP_INTENSIVO_IDS' }
  }
  if (!p.ids.some((x) => ids.has(x))) {
    console.warn(`[whop] pago ${p.pago} de otro producto (${p.ids.join(', ') || 'sin ids'}): no toca`)
    return { tipo: 'ignorado', motivo: 'otro producto' }
  }

  const email = p.email || (await correoPorApi(p.pago, p.miembro))
  if (!email) {
    console.error(`[whop] pago ${p.pago} del Intensivo SIN correo. Forma del aviso: ${JSON.stringify(forma(cuerpo))}`)
    return { tipo: 'pendiente', pago: p.pago, motivo: 'sin correo' }
  }

  const r = await darAltaIntensivo({
    pago: p.pago,
    email,
    nombre: p.nombre,
    importe: p.importe,
    moneda: p.moneda,
    fecha: p.fecha,
  })
  if (!r.ok && r.revisar) {
    console.error(`[whop] pago ${p.pago} del Intensivo para revisar a mano: ${r.error}`)
    return { tipo: 'pendiente', pago: p.pago, motivo: r.error }
  }
  if (!r.ok) return { tipo: 'error', pago: p.pago, motivo: r.error }
  await marcarHecho(p.pago)
  return {
    tipo: 'hecho',
    pago: p.pago,
    detalle: `${r.cuentaNueva ? 'cuenta nueva' : 'cuenta existente'}, ${r.fichaNueva ? 'ficha nueva' : 'ficha existente'}${
      r.correo ? ', bienvenida enviada' : ''
    }${r.etiqueta ? ', etiqueta de cliente en Systeme' : ', SIN etiqueta en Systeme'}`,
  }
}
