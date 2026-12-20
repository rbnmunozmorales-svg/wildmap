import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { getSupabaseUrl, getSupabaseAnonKey } from '@/lib/supabase/env'
import { puerta } from '@/features/acceso/puerta'

/**
 * EL GUARDIÁN DE LA SESIÓN.
 *
 * ⛔ SIN ESTO, WILDMAP ECHA A LA GENTE SOLA. Y lo hacía.
 *
 * La sesión de Supabase son dos piezas: un pase que caduca a la hora,
 * y un vale para pedir uno nuevo. Cuando el pase caduca, hay que
 * canjear el vale y GUARDAR el pase nuevo en una cookie.
 *
 * El problema es que una pantalla de servidor de Next.js puede LEER
 * cookies pero no puede ESCRIBIRLAS. Así que pasaba esto: la pantalla
 * canjeaba el vale, recibía el pase nuevo, intentaba guardarlo, no
 * podía, y se lo tragaba en silencio. El vale viejo quedaba gastado y
 * el nuevo, tirado. A la hora siguiente, sesión muerta.
 *
 * De ahí las dos quejas: "entré y veía mi ficha, y ya no entro", y
 * "solo entro desde el historial". No era culpa de ellas ni de su
 * navegador.
 *
 * Esto corre ANTES que cualquier pantalla, en el único sitio donde sí
 * se pueden escribir cookies. Mira quién eres, renueva el pase si hace
 * falta y lo guarda. La sesión deja de morirse sola.
 *
 * Es el portero del edificio: te mira el pase al entrar y, si está a
 * punto de caducar, te lo cambia por uno nuevo ahí mismo. Antes nadie
 * lo hacía y la gente se quedaba fuera sin saber por qué.
 */
export async function middleware(request: NextRequest) {
  let respuesta = NextResponse.next({ request })

  const supabase = createServerClient(getSupabaseUrl(), getSupabaseAnonKey(), {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet: { name: string; value: string; options?: CookieOptions }[]) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value)
        }
        respuesta = NextResponse.next({ request })
        for (const { name, value, options } of cookiesToSet) {
          respuesta.cookies.set(name, value, options)
        }
      },
    },
  })

  // Esta llamada es la que renueva. No se puede quitar ni mover.
  const { data } = await supabase.auth.getUser()

  // Huella para poder comprobar DESDE FUERA que el portero existe en
  // producción. Sin esto, la única forma de saber si el middleware se
  // había desplegado era esperar a que alguien se quedara fuera.
  // No cambia nada de lo que ve el cliente.
  respuesta.headers.set('x-wildmap-guardian', data.user ? 'sesion' : 'anonimo')

  // EL CIERRE DE ACCESO (19 dic 2026). Va DESPUÉS de renovar, y si hay
  // que mandar a alguien a otra pantalla, el pase recién renovado viaja
  // con él: nadie pierde la sesión por pasar por aquí. Sin red: solo
  // verifica la firma del sello (ver features/acceso/puerta).
  if (data.user && request.nextUrl.pathname !== '/callback') {
    const fuera = await puerta(request, data.user.id, request.nextUrl.pathname)
    if (fuera) {
      respuesta.cookies.getAll().forEach((c) => fuera.cookies.set(c))
      fuera.headers.set('x-wildmap-guardian', 'sesion')
      return fuera
    }
  }

  return respuesta
}

export const config = {
  matcher: [
    /*
     * Todo menos lo que no lleva sesión: los ficheros estáticos, las
     * imágenes y los iconos. Pasar por aquí un PNG es gastar un viaje
     * a Supabase para nada. Los ficheros de la academia del Intensivo
     * (intensivo-app/: js, css, mp3) tampoco.
     */
    '/((?!_next/static|_next/image|favicon.ico|marca/|intensivo-app/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?)$).*)',
  ],
}
