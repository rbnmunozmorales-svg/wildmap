/* =========================================================
   SALVAJES · solo Rubén
   La pestaña donde ve a cada persona que entra al Intensivo y todo lo
   que ha respondido en el formulario de entrada.
   · En WildMap: el botón solo aparece si la sesión es admin
     (window.__WM.admin) y los datos llegan de /api/intensivo/salvajes,
     con la forma [{nombre, email, alta, estado:{'is-compra-v1':…,
     'is-estrellas':…, 'is-bienvenida':…}}].
   · En el simulador: se ve siempre, con una ficha de ejemplo marcada como tal
     (este archivo es público en WildMap: nunca datos reales aquí).
   ========================================================= */
const SAL_ES_WM = !!window.__WM;
const SAL_ADMIN = SAL_ES_WM ? !!window.__WM.admin : true;
// En WildMap no lleva ejemplo: los datos solo llegan, al admin,
// desde /api/intensivo/salvajes.
const SAL_EJEMPLO = [];
let salDatos = SAL_ES_WM ? null : SAL_EJEMPLO, salError = '', salBusca = '', salAbierto = null;

const salE = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const salNombre = n => String(n || '').trim().toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase())
  .replace(/\s(De|Del|La|Las|Los|Y)(?=\s)/g, m => m.toLowerCase());
const salIni = n => salNombre(n).split(/\s+/).filter(w => w && !/^(de|del|la|las|los|y)$/i.test(w)).slice(0, 2).map(x => x[0]).join('') || '·';
const salFecha = t => { const d = new Date(t); return isNaN(d) ? '' : d.toLocaleDateString('es-ES', {day: 'numeric', month: 'short'}); };
const salPreg = () => (typeof AN_PREG !== 'undefined' ? AN_PREG : []);

function salResumen(p){
  const st = p.estado || {}, c = st['is-compra-v1'] || {};
  const resp = Array.isArray(c.resp) ? c.resp : [];
  const escritas = resp.filter(r => r && String(r).trim()).length;
  const estrellas = Object.values(st['is-estrellas'] || {}).filter(Boolean).length;
  const sinIg = !!c.sinIg, ig = String(c.ig || '').trim().replace(/^@+/, '').replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '').replace(/\/.*$/, '');
  return {sinIg, ig, bienvenida: !!(st['is-bienvenida'] || {}).visto, formulario: !!c.hecho, estrellas, canal: c.canal || '', tiempo: c.tiempo || '', resp};
}

async function salCargar(){
  if (!SAL_ES_WM) return;
  try {
    const r = await fetch('/api/intensivo/salvajes', {credentials: 'same-origin', cache: 'no-store'});
    if (!r.ok) throw new Error(r.status);
    const j = await r.json(); salDatos = Array.isArray(j) ? j : (j.salvajes || []); salError = '';
  } catch (e) { salError = 'No se han podido cargar. Vuelve a intentarlo en un momento.'; salDatos = salDatos || []; }
  if (vistaActual === 'salvajes') pintarSalvajes();
}

function pintarSalvajes(){
  const el = document.getElementById('vista-salvajes'); if (!el || !SAL_ADMIN) return;
  if (salDatos === null){ el.innerHTML = `<div class="sv-cab"><h1 class="sv-titulo" data-t="Salvajes">Salvajes</h1><p>Cargando…</p></div>`; salCargar(); return; }
  const lista = salDatos.slice().sort((a, b) => String(b.alta).localeCompare(String(a.alta)));
  const q = salBusca.trim().toLowerCase();
  const vis = q ? lista.filter(p => (p.nombre + ' ' + p.email).toLowerCase().includes(q)) : lista;
  const res = lista.map(salResumen);
  const nForm = res.filter(r => r.formulario).length, nBien = res.filter(r => r.bienvenida).length;
  el.innerHTML = `
    <div class="sv-cab">
      <h1 class="sv-titulo" data-t="Salvajes">Salvajes</h1>
    </div>
    <div class="sv-cifras">
      <div><b>${lista.length}</b><span>${lista.length === 1 ? 'salvaje' : 'salvajes'}</span></div>
      <div><b>${nBien}</b><span>vieron la bienvenida</span></div>
      <div><b>${nForm}</b><span>respondieron el formulario</span></div>
    </div>
    ${salError ? `<p class="sv-error">${salE(salError)}</p>` : ''}
    ${lista.length > 4 ? `<input class="sv-busca" id="sv-busca" type="search" placeholder="Buscar por nombre o correo" value="${salE(salBusca)}">` : ''}
    <div class="sv-lista">${vis.length ? vis.map(p => salFicha(p)).join('') : `<p class="sv-vacio">${q ? 'Nadie coincide con esa búsqueda.' : 'Aún no ha entrado nadie.'}</p>`}</div>`;
}

