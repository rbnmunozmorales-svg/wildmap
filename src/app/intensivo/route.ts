import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { COOKIE_SELLO, leerSello } from '@/features/acceso/sello'
import { getLaunchCapacity } from '@/features/launch/services/launchService'
import { htmlAcademia } from '@/features/intensivo/academia/servidor'
import { comproIntensivo } from '@/features/intensivo/academia/compra'
import { nombrePropio } from '@/shared/lib/nombre-propio'

export const dynamic = 'force-dynamic'

/**
 * /intensivo · LA ACADEMIA DEL INTENSIVO SALVAJE.
 *
 * Entra quien tiene programa Intensivo, y también los de 11.10K y
 * 11.100K (desde «Acceso exclusivo para salvajes») y el admin. El resto
 * vuelve a /acceso. El proxy ya ha pasado por el cierre de acceso, así
 * que aquí el sello está; si no, se manda al portero.
 */
const PUEDEN = ['intensivo', '11.10k', '11.100k']

export async function GET(request: NextRequest) {
  const url = request.nextUrl
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.redirect(new URL('/acceso', request.url))

  const sello = await leerSello(request.cookies.get(COOKIE_SELLO)?.value, user.id)
  if (!sello) {
    const a = new URL('/acceso/comprobar', request.url)
    a.searchParams.set('next', url.pathname + url.search)
    return NextResponse.redirect(a)
  }
  if (!sello.a && !PUEDEN.includes(sello.p ?? '')) {
    return NextResponse.redirect(new URL('/acceso', request.url))
  }

  const [estadoR, perfilR, fichaR, compraIntensivo] = await Promise.all([
    supabase.from('intensivo_estado').select('clave, valor, actualizado_en').eq('usuario_id', user.id),
    supabase.from('profiles').select('full_name').eq('id', user.id).maybeSingle(),
    // la misma foto que en 11.10K (la de su ficha de Los Salvajes), si la tiene
    // y, si es de 11.10K, sus datos básicos para rellenar la ficha del Intensivo
    supabase
      .from('fichas_salvajes')
      .select('foto_url, nombre, ciudad, telefono, cumple_dia, cumple_mes, instagram, youtube, frase_favorita')
      .eq('id', user.id)
      .maybeSingle(),
    // de 11.10K / 11.100K: si además compró el Intensivo, hace el proceso entero
    !sello.a && sello.p !== 'intensivo' ? comproIntensivo(user.id) : Promise.resolve(false),
  ])

  const sinTabla = !!estadoR.error && /intensivo_estado|42P01|PGRST205/i.test(
    `${estadoR.error.code} ${estadoR.error.message}`,
  )
  if (estadoR.error && !sinTabla) {
    console.error(`[intensivo] no se pudo leer el progreso: ${estadoR.error.message}`)
    // Enseñarle una academia vacía haría que lo que toque pisara su
    // progreso guardado. Mejor pedirle que recargue: no ha perdido nada.
    return new NextResponse(PAGINA_REINTENTO, {
      status: 503,
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
    })
  }
  const estado = estadoR.error
    ? null
    : Object.fromEntries((estadoR.data ?? []).map((f) => [f.clave, f.valor]))
  // cuándo se guardó cada clave: el puente no sube encima algo más viejo
  const horas = estadoR.error
    ? {}
    : Object.fromEntries((estadoR.data ?? []).map((f) => [f.clave, new Date(f.actualizado_en).getTime()]))

  // Primero la ficha; si aún no tiene, lo que trajo al registrarse (Google
  // lo trae siempre); y como último recurso, la parte del correo.
  const meta = user.user_metadata ?? {}
  const completo = nombrePropio(String(perfilR.data?.full_name || meta.full_name || meta.name || ''))
  const nombre =
    completo.split(/\s+/)[0] ||
    (user.email ?? '').split('@')[0].replace(/[._\-\d]+/g, ' ').trim().split(' ')[0].replace(/^./, (c) => c.toUpperCase())

  // Quien también es de 11.10K ve su ficha de 11.10K, con la misma
  // etiqueta que allí (ver AppShell). Si falla, la de la academia.
  let fichaOnceDiez: { plan: string } | null = null
  if (sello.a || sello.p === '11.10k' || sello.p === '11.100k') {
    try {
      const capacidad = await getLaunchCapacity()
      fichaOnceDiez = { plan: capacidad.max > 1 ? 'Acceso completo' : 'Tu lanzamiento' }
    } catch {
      fichaOnceDiez = { plan: 'Tu lanzamiento' }
    }
  }

  // El panel de Rubén (admin) lo ve todo abierto, sin candados de fecha
  // (Rubén, 21 dic 2026): sin ?fecha, la academia se pinta como si el
  // Intensivo ya hubiera terminado (después del último Aura Dorada). Con
  // ?fecha= sigue pudiendo verla en el día que quiera. Nadie más cambia.
  const FECHA_ADMIN = '2027-03-31T12:00'
  const fecha = url.searchParams.get('fecha') || (sello.a ? FECHA_ADMIN : '')
  const pantalla = url.searchParams.get('pantalla') ?? ''
  const html = await htmlAcademia({
    uid: user.id,
    nombre,
    nombreCompleto: completo || nombre,
    nombreReal: completo,
    email: user.email ?? '',
    foto: (fichaR.data?.foto_url as string | null | undefined) || null,
    fichaOnceDiez,
    // Solo a quien también es de 11.10K (o admin): sus datos de Los Salvajes
    // de punto de partida en la ficha del Intensivo. Al de solo Intensivo,
    // nada de 11.10K.
    fichaSalvaje: fichaOnceDiez ? datosFicha(fichaR.data) : null,
    programa: sello.p,
    ...(compraIntensivo ? { compraIntensivo: true } : {}),
    admin: sello.a,
    estado,
    horas,
    sinTabla,
    ...(sello.a && /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(fecha) ? { fecha } : {}),
    ...(sello.a && ['bienvenida', 'antes', 'academia'].includes(pantalla) ? { forzar: pantalla } : {}),
  })

  return new NextResponse(html, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
    },
  })
}

