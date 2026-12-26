/* ============================================================
   ANTES DE ENTRAR · formulario de compradores del Intensivo
   Tras el vídeo de bienvenida: 7 preguntas, una a una, y al terminar
   la animación del logo da paso a la academia.
   · Cada letra se guarda al momento (localStorage is-compra-v1).
     En la academia real irá a la base de datos de WildMap.
   · En el simulador se puede repetir siempre, con lo escrito ya puesto.
   ============================================================ */
const AN_CLAVE = 'is-compra-v1';
const AN_PREG = [
  {t:'¿Cuál es tu Instagram?', ig:true},
  {t:'¿Por qué decidiste unirte al Intensivo Salvaje? ¿Y por qué ahora?'},
  {t:'¿Qué te está pasando hoy con tu contenido o tu marca personal que quieres solucionar en el Intensivo Salvaje?',
   ayuda:'Por ejemplo: publico pero no me escribe nadie, no sé de qué hablar o me da vergüenza enseñarme.'},
  {t:'¿Por qué has decidido formarte con Emprendimiento Salvaje y no con otra formación o mentor?'},
  {t:'¿Qué fue exactamente lo que viste, leíste o escuchaste que te hizo pensar "esto es para mí"?',
   ayuda:'Si hubieras visto un anuncio mío para entrar al Intensivo Salvaje, ¿qué te habría gustado que dijera?'},
  {t:'¿Dónde nos conociste y cuánto tiempo llevabas siguiéndonos?', opciones:[
    {k:'canal', n:'Dónde nos conociste', v:['Instagram','YouTube','Anuncio','Recomendación','Evento Líderes','Taller Online de 3 días El Método']},
    {k:'tiempo', n:'Cuánto tiempo llevabas siguiéndonos', v:['Más de 1 mes','Más de 6 meses','Más de 1 año','Más de 2 años','Más de 5 años']}]},
  {t:'Si es que hubo algo, ¿Qué es lo que estuvo a punto de frenarte?', opcional:true},
  {t:'Al terminar el Intensivo, ¿qué resultado concreto haría que dijeras "ha merecido la alegría y valentía entrar y actuar"?'}
];

function anLeer(){
  try { const d = JSON.parse(localStorage.getItem(AN_CLAVE) || 'null'); if (d && typeof d === 'object') return {resp:[], k:0, ...d}; } catch(e){}
  return {resp:[], k:0, canal:'', tiempo:'', permiso:false, hecho:false};
}
let an = anLeer();
// cada respuesta viaja con el texto de su pregunta (an.preg): si mañana se
// añade o se mueve una pregunta, el panel Salvajes sigue emparejándolas bien
// y con su tipo (an.tipo: 'nombre', 'ig', 'opciones' o ''), por si un texto se reescribe
function anGuardar(){ try {
  an.preg = AN_PREG.map(q => q.t);
  an.tipo = AN_PREG.map(q => q.nombre ? 'nombre' : q.ig ? 'ig' : q.opciones ? 'opciones' : '');
  localStorage.setItem(AN_CLAVE, JSON.stringify(an));
} catch(e){} }
// Al salir solo se guarda si lo que hay en memoria es distinto de lo guardado:
// cada tecla ya guarda al momento, y así una pestaña vieja que se oculta no
// pisa lo que la persona respondió después en otro dispositivo.
function anGuardarSiCambio(){ try { if (localStorage.getItem(AN_CLAVE) !== JSON.stringify(an)) anGuardar(); } catch(e){} }
addEventListener('pagehide', anGuardarSiCambio);
document.addEventListener('visibilitychange', () => { if (document.hidden) anGuardarSiCambio(); });

const anE = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const anDos = n => String(n).padStart(2, '0');
function anValida(k){
  const P = AN_PREG[k];
  if (P.opciones) return P.opciones.every(o => an[o.k]);
  if (P.ig) return !!an.sinIg || /^[a-z0-9._]{1,30}$/i.test(an.ig || '');
  return P.opcional || (an.resp[k] || '').trim().length > 0;
}

