import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { firmaValida } from '@/features/whop/firma'
import { darAltaIntensivo } from '@/features/whop/alta'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/**
 * AVISOS DE WHOP · «payment.succeeded».
 *
 * Cada compra del Intensivo da de alta al comprador sola (ver
 * `features/whop/alta.ts`). Solo cuentan los productos o planes que
 * diga WHOP_INTENSIVO_IDS (ids `prod_…` o `plan_…`, separados por
 * comas): el de 990 € y el de prueba de 1 $. Lo demás se ignora.
 *
 * Respuestas: 401 si la firma no es de Whop; 200 si está hecho o no nos
 * toca; 500 si algo falló de verdad, para que Whop lo reintente (el
 * alta es repetible y no duplica nada).
 */
const aviso = z.object({
  type: z.string(),
  data: z
    .object({
      id: z.string(),
      status: z.string().nullish(),
      product_id: z.string().nullish(),
      variant_id: z.string().nullish(),
      plan_id: z.string().nullish(),
      customer_email: z.string().nullish(),
      user: z.object({ name: z.string().nullish(), username: z.string().nullish() }).nullish(),
      currency: z.string().nullish(),
      total: z.object({ amount: z.union([z.string(), z.number()]) }).nullish(),
      paid_at: z.string().nullish(),
      created_at: z.string().nullish(),
    })
    .passthrough(),
})

function idsDelIntensivo() {
  return new Set(
    (process.env.WHOP_INTENSIVO_IDS ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  )
}

export async function POST(request: NextRequest) {
  const secreto = process.env.WHOP_WEBHOOK_SECRET ?? ''
  if (!secreto) {
    console.error('[whop] falta WHOP_WEBHOOK_SECRET')
    return NextResponse.json({ error: 'sin configurar' }, { status: 500 })
  }

  // La firma se comprueba sobre el cuerpo crudo, antes de leerlo como JSON.
  const cuerpo = await request.text()
  const valida = firmaValida(
    secreto,
    {
      id: request.headers.get('webhook-id'),
      ts: request.headers.get('webhook-timestamp'),
      firma: request.headers.get('webhook-signature'),
    },
    cuerpo,
  )
  if (!valida) {
    console.warn('[whop] aviso con firma no válida')
    return NextResponse.json({ error: 'firma no válida' }, { status: 401 })
  }

  let datos: z.infer<typeof aviso>
  try {
    datos = aviso.parse(JSON.parse(cuerpo))
  } catch {
    console.warn('[whop] aviso que no se entiende')
    return NextResponse.json({ ok: true, ignorado: 'formato' })
  }
  if (datos.type !== 'payment.succeeded') return NextResponse.json({ ok: true, ignorado: datos.type })

  const p = datos.data
  // Solo un pago cobrado da plaza (no uno pendiente ni uno devuelto).
  if (p.status && p.status !== 'paid') {
    console.log(`[whop] pago ${p.id} en estado ${p.status}: no da alta`)
    return NextResponse.json({ ok: true, ignorado: `estado ${p.status}` })
  }
  const ids = idsDelIntensivo()
  const delIntensivo = [p.product_id, p.variant_id, p.plan_id].some((x) => x && ids.has(x))
  if (!delIntensivo) {
    console.log(`[whop] pago ${p.id} de otro producto (${p.product_id ?? '?'} / ${p.variant_id ?? '?'}): no toca`)
    return NextResponse.json({ ok: true, ignorado: 'otro producto' })
  }

  const email = (p.customer_email ?? '').trim().toLowerCase()
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    // Sin correo no hay a quién dar de alta; reintentar no lo arregla.
    console.error(`[whop] pago ${p.id} del Intensivo SIN correo: revisa el permiso member:email:read`)
    return NextResponse.json({ ok: true, ignorado: 'sin correo' })
  }

  const importe = p.total ? Number(p.total.amount) : NaN
  const r = await darAltaIntensivo({
    pago: p.id,
    email,
    nombre: (p.user?.name ?? '').trim().slice(0, 120),
    importe: Number.isFinite(importe) ? importe : null,
    moneda: p.currency?.toLowerCase() ?? null,
    fecha: p.paid_at ?? p.created_at ?? new Date().toISOString(),
  })
  if (!r.ok) {
    console.error(`[whop] alta del pago ${p.id} falló: ${r.error}`)
    return NextResponse.json({ error: 'alta sin terminar' }, { status: 500 })
  }
  console.log(
    `[whop] pago ${p.id}: alta hecha (${r.cuentaNueva ? 'cuenta nueva' : 'cuenta existente'}, ${
      r.fichaNueva ? 'ficha nueva' : 'ficha existente'
    }${r.correo ? ', bienvenida enviada' : ''})`,
  )
  return NextResponse.json({ ok: true })
}
