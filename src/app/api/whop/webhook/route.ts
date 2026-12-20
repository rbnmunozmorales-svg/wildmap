import { NextResponse, type NextRequest } from 'next/server'
import { firmaValida } from '@/features/whop/firma'
import { procesarAviso } from '@/features/whop/procesar'
import { guardarPendiente } from '@/features/whop/pendientes'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/**
 * AVISOS DE WHOP · «payment.succeeded».
 *
 * Cada compra del Intensivo da de alta al comprador sola (ver
 * `features/whop/procesar.ts` y `alta.ts`). Solo cuentan los productos o
 * planes de WHOP_INTENSIVO_IDS (separados por comas): se cambian en
 * Vercel sin tocar código. Un producto que no esté, se ignora con 200.
 *
 * Respuestas:
 *   · 401 si la firma no es de Whop.
 *   · 200 si está hecho, no nos toca, o quedó guardado como pendiente
 *     (llegó sin correo: ver `whop_avisos`).
 *   · 500 si algo falló de verdad, para que Whop lo reintente. El alta es
 *     repetible y no duplica nada. Nunca se pierde una compra.
 */
export async function POST(request: NextRequest) {
  const secreto = process.env.WHOP_WEBHOOK_SECRET?.trim() ?? ''
  if (!secreto) {
    console.error('[whop] falta WHOP_WEBHOOK_SECRET')
    return NextResponse.json({ error: 'sin configurar' }, { status: 500 })
  }

  // La firma se comprueba sobre el cuerpo crudo, antes de leerlo como JSON.
  const crudo = await request.text()
  const valida = firmaValida(
    secreto,
    {
      id: request.headers.get('webhook-id'),
      ts: request.headers.get('webhook-timestamp'),
      firma: request.headers.get('webhook-signature'),
    },
    crudo,
  )
  if (!valida) {
    console.warn('[whop] aviso con firma no válida')
    return NextResponse.json({ error: 'firma no válida' }, { status: 401 })
  }

  let cuerpo: unknown
  try {
    cuerpo = JSON.parse(crudo)
  } catch {
    console.warn('[whop] aviso que no es JSON')
    return NextResponse.json({ ok: true, ignorado: 'formato' })
  }

  const r = await procesarAviso(cuerpo)
  switch (r.tipo) {
    case 'ignorado':
      return NextResponse.json({ ok: true, ignorado: r.motivo })
    case 'hecho':
      console.log(`[whop] pago ${r.pago}: alta hecha (${r.detalle})`)
      return NextResponse.json({ ok: true })
    case 'pendiente': {
      const guardado = await guardarPendiente(r.pago, r.motivo, cuerpo)
      // Sin dónde guardarlo, que Whop lo vuelva a mandar más tarde.
      return guardado
        ? NextResponse.json({ ok: true, pendiente: r.motivo })
        : NextResponse.json({ error: 'pendiente sin guardar' }, { status: 500 })
    }
    case 'error':
      console.error(`[whop] alta del pago ${r.pago} falló: ${r.motivo}`)
      await guardarPendiente(r.pago, r.motivo.slice(0, 300), cuerpo)
      return NextResponse.json({ error: 'alta sin terminar' }, { status: 500 })
  }
}
