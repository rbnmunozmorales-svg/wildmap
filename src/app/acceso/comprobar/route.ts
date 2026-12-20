import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import {
  comprobarAcceso,
  destinoSeguro,
  echar,
  esperandoCompra,
  rutaEspera,
  sellar,
} from '@/features/acceso/comprobar'

export const dynamic = 'force-dynamic'

/**
 * EL PORTERO.
 *
 * El proxy manda aquí a quien tiene sesión pero aún no tiene sello de
 * acceso (la primera vez, o cuando le caducó). Se comprueba una vez:
 *   · Puede entrar → se le sella y vuelve a donde iba.
 *   · No puede     → se cierra su sesión y va al login con el aviso.
 */
export async function GET(request: NextRequest) {
  const next = destinoSeguro(request.nextUrl.searchParams.get('next'))
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.redirect(new URL('/login', request.url))

  const v = await comprobarAcceso(supabase, user)
  const intento = Math.max(0, Math.floor(Number(request.nextUrl.searchParams.get('n')) || 0))
  if (!v.ok && esperandoCompra(request.cookies, intento)) {
    return NextResponse.redirect(new URL(rutaEspera(next, intento), request.url))
  }
  if (!v.ok) {
    console.warn(`[acceso] fuera: ${user.email} (${user.id})`)
    return echar(supabase, NextResponse.redirect(new URL('/login?error=sin_acceso', request.url)))
  }
  return sellar(NextResponse.redirect(new URL(next, request.url)), user.id, v)
}
