import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { comprobarAcceso, destinoSeguro, INTENTOS_COMPRA } from '@/features/acceso/comprobar'

export const dynamic = 'force-dynamic'

/**
 * «ESTAMOS PREPARANDO TU ACCESO…»
 *
 * Para quien entra justo después de pagar, antes de que Whop nos avise.
 * Conserva su sesión y pregunta en segundo plano cada 2,5 s si ya tiene
 * acceso (`?mirar=1`, sin recargar la página: nada parpadea). En cuanto
 * lo tiene, pasa por el portero, que le sella y le deja dentro. A los
 * 30 s, el portero decide (y le enseña el aviso con WhatsApp).
 * Sin JavaScript, la página se recarga sola cada 3 s y vale igual.
 */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams
  if (q.get('mirar') === '1') {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    const listo = user ? (await comprobarAcceso(supabase, user)).ok : false
    return NextResponse.json({ listo, sesion: !!user }, { headers: { 'cache-control': 'no-store' } })
  }

  const next = destinoSeguro(q.get('next'), '/intensivo')
  const n = Math.max(0, Math.min(Math.floor(Number(q.get('n')) || 0), INTENTOS_COMPRA))
  const dest = encodeURIComponent(next)
  const otra = `/acceso/comprobar?next=${dest}&n=${n + 1}`
  const entrar = `/acceso/comprobar?next=${dest}`
  const rendirse = `/acceso/comprobar?next=${dest}&n=${INTENTOS_COMPRA}`
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<noscript><meta http-equiv="refresh" content="3;url=${otra}"></noscript>
<title>Preparando tu acceso</title>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;600&display=swap">
<style>
*{box-sizing:border-box}
body{margin:0;min-height:100vh;min-height:100dvh;display:grid;place-items:center;padding:32px 24px;font-family:Poppins,system-ui,sans-serif;color:#141414;text-align:center;
  background:radial-gradient(1100px 520px at 50% -8%,#fbf1d9 0%,rgba(251,241,217,0) 62%),#fff}
main{max-width:420px;animation:entra .9s cubic-bezier(.2,.7,.2,1) both}
.anillo{position:relative;width:132px;height:132px;margin:0 auto 34px;display:grid;place-items:center}
.anillo::before{content:"";position:absolute;inset:0;border-radius:50%;padding:1.5px;
  background:conic-gradient(from 0deg,#7d5a0e,#e6ca60,#f5e090,#b8912a,#7d5a0e 70%,rgba(125,90,14,0) 72%,rgba(125,90,14,0));
  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;
  animation:gira 2.6s linear infinite}
.anillo img{width:96px;height:96px;filter:drop-shadow(0 14px 22px rgba(120,85,20,.28))}
.eti{margin:0 0 14px;font-size:10.5px;font-weight:600;letter-spacing:3.2px;text-transform:uppercase;color:#a07a24}
h1{margin:0 0 14px;font-size:clamp(24px,6vw,30px);font-weight:600;line-height:1.2;letter-spacing:-.3px;
  background:linear-gradient(100deg,#8a6420,#e9c77a 30%,#b8862f 52%,#f3dda0 68%,#a87a2a 88%);-webkit-background-clip:text;background-clip:text;color:transparent}
p.txt{margin:0;font-size:15px;font-weight:300;line-height:1.7;color:#5c5c5c}
.linea{width:120px;height:2px;margin:30px auto 0;border-radius:2px;background:#f1e6cc;overflow:hidden}
.linea i{display:block;height:100%;width:40%;border-radius:2px;background:linear-gradient(90deg,#b8912a,#f5e090,#b8912a);animation:barre 1.6s ease-in-out infinite}
@keyframes gira{to{transform:rotate(360deg)}}
@keyframes barre{0%{transform:translateX(-110%)}100%{transform:translateX(280%)}}
@keyframes entra{from{opacity:0;transform:translateY(10px)}}
@media (prefers-reduced-motion:reduce){.anillo::before,.linea i,main{animation:none}}
</style></head><body><main role="status" aria-live="polite">
<div class="anillo"><img src="/intensivo-app/assets/sello-is.webp" alt=""></div>
<p class="eti">Intensivo Salvaje</p>
<h1>Estamos preparando tu acceso…</h1>
<p class="txt">Tu compra acaba de llegar. En unos segundos entras, no cierres esta página.</p>
<div class="linea"><i></i></div>
</main>
<script>
(function(){
  var veces = 0, max = ${Math.round((INTENTOS_COMPRA - n) * 1.2)};
  function mirar(){
    fetch('/acceso/preparando?mirar=1', {cache:'no-store', credentials:'same-origin'})
      .then(function(r){ return r.json() })
      .then(function(d){
        if (d.listo || !d.sesion) return location.replace(d.sesion ? ${JSON.stringify(entrar)} : '/acceso');
        if (++veces >= max) return location.replace(${JSON.stringify(rendirse)});
        setTimeout(mirar, 2500);
      })
      .catch(function(){ if (++veces >= max) location.replace(${JSON.stringify(rendirse)}); else setTimeout(mirar, 2500) });
  }
  setTimeout(mirar, 1500);
})();
</script>
</body></html>`
  return new Response(html, {
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
  })
}
