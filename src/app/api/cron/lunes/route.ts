import { NextResponse } from 'next/server'
import { recogerSalvajes } from '@/features/lunes/recoger'
import { correoSalvaje, asuntoSalvaje } from '@/features/lunes/correoSalvaje'
import { correoRuben, asuntoRuben } from '@/features/lunes/correos'
import { sendViaResend } from '@/features/email/services/emailSender'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

/**
 * EL LUNES.
 *
 * Un correo a cada salvaje con el único gesto de su semana, y uno a
 * Rubén con quién se está cayendo.
 *
 * ⛔ NO MANDA NADA MIENTRAS `LUNES_ENVIAR` NO VALGA 'si'.
 *
 * Esa variable no está puesta a propósito. El cron puede dispararse
 * todos los lunes y no sale ni un correo: devuelve lo que HABRÍA
 * mandado y se calla. Esto son veintidós personas que han pagado
 * 2.990 €, y un correo mal mandado no se puede desmandar.
 *
 * Para verlo sin esperar al lunes:
 *   /api/cron/lunes?forzar=1              → qué saldría, en JSON
 *   /api/cron/lunes?forzar=1&previa=<id>  → ese correo, tal cual se ve
 *
 * Para que mande de verdad: poner LUNES_ENVIAR=si en Vercel.
 */
export async function GET(req: Request) {
  const url = new URL(req.url)

  // La misma llave que el otro cron. Vercel la manda en su cabecera.
  const esperado = process.env.CRON_SECRET
  if (esperado) {
    const dado = req.headers.get('x-cron-secret') ?? url.searchParams.get('llave') ?? ''
    const deVercel = (req.headers.get('authorization') ?? '') === `Bearer ${esperado}`
    if (dado !== esperado && !deVercel) {
      return NextResponse.json({ ok: false, error: 'no autorizado' }, { status: 401 })
    }
  }

  const forzar = url.searchParams.get('forzar') === '1'
  // Lunes en España. El cron corre en UTC y un domingo a las 23:30
  // en Londres ya es lunes en Madrid.
  const ahoraES = new Date(
    new Date().toLocaleString('en-US', { timeZone: 'Europe/Madrid' }),
  )
  if (!forzar && ahoraES.getDay() !== 1) {
    return NextResponse.json({ ok: true, saltado: 'hoy no es lunes' })
  }

  let salvajes
  try {
    salvajes = await recogerSalvajes()
  } catch (e) {
    console.error(`[lunes] no se pudieron leer los salvajes: ${String(e)}`)
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 })
  }

  // Ver un correo concreto tal y como se verá, sin mandarlo.
  const previa = url.searchParams.get('previa')
  if (previa) {
    if (previa === 'ruben') {
      return new NextResponse(correoRuben(salvajes), {
        headers: { 'content-type': 'text/html; charset=utf-8' },
      })
    }
    const s = salvajes.find((x) => x.id === previa || x.correo === previa)
    if (!s) return NextResponse.json({ ok: false, error: 'no encuentro a esa persona' }, { status: 404 })
    return new NextResponse(correoSalvaje(s), {
      headers: { 'content-type': 'text/html; charset=utf-8' },
    })
  }

  const resumen = salvajes.map((s) => ({
    nombre: s.nombre,
    correo: s.correo,
    modulos: s.superados,
    ausente: s.ausente,
    asunto: asuntoSalvaje(s),
    gesto: s.gesto.que,
    alerta: s.alerta,
  }))

  // ───────────────────────────────────────────────────────────────
  const autorizado = process.env.LUNES_ENVIAR === 'si'
  if (!autorizado) {
    return NextResponse.json({
      ok: true,
      enviado: false,
      motivo: 'LUNES_ENVIAR no está en "si". No se ha mandado nada.',
      serian: salvajes.length + 1,
      aRuben: asuntoRuben(salvajes),
      salvajes: resumen,
    })
  }
  // ───────────────────────────────────────────────────────────────

  const fallos: string[] = []
  let enviados = 0
  for (const s of salvajes) {
    const r = await sendViaResend({
      to: s.correo,
      subject: asuntoSalvaje(s),
      html: correoSalvaje(s),
      fromName: 'Rubén Salvaje',
    })
    if (r.success) enviados++
    else fallos.push(`${s.nombre}: ${r.error}`)
    // De uno en uno y sin prisa. Veintidós de golpe contra el límite
    // de Resend se traduce en gente que no recibe nada y nadie se
    // entera hasta el martes.
    await new Promise((r) => setTimeout(r, 600))
  }

  const aRuben = process.env.ADMIN_EMAILS?.split(',')[0]?.trim() ?? 'rbn.munozmorales@gmail.com'
  const parte = await sendViaResend({
    to: aRuben,
    subject: asuntoRuben(salvajes),
    html: correoRuben(salvajes),
    fromName: 'Wild Map',
  })

  return NextResponse.json({
    ok: true,
    enviado: true,
    enviados,
    deTotal: salvajes.length,
    parteARuben: parte.success,
    fallos,
  })
}
