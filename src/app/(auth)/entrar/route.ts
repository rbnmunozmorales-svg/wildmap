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
import { paginaEntrarIntensivo } from '@/features/acceso/entrar-intensivo'

/**
 * LA PUERTA DE LA LLAVE.
 *
 * Aquí aterriza el enlace del correo de admisión y el de recuperar la
 * contraseña. Canjea el vale por una sesión de verdad, escribe su
 * cookie y deja a la persona dentro.
 *
 * ⛔ EL VALE SOLO SE GASTA CON UN POST. NUNCA CON UN GET.
 *
 * Hotmail, Outlook y el correo de cualquier universidad o empresa
 * pasan los mensajes por un antivirus que ABRE todos los enlaces antes
 * de entregarlos, para comprobar a dónde llevan. Como el vale es de un
 * solo uso, lo gastaba el antivirus: cuando la clienta pulsaba, su
 * enlace ya estaba usado. Pedía otro, y otra vez igual. Dos clientas
 * se quedaron fuera así, una con correo de la Universidad de Oviedo y
 * otra con Hotmail.
 *
 * Un antivirus abre páginas. No rellena formularios ni pulsa botones.
 * Por eso el GET ya no canjea nada: solo enseña una pantalla con un
 * botón, y el vale se gasta cuando esa persona lo pulsa.
 *
 * Y el vale viaja como `token_hash`, nunca detrás de una almohadilla:
 * lo de detrás de la almohadilla no llega al servidor y los
 * navegadores de dentro de WhatsApp lo tiran al abrir la página.
 */
const TIPOS = ['invite', 'recovery', 'magiclink', 'signup', 'email'] as const
type Tipo = (typeof TIPOS)[number]

const esIntensivo = (ruta: string) => ruta === '/intensivo' || ruta.startsWith('/intensivo?') || ruta.startsWith('/intensivo/')

function aDonde(request: NextRequest, ruta: string) {
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host')
  const protocolo = request.headers.get('x-forwarded-proto') ?? 'https'
  const base = host
    ? `${protocolo}://${host}`
    : (process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'https://wildmap.es')
  return new URL(ruta, base)
}

/**
 * Lo que ve el antivirus: una página normal, sin nada que gastar.
 *
 * Va sin JavaScript a propósito. Un formulario de toda la vida entra
 * en cualquier navegador, incluido el de dentro de WhatsApp, y no
 * depende de que cargue nada más.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const token_hash = searchParams.get('token_hash') ?? ''
  const tipo = searchParams.get('type') ?? ''
  const next = destinoSeguro(searchParams.get('next'), '')

  if (!token_hash || !TIPOS.includes(tipo as Tipo)) {
    return NextResponse.redirect(aDonde(request, '/update-password?llave=rota'))
  }

  // Correo de bienvenida del Intensivo: entra solo, con su piel (11.10K, igual que siempre).
  if (tipo === 'magiclink' && esIntensivo(next)) {
    return new NextResponse(paginaEntrarIntensivo({ token_hash, tipo, next }), {
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
    })
  }

  const esc = (t: string) => t.replace(/[<>"&]/g, '')

  return new NextResponse(
    `<!doctype html>
<html lang="es"><head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex,nofollow" />
<title>Entrar en WildMap</title>
<style>
  body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;
       background:#fdfbf5;color:#111;font:16px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;padding:24px}
  .caja{max-width:420px;text-align:center}
  h1{font-size:26px;font-weight:700;letter-spacing:-.02em;margin:0 0 10px}
  p{color:#6b6b6b;font-size:15px;margin:0 0 26px}
  button{width:100%;border:0;border-radius:999px;background:#14433b;color:#fff;
         font-size:14px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;
         padding:16px 24px;cursor:pointer}
</style>
</head><body>
<div class="caja">
  <h1>Ya casi estás</h1>
  <p>${tipo === 'magiclink' ? 'Pulsa el botón y entras.' : 'Pulsa el botón y eliges tu contraseña. Es el último paso.'}</p>
  <form method="POST">
    <input type="hidden" name="token_hash" value="${esc(token_hash)}" />
    <input type="hidden" name="type" value="${esc(tipo)}" />
    <input type="hidden" name="next" value="${esc(next)}" />
    <button type="submit">Entrar en WildMap</button>
  </form>
</div>
</body></html>`,
    { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } },
  )
}

/** Aquí sí. Esto solo pasa cuando una persona pulsa el botón. */
export async function POST(request: NextRequest) {
  const formulario = await request.formData()
  const token_hash = String(formulario.get('token_hash') ?? '')
  const tipo = String(formulario.get('type') ?? '') as Tipo
  const next = destinoSeguro(String(formulario.get('next') ?? ''), '/camino')

  if (!token_hash || !TIPOS.includes(tipo)) {
    return NextResponse.redirect(aDonde(request, '/update-password?llave=rota'), 303)
  }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.verifyOtp({ token_hash, type: tipo })

  if (error) {
    console.error(`[entrar] la llave no se pudo canjear: ${error.message}`)
    const vuelta = tipo === 'magiclink' && esIntensivo(next) ? '/acceso?llave=usada' : '/update-password?llave=caducada'
    return NextResponse.redirect(aDonde(request, vuelta), 303)
  }

  // CIERRE DE ACCESO: la llave solo abre a quien es cliente, admin o
  // excepción. A quien no, se le cierra la sesión que acaba de abrir.
  if (data.user) {
    const v = await comprobarAcceso(supabase, data.user)
    if (!v.ok && tipo === 'magiclink' && esperandoCompra(request.cookies, 0)) {
      return NextResponse.redirect(aDonde(request, rutaEspera(next, 0)), 303)
    }
    if (!v.ok) {
      console.warn(`[acceso] llave sin acceso: ${data.user.email}`)
      return echar(supabase, NextResponse.redirect(aDonde(request, '/login?error=sin_acceso'), 303))
    }
    // 303 y no 307: después de un envío, el navegador tiene que ir a la
    // siguiente página con un GET. Con 307 repetiría el POST.
    // El enlace directo de «Acceso exclusivo para salvajes» entra sin
    // contraseña, a donde eligió. El resto, a elegir su contraseña.
    const destino = tipo === 'magiclink' ? next : '/update-password'
    return sellar(NextResponse.redirect(aDonde(request, destino), 303), data.user.id, v)
  }

  return NextResponse.redirect(aDonde(request, '/update-password'), 303)
}
