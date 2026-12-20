/**
 * LA PUERTA DEL CORREO DE BIENVENIDA DEL INTENSIVO, SIN PASO DE MÁS.
 *
 * Rubén (20 dic 2026): «Ya casi estás · Entrar en WildMap» confundía a quien
 * acababa de comprar el Intensivo. Aquí la página se envía sola: una persona
 * con su navegador entra directa, sin pulsar nada.
 *
 * Sigue sin gastar el vale con un GET (ver /entrar). El envío lo hace el
 * JavaScript del navegador, y solo si:
 *   · la pestaña está a la vista (un antivirus que la abre en segundo plano
 *     no la ve «visible»; si la persona la abre en otra pestaña, entra al mirarla),
 *   · y no es un navegador manejado por un robot (navigator.webdriver).
 * Si no se cumple o algo falla, a los pocos segundos aparece el botón.
 * Sin JavaScript, el botón está desde el principio.
 */
const esc = (t: string) => t.replace(/[<>"&']/g, '')

export function paginaEntrarIntensivo(vale: { token_hash: string; tipo: string; next: string }) {
  return `<!doctype html>
<html lang="es"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Entrando en el Intensivo Salvaje</title>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;600&display=swap">
<style>
*{box-sizing:border-box}
body{margin:0;min-height:100vh;min-height:100dvh;display:grid;place-items:center;padding:32px 24px;font-family:Poppins,system-ui,sans-serif;color:#141414;text-align:center;
  background:radial-gradient(1100px 520px at 50% -8%,#fbf1d9 0%,rgba(251,241,217,0) 62%),#fff}
main{max-width:420px;width:100%;animation:entra .9s cubic-bezier(.2,.7,.2,1) both}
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
form{margin:30px 0 0}
button{width:100%;max-width:320px;border:0;border-radius:999px;padding:16px 24px;cursor:pointer;font:600 14px/1 Poppins,system-ui,sans-serif;letter-spacing:.06em;color:#1a1200;
  background:linear-gradient(100deg,#9a7020,#e9c77a 35%,#c99a3a 55%,#f3dda0 75%,#b0842c);box-shadow:0 14px 30px -14px rgba(150,110,30,.7)}
.js button{visibility:hidden}
.js.tarde button{visibility:visible}
@keyframes gira{to{transform:rotate(360deg)}}
@keyframes entra{from{opacity:0;transform:translateY(10px)}}
@media (prefers-reduced-motion:reduce){.anillo::before,main{animation:none}}
</style>
<script>document.documentElement.className='js'</script>
</head><body><main role="status" aria-live="polite">
<div class="anillo"><img src="/intensivo-app/assets/sello-is.webp" alt=""></div>
<p class="eti">Intensivo Salvaje</p>
<h1>Entrando en el Intensivo…</h1>
<p class="txt">Un segundo y estás dentro.</p>
<form method="POST" id="f">
  <input type="hidden" name="token_hash" value="${esc(vale.token_hash)}">
  <input type="hidden" name="type" value="${esc(vale.tipo)}">
  <input type="hidden" name="next" value="${esc(vale.next)}">
  <button type="submit">Entrar en el Intensivo</button>
</form>
</main>
<script>
(function(){
  var f = document.getElementById('f'), ido = false
  function ir(){
    if (ido || document.visibilityState !== 'visible' || navigator.webdriver) return
    ido = true
    f.submit()
  }
  f.addEventListener('submit', function(){ ido = true })
  setTimeout(ir, 350)
  document.addEventListener('visibilitychange', function(){ setTimeout(ir, 350) })
  setTimeout(function(){ document.documentElement.className += ' tarde' }, 4000)
})()
</script>
</body></html>`
}
