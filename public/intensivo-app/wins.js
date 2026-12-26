/* =========================================================
   COMPARTE TUS LOGROS
   Escribe una victoria y se publica en el muro: cuadrados flotantes en
   3 columnas, con su nombre y su texto. Al pulsar uno se abre entero.
   Al compartirla salta la notificación que verán sus compañeros.
   En el simulador todo vive en este navegador (is-wins-v1).
   ========================================================= */
const winsE = s => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
function winsLeer(){ try { const v = JSON.parse(localStorage.getItem('is-wins-v1') || '{}'); return v && typeof v === 'object' ? v : {}; } catch(e){ return {}; } }
let W = winsLeer(); W.lista = W.lista || []; W.borrador = W.borrador || '';
const winsG = () => { try { localStorage.setItem('is-wins-v1', JSON.stringify(W)); } catch(e){} };
const winsNombre = () => (document.querySelector('.cab-cursos .nombre')?.textContent || '').trim() || 'Alguien';
const winsFecha = t => new Date(t).toLocaleDateString('es-ES', {day:'numeric', month:'long'});

function winsCuenta(){ const n = document.getElementById('n-wins'); if (n) n.textContent = W.lista.length || ''; }

function pintarWins(){
  const el = document.getElementById('vista-wins'); if (!el) return;
  el.innerHTML = `
    <div class="wn-cab">
      <img class="wn-trofeo" src="assets/trofeo.webp" alt="" aria-hidden="true">
      <span class="eti">Comparte tus logros</span>
      <h1>Cada victoria cuenta</h1>
      <p>Romper una creencia, tomar una decisión, cerrar una venta, ganar seguidores. Todo es un logro. Escríbelo para ver cuánto avanzas y para inspirar a quien viene detrás.</p>
    </div>
    <div class="wn-caja">
      <textarea id="wn-txt" rows="3" maxlength="400" placeholder="Hoy he conseguido…">${winsE(W.borrador)}</textarea>
      <div class="wn-pie"><span>${W.lista.length ? `Llevas ${W.lista.length} ${W.lista.length === 1 ? 'logro' : 'logros'}` : 'Tu primer logro te espera'}</span>
        <button class="btn btn-gold" data-wn="compartir">Compartir mi logro</button></div>
    </div>
    <div class="wn-muro">${W.lista.map((w, i) => `<button class="wn-cuadro" data-wn="abre" data-i="${i}" style="--n:${i};--f:${(i % 5) * -1.3}s">
        <span class="wn-cara">
          <img src="assets/trofeo.webp" alt="" aria-hidden="true">
          <p>${winsE(w.texto)}</p>
          <b>${winsE(w.nombre || winsNombre())}</b><small>${winsFecha(w.fecha)}</small>
        </span>
      </button>`).join('')}</div>`;
  winsCuenta();
}

// la notificación: la que les llega a los demás cuando alguien comparte un win
function winsAviso(w){
  document.querySelector('.wn-aviso')?.remove();
  const a = document.createElement('div'); a.className = 'wn-aviso'; a.setAttribute('role', 'status');
  a.innerHTML = `<img src="assets/trofeo.webp" alt=""><div><b>${winsE(winsNombre())} ha compartido un logro</b><span>${winsE(w.texto.length > 70 ? w.texto.slice(0, 68) + '…' : w.texto)}</span></div>`;
  document.body.appendChild(a);
  requestAnimationFrame(() => requestAnimationFrame(() => a.classList.add('ve')));
  setTimeout(() => { a.classList.remove('ve'); setTimeout(() => a.remove(), 700); }, 4800);
}

function winsCompartir(){
  const ta = document.getElementById('wn-txt'), texto = (ta.value || '').trim();
  if (!texto){ ta.focus(); ta.classList.add('falta'); setTimeout(() => ta.classList.remove('falta'), 900); return; }
  const w = {texto, nombre: winsNombre(), fecha: Date.now()};
  W.lista.unshift(w); W.borrador = ''; winsG();
  pintarWins();
  document.querySelector('.wn-cuadro')?.classList.add('nuevo');
  winsAviso(w);
}

// el pop-up: el win entero, con su nombre y su fecha
function winsAbrir(i){
  const w = W.lista[i]; if (!w) return;
  const ov = document.createElement('div'); ov.className = 'wn-pop';
  ov.innerHTML = `<div class="wn-carta" role="dialog" aria-modal="true">
      <button class="wn-x" aria-label="Cerrar"><svg width="14" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
      <img class="wn-carta-trofeo" src="assets/trofeo.webp" alt="" aria-hidden="true">
      <span class="wn-carta-eti">Logro</span>
      <p class="wn-carta-txt">${winsE(w.texto)}</p>
      <span class="wn-carta-linea" aria-hidden="true"></span>
      <b class="wn-carta-nom">${winsE(w.nombre || winsNombre())}</b>
      <small>${winsFecha(w.fecha)}</small>
    </div>`;
  document.body.appendChild(ov);
  const cerrar = () => { ov.classList.remove('ve'); setTimeout(() => ov.remove(), 500); removeEventListener('keydown', esc); };
  const esc = e => { if (e.key === 'Escape') cerrar(); };
  addEventListener('keydown', esc);
  ov.onclick = e => { if (e.target === ov || e.target.closest('.wn-x')) cerrar(); };
  requestAnimationFrame(() => requestAnimationFrame(() => ov.classList.add('ve')));
}

