/* =========================================================
   SALVAJES
   Dos vistas, y la que toca la decide el SERVIDOR (/api/intensivo/salvajes
   devuelve {modo, salvajes}); este archivo solo pinta lo que le llega:
   · modo 'publico' (cualquier salvaje): tarjetas con foto, nombre, frase y
     redes de cada persona del Intensivo. El servidor no manda nada más.
   · modo 'admin' (Rubén): cada persona con su correo, teléfono, redes,
     fecha de entrada, progreso, última actividad y el momento de venta.
     Las respuestas del formulario, plegadas dentro de su ficha.
   · En el simulador: vista admin con una ficha de ejemplo marcada como tal
     (este archivo es público en WildMap: nunca datos reales aquí).
   ========================================================= */
const SAL_ES_WM = !!window.__WM;
// En WildMap no lleva ejemplo: los datos solo llegan desde /api/intensivo/salvajes.
const SAL_EJEMPLO = SAL_ES_WM ? [] : [{
  nombre: 'salvaje de ejemplo', email: 'ejemplo@intensivo.test', alta: '2026-12-20T11:20:00Z', ultimaActividad: '2026-12-24T18:00:00Z',
  ficha: {telefono: '+34 600 000 000', ciudad: 'Ejemplo', instagram: 'https://instagram.com/ejemplo', youtube: '', frase: 'Frase de ejemplo', aporta: ''},
  estado: {
    'is-bienvenida': {visto: true},
    'is-estrellas': {'0': true},
    'is-compra-v1': {ig: 'ejemplo', hecho: true, resp: ['ejemplo', 'Respuesta de ejemplo']}
  }
}];
let salDatos = SAL_ES_WM ? null : SAL_EJEMPLO, salModo = SAL_ES_WM ? '' : 'admin';
let salError = '', salBusca = '', salAbierto = null;

const salE = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const salNombre = n => String(n || '').trim().toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase())
  .replace(/\s(De|Del|La|Las|Los|Y)(?=\s)/g, m => m.toLowerCase());
const salIni = n => salNombre(n).split(/\s+/).filter(w => w && !/^(de|del|la|las|los|y)$/i.test(w)).slice(0, 2).map(x => x[0]).join('') || '·';
const salFecha = t => { const d = new Date(t); return isNaN(d) ? '' : d.toLocaleDateString('es-ES', {day: 'numeric', month: 'short', year: 'numeric'}); };
const salDias = t => { const d = new Date(t); return isNaN(d) ? null : Math.floor((Date.now() - d) / 864e5); };
const salHace = t => {
  const d = new Date(t); if (isNaN(d)) return 'sin actividad';
  const m = Math.floor((Date.now() - d) / 6e4);
  if (m < 60) return 'hace un momento';
  if (m < 1440) return `hace ${Math.floor(m / 60)} h`;
  const n = Math.floor(m / 1440); return n === 1 ? 'ayer' : `hace ${n} días`;
};
const salPreg = () => (typeof AN_PREG !== 'undefined' ? AN_PREG : []);
const salCuenta = o => Object.values(o && typeof o === 'object' ? o : {}).filter(Boolean).length;
const salUrl = u => /^https:\/\/[^\s"'<>]+$/i.test(String(u || '')) ? String(u) : '';
const salFoto = (p, cls = '') => salUrl(p.foto)
  ? `<span class="sv-ini sv-foto ${cls}">${salE(salIni(p.nombre))}<img src="${salE(p.foto)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()"></span>`
  : `<span class="sv-ini ${cls}">${salE(salIni(p.nombre))}</span>`;
const SAL_IG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>';
const SAL_YT = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M21.6 7.2a2.6 2.6 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.6 2.6 0 0 0 2.4 7.2 27 27 0 0 0 2 12a27 27 0 0 0 .4 4.8 2.6 2.6 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.6 2.6 0 0 0 1.8-1.8A27 27 0 0 0 22 12a27 27 0 0 0-.4-4.8zM10 15V9l5.2 3z"/></svg>';
const salLogros = n => { n = Math.max(0, +n || 0); return `<span class="sv-logros${n ? '' : ' cero'}" title="Logros compartidos en «Comparte tus logros»"><img src="assets/trofeo.webp" alt="" aria-hidden="true"><b>${n}</b>${n === 1 ? 'logro' : 'logros'}</span>`; };
const salRedes = (ig, yt) => [
  salUrl(ig) ? `<a class="sv-red" href="${salE(ig)}" target="_blank" rel="noopener noreferrer" aria-label="Instagram">${SAL_IG}</a>` : '',
  salUrl(yt) ? `<a class="sv-red" href="${salE(yt)}" target="_blank" rel="noopener noreferrer" aria-label="YouTube">${SAL_YT}</a>` : ''
].join('');

function salResumen(p){
  const st = p.estado || {}, c = st['is-compra-v1'] || {}, f = p.ficha || {};
  const resp = Array.isArray(c.resp) ? c.resp : [];
  const sinIg = !!c.sinIg, ig = String(c.ig || '').trim().replace(/^@+/, '').replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '').replace(/\/.*$/, '');
  return {
    sinIg, ig, resp, canal: c.canal || '', tiempo: c.tiempo || '',
    bienvenida: !!(st['is-bienvenida'] || {}).visto, formulario: !!c.hecho,
    estrellas: Math.min(5, salCuenta(st['is-estrellas'])),
    retos: Math.min(4, salCuenta(st['is-retos'])),
    clases: salCuenta(st['is-vistas']),
    instagram: f.instagram || (ig && !sinIg ? 'https://instagram.com/' + ig : ''),
    youtube: f.youtube || ''
  };
}

