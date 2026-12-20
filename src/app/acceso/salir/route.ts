import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { COOKIE_SELLO } from '@/features/acceso/sello'

export const dynamic = 'force-dynamic'

/**
 * CERRAR SESIÓN DESDE LA ACADEMIA DEL INTENSIVO.
 *
 * La academia es una página HTML sin React, así que no puede llamar a la
 * acción `signout` de 11.10K. Hace lo mismo: cierra la sesión, quita el
 * sello y vuelve a «Acceso exclusivo para salvajes», que es su portada.
 *
 * Lo que aún no hubiera llegado al servidor sigue en su navegador, en su
 * cola (wm-pend-<cuenta>), y sale la próxima vez que entre.
 */
export async function POST(request: NextRequest) {
  const supabase = await createClient()
  try {
    await supabase.auth.signOut({ scope: 'local' })
  } catch {}
  const res = NextResponse.redirect(new URL('/acceso', request.url), 303)
  res.cookies.delete(COOKIE_SELLO)
  return res
}