const PAGINA_REINTENTO = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Intensivo Salvaje</title><meta name="robots" content="noindex"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;600&display=swap"></head><body style="margin:0;min-height:100vh;display:grid;place-items:center;font-family:Poppins,system-ui,sans-serif;background:#fbf8f1;color:#2a2418;text-align:center"><div style="max-width:420px;padding:24px"><img src="/intensivo-app/assets/sello-is.webp" alt="" width="72" style="opacity:.9" onerror="this.remove()"><h1 style="font-size:22px;margin:16px 0 8px">Un momento, salvaje</h1><p style="font-weight:300;line-height:1.6">No hemos podido traer tu progreso ahora mismo. Está a salvo. Vuelve a intentarlo en unos segundos.</p><button onclick="location.reload()" style="margin-top:12px;padding:12px 22px;border:0;border-radius:10px;background:linear-gradient(158deg,#b8912a,#f5e090,#9a7018);font:600 14px Poppins,system-ui;cursor:pointer">Volver a intentarlo</button><p style="margin-top:18px;font-size:13px"><a href="/acceso" style="color:#9a7018">Ir a Acceso exclusivo</a></p></div></body></html>`

/** Los datos básicos de su ficha de 11.10K, con los mismos nombres de campo. */
function datosFicha(f: Record<string, unknown> | null): Record<string, string> | null {
  if (!f) return null
  const campos = ['foto_url', 'nombre', 'ciudad', 'telefono', 'cumple_dia', 'cumple_mes', 'instagram', 'youtube', 'frase_favorita']
  const r: Record<string, string> = {}
  for (const c of campos) if (f[c] != null && f[c] !== '') r[c] = String(f[c])
  return Object.keys(r).length ? r : null
}
