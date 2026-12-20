import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { getSupabaseUrl, getSupabaseAnonKey } from './env'
import { TRAS_ENTRAR } from '@/lib/rutas'
import { puerta } from '@/features/acceso/puerta'

type CookieToSet = { name: string; value: string; options?: CookieOptions }

/**
 * Lee la sesion de la cookie SIN salir a la red.
 *
 * ¿Por que? Este proxy corre en CADA peticion, incluidas las
 * navegaciones internas. Llamaba a `auth.getUser()`, que es una
 * llamada de red al servidor de Supabase. Con la base de datos en
 * Europa y el navegador en Lombok eso es ~1 segundo BLOQUEANTE antes
 * de que Next.js pueda empezar siquiera a responder. Durante ese
 * segundo el navegador no puede pintar nada, ni el esqueleto de
 * carga: por eso al pulsar un boton parecia que no pasaba nada.
 *
 * ¿Es seguro? Si, porque aqui NO se autoriza nada, solo se decide a
 * donde redirigir. La proteccion real de los datos esta en dos sitios
 * que no se tocan:
 *   · Las politicas RLS de la base de datos, que filtran por
 *     auth.uid() en cada consulta.
 *   · El `getUser()` de los Server Components, que si valida contra
 *     Supabase antes de entregar datos.
 *
 * Lo peor que puede pasar con un token manipulado aqui es que a
 * alguien se le deje entrar a una pantalla que despues no le devuelve
 * ni una fila.
 *
 * Si la cookie falta, no se entiende o esta caducada, se cae al
 * camino lento de siempre y se valida contra Supabase.
 */
function leerSesionDeLaCookie(request: NextRequest): { sesion: boolean | null; uid: string | null } {
  try {
    // @supabase/ssr parte la cookie en trozos .0, .1 ... cuando es larga.
    const trozos = request.cookies
      .getAll()
      .filter((c) => c.name.startsWith('sb-') && c.name.includes('-auth-token'))
      .sort((a, b) => a.name.localeCompare(b.name))

    if (trozos.length === 0) return { sesion: false, uid: null }

    let bruto = trozos.map((c) => c.value).join('')
    if (bruto.startsWith('base64-')) {
      bruto = Buffer.from(bruto.slice(7), 'base64').toString('utf8')
    }

    const sesion = JSON.parse(bruto)
    const token: string | undefined = sesion?.access_token
    if (!token) return { sesion: null, uid: null }

    const carga = JSON.parse(
      Buffer.from(token.split('.')[1], 'base64').toString('utf8'),
    )
    if (typeof carga?.exp !== 'number') return { sesion: null, uid: null }

    // Margen de 60 s: si esta a punto de caducar, que lo refresque
    // Supabase por el camino lento.
    const ahora = Math.floor(Date.now() / 1000)
    if (carga.exp - 60 <= ahora) return { sesion: null, uid: null }

    return { sesion: true, uid: typeof carga.sub === 'string' ? carga.sub : null }
  } catch {
    return { sesion: null, uid: null }
  }
}

export async function updateSession(request: NextRequest) {
  const path = request.nextUrl.pathname

  const isProtectedRoute =
    path.startsWith('/camino') ||
    path.startsWith('/formacion') ||
    path.startsWith('/admision') ||
    path.startsWith('/presentacion') ||
    path.startsWith('/post-lanzamiento') ||
    path.startsWith('/resultados') ||
    path.startsWith('/dashboard') ||
    path.startsWith('/onboarding') ||
    path.startsWith('/mi-lanzamiento') ||
    path === '/landing' ||
    path.startsWith('/landing/') ||
    path.startsWith('/crm') ||
    path.startsWith('/email') ||
    path.startsWith('/whatsapp') ||
    path.startsWith('/ventas') ||
    path.startsWith('/calendario') ||
    path.startsWith('/cuenta') ||
    path.startsWith('/marca') ||
    path.startsWith('/familia') ||
    path.startsWith('/directos') ||
    path.startsWith('/vista-previa') ||
    path.startsWith('/clientes') ||
    path.startsWith('/intensivo')

  // /acceso es la entrada de «Acceso exclusivo para salvajes»: se ve sin
  // sesión, pero con sesión también pasa por el cierre de acceso.
  const esAcceso = path === '/acceso' || path.startsWith('/acceso/')
  /**
   * LAS PÁGINAS DE CAPTACIÓN VIVEN EN LA RAÍZ.
   *
   * Estaban en `/e/<nombre>` y desde el 7 sep 2026 están en
   * `/<nombre>`, que es lo que un cliente reparte sin tener que
   * explicar qué es esa `e`.
   *
   * Como ocupan la raíz, aquí se decide al revés: es una página de
   * captación todo lo que NO es una pantalla nuestra. El propio Next
   * ya da prioridad a las rutas con nombre fijo, así que `/camino`
   * nunca se confunde con la página de nadie.
   */
  const esPaginaDeCaptacion =
    !isProtectedRoute &&
    !esAcceso &&
    path !== '/' &&
    !path.startsWith('/login') &&
    !path.startsWith('/signup') &&
    !path.startsWith('/callback') &&
    !path.startsWith('/forgot-password') &&
    !path.startsWith('/update-password') &&
    !path.startsWith('/check-email') &&
    !path.startsWith('/p/') &&
    !path.startsWith('/api/') &&
    !path.startsWith('/_next')

  const isAuthRoute =
    path.startsWith('/login') ||
    path.startsWith('/signup') ||
    path.startsWith('/callback')

  if (esPaginaDeCaptacion) return NextResponse.next({ request })

  // ---- Camino rapido: la cookie basta para decidir el redirect ----
  if (path !== '/callback') {
    const { sesion, uid } = leerSesionDeLaCookie(request)

    if (sesion === true) {
      if (isAuthRoute) {
        return NextResponse.redirect(new URL(TRAS_ENTRAR, request.url))
      }
      return (await puerta(request, uid, path)) ?? NextResponse.next({ request })
    }

    if (sesion === false) {
      if (isProtectedRoute) {
        // la academia del Intensivo se entra por su propia puerta
        const a = path.startsWith('/intensivo') ? '/acceso' : '/login'
        return NextResponse.redirect(new URL(a, request.url))
      }
      return NextResponse.next({ request })
    }
    // sesion === null → token dudoso o caducado, se sigue al camino lento
  }

  // ---- Camino lento: valida contra Supabase y refresca el token ----
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(getSupabaseUrl(), getSupabaseAnonKey(), {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet: CookieToSet[]) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        )
        supabaseResponse = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        )
      },
    },
  })

  const { data: { user } } = await supabase.auth.getUser()

  if (isProtectedRoute && !user) {
    const a = path.startsWith('/intensivo') ? '/acceso' : '/login'
    return NextResponse.redirect(new URL(a, request.url))
  }

  if (isAuthRoute && user && !path.startsWith('/callback')) {
    return NextResponse.redirect(new URL(TRAS_ENTRAR, request.url))
  }

  if (user && path !== '/callback') {
    const fuera = await puerta(request, user.id, path)
    if (fuera) {
      // conserva el token recién refrescado
      supabaseResponse.cookies.getAll().forEach((c) => fuera.cookies.set(c))
      return fuera
    }
  }

  return supabaseResponse
}