/* El momento de venta: una pista sencilla para saber a quién escribir.
   · Listo para 11.10K: 4 estrellas o más, o 3 retos entregados.
   · Caliente: ha entrado en los últimos 3 días y lleva 2 estrellas o más.
   · Enfriándose: más de 7 días sin entrar.
   · Recién llegado: entró hace 3 días o menos. */
function salMomento(p, r){
  const sin = p.ultimaActividad ? salDias(p.ultimaActividad) : salDias(p.alta), alta = salDias(p.alta);
  if (r.estrellas >= 4 || r.retos >= 3) return {c: 'oro', t: 'Listo para ofrecerle 11.10K'};
  if (sin !== null && sin > 7) return {c: 'rojo', t: `Enfriándose · ${sin} días sin entrar`};
  if (sin !== null && sin <= 3 && r.estrellas >= 2) return {c: 'ok', t: 'Caliente · avanza y entra a menudo'};
  if (alta !== null && alta <= 3) return {c: '', t: 'Recién llegado'};
  return {c: '', t: 'A su ritmo'};
}

async function salCargar(){
  if (!SAL_ES_WM) return;
  try {
    const r = await fetch('/api/intensivo/salvajes', {credentials: 'same-origin', cache: 'no-store'});
    if (!r.ok) throw new Error(r.status);
    const j = await r.json();
    salModo = j.modo === 'admin' ? 'admin' : 'publico';
    salDatos = Array.isArray(j.salvajes) ? j.salvajes : [];
    salError = '';
  } catch (e) { salError = 'No se han podido cargar. Vuelve a intentarlo en un momento.'; salDatos = salDatos || []; }
  if (vistaActual === 'salvajes') pintarSalvajes();
}

function pintarSalvajes(){
  const el = document.getElementById('vista-salvajes'); if (!el) return;
  if (salDatos === null){ el.innerHTML = `<div class="sv-cab"><h1 class="sv-titulo" data-t="Salvajes">Salvajes</h1><p>Cargando…</p></div>`; salCargar(); return; }
  return salModo === 'admin' ? pintarAdmin(el) : pintarPublico(el);
}

/* ---------- lo que ve cualquier salvaje ---------- */
function pintarPublico(el){
  const lista = salDatos.slice().sort((a, b) => ((+b.logros || 0) - (+a.logros || 0)) || (!!b.foto - !!a.foto) || String(a.nombre).localeCompare(String(b.nombre), 'es'));
  el.innerHTML = `
    <div class="sv-cab">
      <h1 class="sv-titulo" data-t="Salvajes">Salvajes</h1>
      <p>Las personas que están haciendo el Intensivo contigo.</p>
    </div>
    ${salError ? `<p class="sv-error">${salE(salError)}</p>` : ''}
    <div class="sv-tarjetas">${lista.length ? lista.map(p => `
      <article class="sv-tarjeta">
        ${salFoto(p, 'grande')}
        <b>${salE(salNombre(p.nombre) || 'Salvaje')}</b>
        ${salLogros(p.logros)}
        ${p.frase ? `<p class="sv-frase">«${salE(p.frase)}»</p>` : ''}
        <span class="sv-redes">${salRedes(p.instagram, p.youtube)}</span>
      </article>`).join('') : `<p class="sv-vacio">Aún no hay nadie por aquí.</p>`}</div>
    <p class="sv-nota">Tu tarjeta sale de «Mi ficha»: tu foto, tu nombre, tu frase y tus redes.</p>`;
}

