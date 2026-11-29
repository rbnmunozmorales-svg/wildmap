import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { getSupabaseUrl, getSupabaseAnonKey } from './env'
import { TRAS_ENTRAR } from '@/lib/rutas'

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
function haySesionEnLaCookie(request: NextRequest): boolean | null {
  try {
    // @supabase/ssr parte la cookie en trozos .0, .1 ... cuando es larga.
    const trozos = request.cookies
      .getAll()
      .filter((c) => c.name.startsWith('sb-') && c.name.includes('-auth-token'))
      .sort((a, b) => a.name.localeCompare(b.name))

    if (trozos.length === 0) return false

    let bruto = trozos.map((c) => c.value).join('')
    if (bruto.startsWith('base64-')) {
      bruto = Buffer.from(bruto.slice(7), 'base64').toString('utf8')
    }

    const sesion = JSON.parse(bruto)
    const token: string | undefined = sesion?.access_token
    if (!token) return null

    const carga = JSON.parse(
      Buffer.from(token.split('.')[1], 'base64').toString('utf8'),
    )
    if (typeof carga?.exp !== 'number') return null

    // Margen de 60 s: si esta a punto de caducar, que lo refresque
    // Supabase por el camino lento.
    const ahora = Math.floor(Date.now() / 1000)
    if (carga.exp - 60 <= ahora) return null

    return true
  } catch {
    return null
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
    path.startsWith('/clientes')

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
    const sesion = haySesionEnLaCookie(request)

    if (sesion === true) {
      if (isAuthRoute) {
        return NextResponse.redirect(new URL(TRAS_ENTRAR, request.url))
      }
      return NextResponse.next({ request })
    }

    if (sesion === false) {
      if (isProtectedRoute) {
        return NextResponse.redirect(new URL('/login', request.url))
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
    return NextResponse.redirect(new URL('/login', request.url))
  }

  if (isAuthRoute && user && !path.startsWith('/callback')) {
    return NextResponse.redirect(new URL(TRAS_ENTRAR, request.url))
  }

  return supabaseResponse
}
