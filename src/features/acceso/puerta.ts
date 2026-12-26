import { NextResponse, type NextRequest } from 'next/server'
import { COOKIE_SELLO, leerSello, selloPosible } from './sello'

/** Las pantallas que exigen sello de acceso: todo lo de dentro de WildMap. */
export function necesitaSello(path: string) {
  if (path === '/acceso/comprobar') return false
  return (
    path === '/' ||
    path === '/acceso' ||
    path === '/intensivo' ||
    path.startsWith('/intensivo/') ||
    esDeOnceDiezK(path) ||
    path.startsWith('/admision') ||
    path.startsWith('/crm') ||
    path.startsWith('/clientes') ||
    path.startsWith('/vista-previa')
  )
}

/** Las pantallas del programa 11.10K: el Intensivo no las ve. */
export function esDeOnceDiezK(path: string) {
  return [
    '/camino', '/formacion', '/presentacion', '/post-lanzamiento', '/resultados',
    '/dashboard', '/onboarding', '/mi-lanzamiento', '/landing', '/email', '/whatsapp',
    '/ventas', '/calendario', '/cuenta', '/marca', '/familia', '/directos',
    '/bienvenida', '/mision', '/testimonio',
    // herramientas de 11.10K y de Rubén que faltaban (22 dic 2026)
    '/crm', '/clientes', '/admision',
  ].some((r) => path === r || path.startsWith(r + '/'))
}

/**
 * EL CIERRE DE ACCESO (19 dic 2026), SIN FRENAR EL CAMINO RÁPIDO.
 *
 * Tener sesión ya no basta: hay que ser admin, cliente con ficha o
 * excepción. Eso lo decide `/acceso/comprobar` UNA vez y deja un sello
 * firmado en una cookie (features/acceso/sello). Aquí solo se verifica
 * la firma, sin red.
 *
 *   · Sin sello válido → al portero, que vuelve a dejarle donde iba.
 *   · Con sello de programa Intensivo → su casa es /intensivo: las
 *     pantallas de 11.10K le llevan allí. A 11.10K no le cambia nada.
 *
 * Solo para navegaciones (GET). Un envío de formulario a medias no se
 * redirige nunca: lo protegen igual las políticas de la base de datos.
 */
export async function puerta(request: NextRequest, uid: string | null, path: string): Promise<NextResponse | null> {
  if (request.method !== 'GET' && request.method !== 'HEAD') return null
  if (!necesitaSello(path)) return null
  const sello = await leerSello(request.cookies.get(COOKIE_SELLO)?.value, uid)
  if (!sello) {
    // Sin clave para firmar no habrá sello nunca: mejor dejar pasar que
    // mandarle a dar vueltas. (Los datos siguen protegidos por RLS.)
    if (!(await selloPosible())) return null
    const destino = new URL('/acceso/comprobar', request.url)
    destino.searchParams.set('next', path + request.nextUrl.search)
    return NextResponse.redirect(destino)
  }
  if (sello.p === 'intensivo' && !sello.a && esDeOnceDiezK(path)) {
    // Pulsó 11.10K en «Acceso exclusivo para salvajes»: allí se le explica
    // cómo se entra. Cualquier otro camino a 11.10K, a su academia.
    const deAcceso = request.nextUrl.searchParams.get('entrada') === 'acceso'
    return NextResponse.redirect(new URL(deAcceso ? '/acceso?b11=1' : '/intensivo', request.url))
  }
  return null
}