/* ---------- el panel de Rubén ---------- */
function pintarAdmin(el){
  const lista = salDatos.slice().sort((a, b) => String(b.alta).localeCompare(String(a.alta)));
  const q = salBusca.trim().toLowerCase();
  const vis = q ? lista.filter(p => (p.nombre + ' ' + p.email).toLowerCase().includes(q)) : lista;
  const res = lista.map(salResumen);
  const nForm = res.filter(r => r.formulario).length, nBien = res.filter(r => r.bienvenida).length;
  const nListos = lista.filter((p, i) => salMomento(p, res[i]).c === 'oro').length;
  el.innerHTML = `
    <div class="sv-cab">
      <h1 class="sv-titulo" data-t="Salvajes">Salvajes</h1>
      <p>Tu panel: solo lo ves tú.</p>
    </div>
    <div class="sv-cifras cinco">
      <div><b>${lista.length}</b><span>${lista.length === 1 ? 'salvaje' : 'salvajes'}</span></div>
      <div><b>${nBien}</b><span>vieron la bienvenida</span></div>
      <div><b>${nForm}</b><span>respondieron el formulario</span></div>
      <div><b>${nListos}</b><span>listos para 11.10K</span></div>
      <div><b>${lista.reduce((t, p) => t + (+p.logros || 0), 0)}</b><span>logros compartidos</span></div>
    </div>
    ${salError ? `<p class="sv-error">${salE(salError)}</p>` : ''}
    ${lista.length > 4 ? `<input class="sv-busca" id="sv-busca" type="search" placeholder="Buscar por nombre o correo" value="${salE(salBusca)}">` : ''}
    <div class="sv-lista">${vis.length ? vis.map(p => salFicha(p)).join('') : `<p class="sv-vacio">${q ? 'Nadie coincide con esa búsqueda.' : 'Aún no ha entrado nadie.'}</p>`}</div>`;
}

function salRespuestas(p, r){
  // Preguntas y respuestas emparejadas: primero con las preguntas que se
  // guardaron junto a las respuestas (an.preg); si es un registro antiguo
  // sin ellas, con las de ahora, quitando la de Instagram si aún no existía.
  const c = (p.estado || {})['is-compra-v1'] || {};
  let P = salPreg().slice();
  const guardadas = Array.isArray(c.preg) && c.preg.length ? c.preg : null;
  if (!guardadas && !c.conIg && !('ig' in c) && !c.sinIg) P = P.filter(q => !q.ig);
  const off = !guardadas && r.resp.length > P.length ? r.resp.length - P.length : 0;
  const filas = guardadas
    ? guardadas.map((t, k) => { const tp = Array.isArray(c.tipo) ? c.tipo[k] : ''; const q = tp ? {[tp]: true} : (P.find(x => x.t === t) || {}); return {t, q, v: r.resp[k]}; })
    : P.map((q, k) => ({t: q.t, q, v: r.resp[k + off]}));
  const qa = filas.map((f, k) => {
    let v;
    if (f.q.opciones) v = [r.canal, r.tiempo].filter(Boolean).join(' · ');
    else if (f.q.ig) v = r.sinIg ? 'No tengo Instagram' : (r.ig ? '@' + r.ig : f.v);
    else v = f.v;
    v = String(v ?? '').trim();
    return `<div class="sv-qa"><span class="sv-q">${String(k + 1).padStart(2, '0')} · ${salE(f.t)}</span><p class="${v ? '' : 'sv-sin'}">${v ? salE(v) : 'Sin responder'}</p></div>`;
  });
  const ap = (p.ficha || {}).aporta;
  if (ap) qa.push(`<div class="sv-qa"><span class="sv-q">Mi ficha · ¿Qué te está aportando el Intensivo?</span><p>${salE(ap)}</p></div>`);
  return {html: qa.join(''), n: filas.filter(f => String(f.v ?? '').trim()).length + (ap ? 1 : 0)};
}

function salDato(t, v){ return v ? `<div class="sv-dato"><span>${t}</span><b>${v}</b></div>` : ''; }