document.addEventListener('click', e => {
  const b = e.target.closest('#vista-wins [data-wn]'); if (!b) return;
  if (b.dataset.wn === 'compartir') winsCompartir();
  if (b.dataset.wn === 'abre') winsAbrir(+b.dataset.i);
});
// lo que escribe se guarda al momento: nunca pierde un win a medias
document.addEventListener('input', e => { if (e.target.id === 'wn-txt'){ W.borrador = e.target.value; winsG(); } });
winsCuenta();

/* ---------- la invitación: al terminar un reto o un directo ----------
   Un pop-up le pregunta por su victoria y la publica ahí mismo, sin ir a otra página.
   Lo que escribe se guarda al momento; si cierra, lo encuentra en «Comparte tus logros». */
const WINS_INVITA = {
  reto:    {eti:'Reto completado',   preg:'¿Qué has hecho esta semana que antes no te creías capaz?'},
  directo: {eti:'Directo terminado', preg:'¿Qué te llevas hoy que aplicarás mañana?'}
};
function winsInvita(tipo, nombre, despues){       // despues: lo que se abre al cerrarlo
  const T = WINS_INVITA[tipo] || WINS_INVITA.reto;
  document.querySelector('.wn-pop')?.remove();
  const ov = document.createElement('div'); ov.className = 'wn-pop wn-invita';
  ov.innerHTML = `<div class="wn-carta" role="dialog" aria-modal="true">
      <button class="wn-x" aria-label="Cerrar"><svg width="14" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
      <img class="wn-carta-trofeo" src="assets/trofeo.webp" alt="" aria-hidden="true">
      <span class="wn-carta-eti">${T.eti}${nombre ? ' · ' + winsE(nombre) : ''}</span>
      <h3 class="wn-inv-preg">${T.preg}</h3>
      <p class="wn-inv-sub">Escríbelo. Mañana alguien lo leerá y dará su primer paso.</p>
      <textarea id="wn-inv-txt" rows="3" maxlength="400" placeholder="Hoy he conseguido…">${winsE(W.borrador)}</textarea>
      <button class="btn btn-gold wn-inv-ok">Compartir mi logro</button>
      <button class="wn-inv-no">Ahora no</button>
    </div>`;
  document.body.appendChild(ov);
  const ta = ov.querySelector('textarea');
  const cerrar = () => { ov.classList.remove('ve'); setTimeout(() => ov.remove(), 500); removeEventListener('keydown', esc); if (despues) setTimeout(despues, 650); };
  const esc = e => { if (e.key === 'Escape') cerrar(); };
  addEventListener('keydown', esc);
  ta.addEventListener('input', () => { W.borrador = ta.value; winsG(); });
  ov.onclick = e => {
    if (e.target === ov || e.target.closest('.wn-x') || e.target.closest('.wn-inv-no')) return cerrar();
    if (e.target.closest('.wn-inv-ok')){
      const texto = ta.value.trim();
      if (!texto){ ta.focus(); ta.classList.add('falta'); setTimeout(() => ta.classList.remove('falta'), 900); return; }
      const w = {texto, nombre: winsNombre(), fecha: Date.now(), de: tipo};
      W.lista.unshift(w); W.borrador = ''; winsG(); winsCuenta();
      // la carta se convierte en el agradecimiento y se va sola
      ov.querySelector('.wn-carta').innerHTML = `<img class="wn-carta-trofeo" src="assets/trofeo.webp" alt="" aria-hidden="true">
        <span class="wn-carta-eti">Logro publicado</span><h3 class="wn-inv-preg">Gracias por compartirlo</h3>
        <p class="wn-inv-sub">Ya está en el muro. Así se construye un camino que otros quieren seguir.</p>
        <button class="btn btn-linea wn-inv-muro" data-vista="wins">Ver el muro de logros</button>`;
      ov.querySelector('.wn-inv-muro').onclick = () => cerrar();
      winsAviso(w);
    }
  };
  requestAnimationFrame(() => requestAnimationFrame(() => { ov.classList.add('ve'); if (!matchMedia('(hover:none)').matches) ta.focus({preventScroll:true}); }));
}
