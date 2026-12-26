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

/**
 * Callback de OAuth (Google).
 *
 * IMPORTANTE: detrás del proxy de DigitalOcean App Platform, Next escucha
 * en `0.0.0.0:8080` y `request.url` resuelve a `http://localhost:8080/...`
 * — usar `new URL(request.url).origin` para construir el redirect manda al
 * usuario a `https://localhost:8080/dashboard` (que NO existe en su navegador).
 *
 * La URL pública correcta llega en los headers `x-forwarded-host` +
 * `x-forwarded-proto` que pone el proxy. Con eso reconstruimos el origin
 * real. Como último fallback usamos `NEXT_PUBLIC_SITE_URL` o el origin
 * raw del request (correcto en local dev).
 */
function resolvePublicOrigin(request: NextRequest): string {
  const fwdHost = request.headers.get('x-forwarded-host')
  const fwdProto = request.headers.get('x-forwarded-proto') ?? 'https'
  if (fwdHost) return `${fwdProto}://${fwdHost}`

  // Fallback a env si está configurada
  const envSite = process.env.NEXT_PUBLIC_SITE_URL?.trim()
  if (envSite) return envSite.replace(/\/$/, '')

  // Último fallback (correcto solo en localhost dev)
  return new URL(request.url).origin
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')
  const next = destinoSeguro(searchParams.get('next'))

  const origin = resolvePublicOrigin(request)
  // Viene de «Acceso exclusivo para salvajes»: quien no es cliente vuelve
  // allí, a la lista de espera. Desde /login (11.10K) todo sigue igual.
  const sinAcceso = searchParams.get('desde') === 'acceso' ? '/acceso?sin=1' : '/login?error=sin_acceso'

  // ALTAS CERRADAS EN SUPABASE: un Google que no tiene cuenta vuelve aquí
  // con error_code=signup_disabled. Si acaba de comprar, su cuenta está
  // a punto de crearse (aviso de Whop): que vuelva a pulsar en unos segundos.
  if (searchParams.get('error_code') === 'signup_disabled') {
    return NextResponse.redirect(
      esperandoCompra(request.cookies, 0)
        ? `${origin}/acceso?desde=compra&pronto=1`
        : `${origin}${sinAcceso}`,
    )
  }

  if (code) {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error && data.user) {
      // CIERRE DE ACCESO: entrar con Google ya no basta, hay que ser
      // cliente (ficha en «Tus clientes»), admin o excepción.
      const v = await comprobarAcceso(supabase, data.user)
      if (!v.ok && esperandoCompra(request.cookies, 0)) {
        return NextResponse.redirect(`${origin}${rutaEspera(next, 0)}`)
      }
      if (!v.ok) {
        console.warn(`[acceso] Google sin acceso: ${data.user.email}`)
        return echar(supabase, NextResponse.redirect(`${origin}${sinAcceso}`))
      }
      return sellar(NextResponse.redirect(`${origin}${next}`), data.user.id, v)
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`)
}