function salFicha(p){
  const r = salResumen(p), id = p.email, abierto = salAbierto === id, f = p.ficha || {};
  const est = r.estrellas, mo = salMomento(p, r);
  let mas = '';
  if (abierto){
    const tel = String(f.telefono || '').trim(), telWa = tel.replace(/[^\d]/g, '');
    const MES = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
    const cumple = f.cumple_dia && f.cumple_mes ? `${+f.cumple_dia} ${MES[+f.cumple_mes - 1] || ''}` : '';
    const alta = salDias(p.alta);
    const R = salRespuestas(p, r);
    mas = `<div class="sv-mas">
      <span class="sv-chip sv-momento ${mo.c}">${salE(mo.t)}</span>
      <div class="sv-bloque">
        <h3>Contacto</h3>
        ${salDato('Correo', `<a href="mailto:${salE(p.email)}">${salE(p.email)}</a>`)}
        ${salDato('Teléfono', tel ? (telWa.length >= 8 ? `<a href="https://wa.me/${salE(telWa)}" target="_blank" rel="noopener noreferrer">${salE(tel)}</a>` : salE(tel)) : '<em>Sin teléfono en su ficha</em>')}
        ${salDato('Instagram', salUrl(r.instagram) ? `<a href="${salE(r.instagram)}" target="_blank" rel="noopener noreferrer">${salE(r.instagram.replace(/^https:\/\/(www\.)?/, ''))}</a>` : (r.sinIg ? '<em>No tiene Instagram</em>' : ''))}
        ${salDato('YouTube', salUrl(r.youtube) ? `<a href="${salE(r.youtube)}" target="_blank" rel="noopener noreferrer">${salE(r.youtube.replace(/^https:\/\/(www\.)?/, ''))}</a>` : '')}
        ${salDato('Ciudad', salE(f.ciudad))}
        ${salDato('Cumpleaños', salE(cumple))}
      </div>
      <div class="sv-bloque">
        <h3>Actividad</h3>
        ${salDato('Entró', `${salE(salFecha(p.alta))}${alta !== null ? ` · ${alta === 0 ? 'hoy' : alta === 1 ? 'hace 1 día' : `hace ${alta} días`}` : ''}`)}
        ${salDato('Última vez', salE(p.ultimaActividad ? salHace(p.ultimaActividad) : 'Aún no ha entrado'))}
        ${salDato('Logros', String(+p.logros || 0))}
        ${salDato('Estrellas', `${est} de 5`)}
        ${salDato('Retos entregados', `${r.retos} de 4`)}
        ${salDato('Clases vistas', String(r.clases))}
        ${salDato('Bienvenida', r.bienvenida ? 'Vista' : 'Sin ver')}
        ${salDato('Formulario', r.formulario ? 'Hecho' : 'Pendiente')}
        ${salDato('Nos conoció', salE([r.canal, r.tiempo].filter(Boolean).join(' · ')))}
      </div>
      ${f.frase ? `<p class="sv-frase">«${salE(f.frase)}»</p>` : ''}
      <details class="sv-plegable">
        <summary>Sus respuestas <small>${R.n}</small></summary>
        <div class="sv-resp">${R.html}</div>
      </details>
    </div>`;
  }
  return `<article class="sv-ficha ${abierto ? 'abierta' : ''}">
    <button class="sv-fila" data-sv="${salE(id)}" aria-expanded="${abierto}">
      ${salFoto(p)}
      <span class="sv-quien"><b>${salE(salNombre(p.nombre) || p.email)}</b><small>${salE(p.email)}</small></span>
      ${salLogros(p.logros)}
      <span class="sv-est" title="${est} de 5 estrellas">${[0,1,2,3,4].map(k => `<i class="${k < est ? 'on' : ''}">★</i>`).join('')}<em>${est} de 5</em></span>
      <span class="sv-flecha" aria-hidden="true">›</span>
    </button>
    ${mas}
  </article>`;
}

document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-sv]'); if (!b) return;
  salAbierto = salAbierto === b.dataset.sv ? null : b.dataset.sv; pintarSalvajes();
});
document.addEventListener('input', ev => {
  if (ev.target.id !== 'sv-busca') return;
  salBusca = ev.target.value; const pos = ev.target.selectionStart; pintarSalvajes();
  const i = document.getElementById('sv-busca'); if (i){ i.focus(); i.setSelectionRange(pos, pos); }
});
// la pestaña la ven todos; lo que hay dentro lo decide el servidor
(function(){ const b = document.getElementById('it-salvajes'); if (b) b.hidden = false; })();
