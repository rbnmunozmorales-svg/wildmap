import { type NextRequest } from 'next/server'
import { destinoSeguro, INTENTOS_COMPRA } from '@/features/acceso/comprobar'

export const dynamic = 'force-dynamic'

/**
 * «ESTAMOS PREPARANDO TU ACCESO…»
 *
 * Para quien entra justo después de pagar, antes de que Whop nos avise.
 * Conserva su sesión y vuelve al portero cada 3 s (ver `esperandoCompra`).
 */
export function GET(request: NextRequest) {
  const next = destinoSeguro(request.nextUrl.searchParams.get('next'), '/intensivo')
  const n = Math.min(Number(request.nextUrl.searchParams.get('n')) || 0, INTENTOS_COMPRA)
  const otra = `/acceso/comprobar?next=${encodeURIComponent(next)}&n=${n + 1}`
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<meta http-equiv="refresh" content="3;url=${otra}">
<title>Preparando tu acceso</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;600&display=swap">
<style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#fbf8f1;font-family:Poppins,system-ui,sans-serif;color:#1f1a10;text-align:center;padding:24px;box-sizing:border-box}
img{width:92px;height:92px;animation:l 2.4s ease-in-out infinite}
h1{font-weight:600;font-size:22px;margin:22px 0 8px}
p{font-weight:300;font-size:15px;color:#6b6250;margin:0;max-width:340px;line-height:1.6}
@keyframes l{50%{transform:scale(1.06);opacity:.8}}
@media (prefers-reduced-motion:reduce){img{animation:none}}
</style></head><body><main>
<img src="/intensivo-app/assets/sello-is.webp" alt="">
<h1>Estamos preparando tu acceso…</h1>
<p>Tu compra acaba de llegar. En unos segundos entras, no cierres esta página.</p>
</main></body></html>`
  return new Response(html, {
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
  })
}
