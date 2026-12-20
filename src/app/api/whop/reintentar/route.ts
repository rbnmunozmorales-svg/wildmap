import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { procesarAviso } from '@/features/whop/procesar'
import { anotarIntento, leerPendientes, marcarHecho } from '@/features/whop/pendientes'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/**
 * POST /api/whop/reintentar · SOLO ADMIN.
 *
 * Vuelve a pasar los avisos de Whop guardados como pendientes (por
 * ejemplo, llegaron sin correo y ahora ya hay WHOP_API_KEY para pedirlo).
 * Los que salen bien quedan como hechos; los demás siguen pendientes.
 */
export async function POST() {
  const supabase = await createClient()
  const { data: admin } = await supabase.rpc('es_admin')
  if (admin !== true) return NextResponse.json({ error: 'solo admin' }, { status: 403 })

  const pendientes = await leerPendientes()
  if (!pendientes) return NextResponse.json({ error: 'no se pudieron leer' }, { status: 500 })

  const resumen: { pago: string; resultado: string }[] = []
  for (const p of pendientes) {
    const r = await procesarAviso(p.cuerpo)
    if (r.tipo === 'pendiente' || r.tipo === 'error') {
      await anotarIntento(p.pago, p.intentos + 1, r.motivo.slice(0, 300))
      resumen.push({ pago: p.pago, resultado: `sigue pendiente: ${r.motivo}` })
    } else {
      if (r.tipo === 'ignorado') await marcarHecho(p.pago, 'descartado', r.motivo)
      resumen.push({ pago: p.pago, resultado: r.tipo === 'hecho' ? 'hecho' : `ignorado: ${r.motivo}` })
    }
  }
  return NextResponse.json({ ok: true, revisados: resumen.length, resumen })
}
