import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { COOKIE_SELLO, leerSello } from '@/features/acceso/sello'
import { htmlAcademia } from '@/features/intensivo/academia/servidor'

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

  const [estadoR, perfilR] = await Promise.all([
    supabase.from('intensivo_estado').select('clave, valor').eq('usuario_id', user.id),
    supabase.from('profiles').select('full_name').eq('id', user.id).maybeSingle(),
  ])

  const sinTabla = !!estadoR.error && /intensivo_estado|42P01|PGRST205/i.test(
    `${estadoR.error.code} ${estadoR.error.message}`,
  )
  if (estadoR.error && !sinTabla) {
    console.error(`[intensivo] no se pudo leer el progreso: ${estadoR.error.message}`)
  }
  const estado = estadoR.error
    ? null
    : Object.fromEntries((estadoR.data ?? []).map((f) => [f.clave, f.valor]))

  // Primero la ficha; si aún no tiene, lo que trajo al registrarse (Google
  // lo trae siempre); y como último recurso, la parte del correo.
  const meta = user.user_metadata ?? {}
  const completo = String(perfilR.data?.full_name || meta.full_name || meta.name || '').trim()
  const nombre =
    completo.split(/\s+/)[0] ||
    (user.email ?? '').split('@')[0].replace(/[._\-\d]+/g, ' ').trim().split(' ')[0].replace(/^./, (c) => c.toUpperCase())

  const fecha = url.searchParams.get('fecha') ?? ''
  const pantalla = url.searchParams.get('pantalla') ?? ''
  const html = await htmlAcademia({
    uid: user.id,
    nombre,
    programa: sello.p,
    admin: sello.a,
    estado,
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