function anPintar(dir){
  const N = AN_PREG.length, k = an.k, P = AN_PREG[k], ult = k === N - 1;
  const caja = document.getElementById('an-q');
  const cuerpo = P.ig
    ? `<input id="an-ig" class="an-ig" type="text" inputmode="text" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="@tuusuario" value="${anE(an.sinIg ? '' : (an.ig || ''))}"${an.sinIg ? ' disabled' : ''}>
       <label class="an-permiso an-sin-ig"><input type="checkbox" id="an-sin-ig"${an.sinIg ? ' checked' : ''}><i></i><span>No tengo Instagram</span></label>`
    : P.opciones
    ? P.opciones.map(o => `<div class="an-grupo"><span class="an-grupo-n">${o.n}</span><div class="an-chips" data-k="${o.k}">${
        o.v.map(v => `<button type="button" class="an-chip${an[o.k] === v ? ' si' : ''}" data-v="${anE(v)}">${anE(v)}</button>`).join('')}</div></div>`).join('')
    : `<textarea id="an-resp" rows="3" placeholder="${P.opcional ? 'Si no hubo nada, puedes seguir' : 'Escribe aquí tu respuesta'}">${anE(an.resp[k] || '')}</textarea>`;
  caja.className = 'an-q' + (dir ? ' entra-' + dir : '');
  caja.innerHTML = `
    <h2 class="an-preg">${anE(P.t)}</h2>
    ${P.ayuda ? `<p class="an-preg-2">${anE(P.ayuda)}</p>` : ''}
    <div class="an-cuerpo">${cuerpo}</div>
`;
  document.getElementById('an-num').textContent = `${anDos(k + 1)} / ${anDos(N)}`;
  document.getElementById('an-barra').style.transform = `scaleX(${(k + 1) / N})`;
  document.getElementById('an-atras').style.visibility = k ? 'visible' : 'hidden';
  const sig = document.getElementById('an-sig');
  sig.querySelector('span').textContent = ult ? 'Entrar a la academia' : 'Siguiente';
  sig.disabled = !anValida(k);
  const ta = document.getElementById('an-resp');
  if (ta){
    anAlto(ta);
    ta.oninput = () => { an.resp[k] = ta.value; anGuardar(); anAlto(ta); sig.disabled = !anValida(k); };
    if (matchMedia('(pointer:fine)').matches) setTimeout(() => { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }, dir ? 380 : 650);
  }
  caja.querySelectorAll('.an-chips').forEach(g => g.onclick = e => {
    const b = e.target.closest('.an-chip'); if (!b) return;
    an[g.dataset.k] = b.dataset.v; anGuardar();
    g.querySelectorAll('.an-chip').forEach(x => x.classList.toggle('si', x === b));
    sig.disabled = !anValida(k);
  });
  const ig = document.getElementById('an-ig'), sinIg = document.getElementById('an-sin-ig');
  if (ig){
    const ponIg = () => { an.resp[k] = an.sinIg ? 'No tengo Instagram' : (an.ig || ''); anGuardar(); sig.disabled = !anValida(k); };
    // se queda solo el usuario: sin @, sin enlace, sin espacios
    const limpia = v => String(v || '').trim().replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '').replace(/[/?#].*$/, '').replace(/^@+/, '').replace(/\s+/g, '');
    ig.oninput = () => { an.ig = limpia(ig.value); ponIg(); };
    ig.onkeydown = e => { if (e.key === 'Enter'){ e.preventDefault(); anIr(1); } };
    sinIg.onchange = () => { an.sinIg = sinIg.checked; ig.disabled = an.sinIg; if (an.sinIg) ig.value = ''; else { ig.value = an.ig || ''; ig.focus(); } ponIg(); };
    if (matchMedia('(pointer:fine)').matches && !an.sinIg) setTimeout(() => ig.focus(), dir ? 380 : 650);
  }
  const pm = document.getElementById('an-permiso');
  if (pm) pm.onchange = () => { an.permiso = pm.checked; anGuardar(); };
}
function anAlto(ta){ ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight + 2, innerHeight * .38) + 'px'; }

let anOcupado = false;
function anIr(d){
  if (anOcupado) return;
  const N = AN_PREG.length;
  if (d > 0 && !anValida(an.k)) return;
  if (d > 0 && an.k === N - 1){ anTerminar(); return; }
  const nk = Math.max(0, Math.min(N - 1, an.k + d)); if (nk === an.k) return;
  anOcupado = true;
  const caja = document.getElementById('an-q');
  caja.className = 'an-q sale-' + (d > 0 ? 'izq' : 'der');
  setTimeout(() => { an.k = nk; anGuardar(); anPintar(d > 0 ? 'der' : 'izq'); anOcupado = false; }, 300);
}

