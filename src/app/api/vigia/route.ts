import { NextResponse } from 'next/server'
import { comprobarTodo } from '@/features/vigia/comprobar'
import { sendViaResend } from '@/features/email/services/emailSender'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

/** A quién se avisa. */
const AVISAR_A = 'rbn.munozmorales@gmail.com'

/**
 * Recuerda el último aviso para no mandar cien correos seguidos
 * mientras dura una caída. Vive en memoria del proceso: si el proceso
 * se recicla y manda un correo de más, prefiero eso a que no mande
 * ninguno.
 */
let ultimoAviso = 0
const UNA_HORA = 60 * 60 * 1000

export async function GET(req: Request) {
  // Si alguien pone CRON_SECRET, se exige. Si no, sigue siendo útil
  // llamarlo a mano desde el navegador.
  const secreto = process.env.CRON_SECRET
  const cabecera = req.headers.get('authorization')
  if (secreto && cabecera !== `Bearer ${secreto}`) {
    const url = new URL(req.url)
    if (url.searchParams.get('clave') !== secreto) {
      return NextResponse.json({ error: 'no autorizado' }, { status: 401 })
    }
  }

  const puertas = await comprobarTodo()
  const caidas = puertas.filter((p) => !p.ok)
  const momento = new Date().toLocaleString('es-ES', { timeZone: 'Europe/Madrid' })

  if (caidas.length && Date.now() - ultimoAviso > UNA_HORA) {
    ultimoAviso = Date.now()
    const filas = puertas
      .map(
        (p) =>
          `<tr><td style="padding:8px 14px;border-bottom:1px solid #eee">${p.nombre}</td>` +
          `<td style="padding:8px 14px;border-bottom:1px solid #eee;font-weight:700;color:${p.ok ? '#1a6b4a' : '#8c2b1f'}">` +
          `${p.ok ? 'bien' : 'CAÍDO'}${p.estado ? ` (${p.estado})` : ''}</td></tr>`,
      )
      .join('')
    await sendViaResend({
      to: AVISAR_A,
      subject: `WildMap caído: ${caidas.map((c) => c.nombre).join(', ')}`,
      html:
        `<div style="font-family:system-ui,sans-serif;max-width:520px;color:#111">` +
        `<h2 style="margin:0 0 6px">Algo no responde en WildMap</h2>` +
        `<p style="color:#666;margin:0 0 18px">${momento}</p>` +
        `<table style="width:100%;border-collapse:collapse;font-size:14px">${filas}</table>` +
        `<p style="margin-top:18px;font-size:13px;color:#444">${caidas.map((c) => `<b>${c.nombre}</b>: ${c.detalle ?? 'sin respuesta'}`).join('<br>')}</p>` +
        `<p style="margin-top:18px;font-size:13px">Si pone 402, es que Supabase ha cortado por cuota y hay que mirar la facturación.</p>` +
        `</div>`,
    })
  }

  return NextResponse.json({
    momento,
    todoBien: caidas.length === 0,
    puertas,
    avisoEnviado: caidas.length > 0 && Date.now() - ultimoAviso < 5000,
  })
}