function salFicha(p){
  const r = salResumen(p), id = p.email, abierto = salAbierto === id;
  const chips = [
    r.sinIg ? '<span class="sv-chip rojo">No tiene Instagram</span>' : r.ig ? `<span class="sv-chip ig" role="link" data-ig="${salE(r.ig)}">@${salE(r.ig)}</span>` : '',
    r.bienvenida ? '<span class="sv-chip ok">Bienvenida vista</span>' : '<span class="sv-chip">Sin ver la bienvenida</span>',
    r.formulario ? '<span class="sv-chip ok">Formulario hecho</span>' : '<span class="sv-chip">Formulario pendiente</span>',
    r.canal ? `<span class="sv-chip">${salE(r.canal)}</span>` : ''
  ].join('');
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
  const respuestas = filas.map((f, k) => {
    let v;
    if (f.q.opciones) v = [r.canal, r.tiempo].filter(Boolean).join(' · ');
    else if (f.q.ig) v = r.sinIg ? 'No tengo Instagram' : (r.ig ? '@' + r.ig : f.v);
    else v = f.v;
    v = String(v ?? '').trim();
    return `<div class="sv-qa"><span class="sv-q">${String(k + 1).padStart(2, '0')} · ${salE(f.t)}</span><p class="${v ? '' : 'sv-sin'}">${v ? salE(v) : 'Sin responder'}</p></div>`;
  }).join('');
  // Cerrada, la ficha es una fila: foto, nombre y correo, y sus estrellas a
  // la derecha. Lo demás (chips, cuándo entró, respuestas) al desplegarla.
  const foto = /^https:\/\//i.test(p.foto || '')
    ? `<span class="sv-ini sv-foto">${salE(salIni(p.nombre))}<img src="${salE(p.foto)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()"></span>`
    : `<span class="sv-ini">${salE(salIni(p.nombre))}</span>`;
  const est = Math.min(r.estrellas, 5);
  return `<article class="sv-ficha ${abierto ? 'abierta' : ''}">
    <button class="sv-fila" data-sv="${salE(id)}" aria-expanded="${abierto}">
      ${foto}
      <span class="sv-quien"><b>${salE(salNombre(p.nombre) || p.email)}</b><small>${salE(p.email)}</small></span>
      <span class="sv-est" title="${est} de 5 estrellas">${[0,1,2,3,4].map(k => `<i class="${k < est ? 'on' : ''}">★</i>`).join('')}<em>${est} de 5</em></span>
      <span class="sv-flecha" aria-hidden="true">›</span>
    </button>
    ${abierto ? `<div class="sv-mas"><p class="sv-alta">Entró el ${salE(salFecha(p.alta))}</p><span class="sv-chips">${chips}</span></div><div class="sv-resp">${respuestas}</div>` : ''}
  </article>`;
}

document.addEventListener('click', ev => {
  const ig = ev.target.closest('[data-ig]');
  if (ig){ ev.stopPropagation(); window.open('https://instagram.com/' + encodeURIComponent(ig.dataset.ig), '_blank', 'noopener'); return; }
  const b = ev.target.closest('[data-sv]'); if (!b) return;
  salAbierto = salAbierto === b.dataset.sv ? null : b.dataset.sv; pintarSalvajes();
});
document.addEventListener('input', ev => {
  if (ev.target.id !== 'sv-busca') return;
  salBusca = ev.target.value; const pos = ev.target.selectionStart; pintarSalvajes();
  const i = document.getElementById('sv-busca'); if (i){ i.focus(); i.setSelectionRange(pos, pos); }
});
(function(){ const b = document.getElementById('it-salvajes'); if (b) b.hidden = !SAL_ADMIN; })();