function antesAbrir(){
  an = anLeer(); an.hecho = false;
  if (an.k >= AN_PREG.length) an.k = 0;
  const s = document.getElementById('antes');
  s.classList.remove('fin');
  anPintar();
  anEstMostrar();
}

/* antes de la primera pregunta: la primera estrella se enciende */
function anEstMostrar(){
  const s = document.getElementById('antes'), imgs = [...s.querySelectorAll('.an-est img')];
  s.classList.remove('est-fuera', 'ae-anda'); s.classList.add('con-est');
  // arranca cuando las imágenes ya están decodificadas: sin tirones
  const go = () => requestAnimationFrame(() => requestAnimationFrame(() => s.classList.add('ae-anda')));
  Promise.all(imgs.map(im => im.decode ? im.decode().catch(() => {}) : 0)).then(go, go);
}
function anEstSeguir(){
  const s = document.getElementById('antes');
  s.classList.add('est-fuera');
  setTimeout(() => { s.classList.remove('con-est', 'est-fuera', 'ae-anda'); const ta = document.getElementById('an-resp'); if (ta && matchMedia('(pointer:fine)').matches) ta.focus(); }, 650);
}

/* el cierre: la tarjeta se desvanece, el logo nace con un destello de oro
   y la pantalla se funde en la academia */
function anTerminar(){
  anOcupado = true;
  an.hecho = true; an.fecha = Date.now(); an.k = 0; anGuardar();
  const s = document.getElementById('antes');
  s.classList.add('fin');
  setTimeout(() => s.classList.add('funde'), 2600);
  setTimeout(() => {
    ver('academia');
    const a = document.getElementById('academia');
    a.classList.add('desde-antes'); setTimeout(() => a.classList.remove('desde-antes'), 2000);
    s.classList.remove('fin', 'funde'); anOcupado = false;
    anLluviaOro();
  }, 3300);
}

/* al abrirse la academia cae polvo de oro unos 2 segundos; luego deja de caer y se apaga */
function anLluviaOro(){
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cv = document.createElement('canvas'); cv.className = 'an-lluvia'; document.body.appendChild(cv);
  const dpr = Math.min(2, devicePixelRatio || 1), ctx = cv.getContext('2d');
  const W = innerWidth, H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const nuevo = arriba => ({x: Math.random() * W, y: arriba ? -8 - Math.random() * 60 : -H * .35 + Math.random() * H * .75,
    v: .5 + Math.random() * 1.1, r: Math.random() < .8 ? .7 + Math.random() * .8 : 1.4 + Math.random() * 1.1,
    f: .6 + Math.random() * 2.2, fase: Math.random() * 6.3, amp: .2 + Math.random() * .5, tono: Math.random()});
  const P = Array.from({length: Math.round(Math.min(320, W * H / 3600))}, () => nuevo(false));
  const t0 = performance.now(), CAE = 2000, APAGA = 2200;
  const paso = now => {
    const t = (now - t0) / 1000, ms = now - t0; ctx.clearRect(0, 0, W, H);
    const g = ms < 700 ? ms / 700 : ms < CAE ? 1 : Math.max(0, 1 - (ms - CAE) / APAGA);
    for (const p of P){
      p.y += p.v; p.x += Math.sin(t * p.f * .5 + p.fase) * p.amp * .35;
      if (p.y > H + 6){ if (ms < CAE) Object.assign(p, nuevo(true)); else continue; }
      const brillo = .35 + .65 * Math.abs(Math.sin(t * p.f + p.fase));
      const c = p.tono < .45 ? '196,150,58' : p.tono < .8 ? '221,178,92' : '168,122,42';
      ctx.fillStyle = `rgba(${c},${(brillo * g).toFixed(3)})`;
      if (p.r < .8) ctx.fillRect(p.x, p.y, p.r * 1.6, p.r * 1.6);
      else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill(); }
    }
    if (ms > CAE + APAGA) return cv.remove();
    requestAnimationFrame(paso);
  };
  requestAnimationFrame(paso);
}

document.addEventListener('keydown', e => {
  if (!document.getElementById('antes')?.classList.contains('activa')) return;
  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)){ e.preventDefault(); anIr(1); }
});
