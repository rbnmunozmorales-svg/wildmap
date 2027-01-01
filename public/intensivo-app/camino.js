/* =========================================================
   TU CAMINO · una sola ruta, de arriba abajo
   Empieza aquí (bienvenida) → por semana: directo del miércoles y reto → 11.10K.
   La formación vive dentro de cada reto. «Estás aquí» es el primer paso
   abierto que aún no está hecho, y «Tu siguiente paso» lleva a él.
   ========================================================= */
let camDV = leerSeguro('is-dvistos');                    // directos terminados
const camG = () => { try { localStorage.setItem('is-dvistos', JSON.stringify(camDV)); } catch(e){} };
const CAM_OK = `<svg width="10" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#1a1200" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const camDia = iso => new Date(iso + 'T12:00');
// lo ya celebrado, para animar solo lo nuevo: sellos estampados, estrellas encendidas, nieblas disipadas
let camSel = leerSeguro('is-sellados'), camEst = leerSeguro('is-estrellas'), camNie = leerSeguro('is-nieblas');
const camGuarda = () => { try { localStorage.setItem('is-sellados', JSON.stringify(camSel)); localStorage.setItem('is-estrellas', JSON.stringify(camEst)); localStorage.setItem('is-nieblas', JSON.stringify(camNie)); } catch(e){} };
const CAM_STAR = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.75 5.9 6.45.75-4.78 4.4 1.27 6.38L12 16.85 6.31 20.03l1.27-6.38L2.8 9.25l6.45-.75z"/><image class="e3" href="assets/estrella-oro.webp" x="2.5" y="2.1" width="19" height="19"/></svg>`;
// 5 estrellas: la 1ª es la decisión de entrar al Intensivo; las otras 4, un reto cada una
const camOn = () => [true, ...RETOS.map((_, i) => !!retos[i])];
function camEstrellas(cls){
  const on = camOn();
  return `<div class="cm-estrellas ${cls}">${on.map((o, k) => `<i class="${o ? 'on' : ''}${o && !camEst[k] ? ' nueva' : ''}" style="--k:${k}" title="${k ? 'Reto ' + RETOS[k-1].t : 'Tu decisión de entrar'}">${CAM_STAR}</i>`).join('')}</div>`;
}
// la cuenta atrás roja hasta el próximo directo (hora de España, como hoy())
const HORA_DIRECTO = '11:00';
const camDirMs = f => new Date(f + 'T' + HORA_DIRECTO) - (hoy().getTime() + new Date().getSeconds() * 1000);
const dos = n => String(n).padStart(2, '0');
function camRelojTxt(f){
  const ms = Math.max(0, camDirMs(f)), s = Math.floor(ms / 1000);
  return [[Math.floor(s / 86400), 'días'], [Math.floor(s % 86400 / 3600), 'horas'], [Math.floor(s % 3600 / 60), 'min'], [s % 60, 'seg']]
    .map(([n, t]) => `<span><b>${dos(n)}</b><small>${t}</small></span>`).join('<i>:</i>');
}
const camReloj = f => `<div class="cm-reloj" data-reloj="${f}" aria-label="Cuenta atrás hasta el directo">${camRelojTxt(f)}</div>`;
const capital = s => s.charAt(0).toUpperCase() + s.slice(1);
// cuenta atrás hasta que se abre un paso
function camCuenta(iso){
  const ms = new Date(iso + 'T00:00') - hoy(); if (ms <= 0) return '';
  const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4);
  return d ? `${d} d · ${h} h` : h ? `${h} h · ${m} min` : `${m} min`;
}
const camCerrado = i => typeof aMano === 'function' && aMano(i);           // semana cerrada a mano (Rubén la abre): sin fecha
const camTodo = () => typeof TODO_ABIERTO !== 'undefined' && TODO_ABIERTO;     // el admin: todo abierto
const camAbre = p => p.k === 'bien' || camCerrado(p.i) ? null : p.k === 'dir' ? DIRECTOS[p.i].f : p.k === 'reto' ? ABRE[p.i] : null;
const camClave = p => p.k + (p.i ?? '');

// las fases de un reto, leídas de su progreso guardado (sin cambiar el reto que está abierto)
function camFases(i){
  if (typeof r1Usar !== 'function') return [];
  const antes = R1K; r1Usar(i);
  const F = R1_TRES.map((x, k) => { const f = k + 1;
    const P = R1_PASOS.filter(p => p.fase === f);
    const hechos = P.filter(p => r1.hecho[p.id]).length;
    return hechos === P.length ? 'ok' : (hechos || P.some(p => r1.visto[p.id])) ? 'ya' : '';
  });
  if (antes >= 0) r1Usar(antes);
  return F;
}

function camPasos(){
  const h = hoy(), L = [{k:'bien', hecho: !!vistas['0-0'], abierto: true}];
  DIRECTOS.forEach((d, i) => {
    L.push({k:'dir', i, hecho: !!camDV[i], abierto: camTodo() || (!camCerrado(i) && h >= new Date(d.f + 'T00:00'))});
    L.push({k:'reto', i, hecho: !!retos[i], abierto: abierta(i)});
  });
  return L;
}

function camTarjeta(p, aqui, cuenta){
  const nuevo = p.hecho && !camSel[camClave(p)];
  const nodo = `<span class="cm-nodo">${p.hecho ? `<img class="cm-sello${nuevo ? ' nuevo' : ''}" src="assets/sello-s.webp" alt="Hecho">` : aqui ? '<i></i>' : ''}</span>`;
  const cls = `cm-paso ${p.hecho ? 'hecho' : aqui ? 'aqui' : p.abierto ? '' : 'bloq'}`;
  let ico, eti, tit, extra = '', chip;
  if (p.k === 'bien'){
    ico = `<span class="cm-ico"><img src="assets/sello-is.webp" alt=""></span>`;
    eti = 'Vídeo'; tit = 'Vídeo de Bienvenida'; extra = '<em class="cm-sub">Esto es lo que sucederá ahora</em>';
  } else if (p.k === 'dir'){
    const d = DIRECTOS[p.i];                                  // la misma miniatura que en Formación Intensiva
    ico = `<span class="cm-ico cm-ico-dir"><img src="assets/cursos/${ICONOS[p.i].ico}" alt=""></span>`;
    eti = `Directo · ${d.d}`; tit = NOMBRES[p.i];
  } else {
    ico = `<span class="cm-ico cm-ico-reto"><img src="assets/cursos/${ICONOS[p.i].ico}" alt=""></span>`;
    eti = 'Reto'; tit = RETOS[p.i].t;
    if (p.abierto || p.hecho) extra = `<span class="cm-fases">${camFases(p.i).map(c => `<i class="${c}"></i>`).join('')}</span>`;
  }
  const fecha = p.k === 'dir' ? DIRECTOS[p.i].f : p.k === 'reto' ? ABRE[p.i] : null;
  // solo dos etiquetas: Hecho y Bloqueado (la fecha de apertura sale al pulsar el paso)
  // la estrella del paso: la 1ª, la decisión de entrar (siempre encendida); las otras, una por reto
  const ek = p.k === 'bien' ? 0 : p.k === 'reto' ? p.i + 1 : -1, eon = ek === 0 || (ek > 0 && p.hecho);
  const est = ek < 0 ? '' : `<span class="cm-estrellas paso" title="${ek ? 'Estrella ' + (ek+1) + ' de 5' : 'Estrella 1 de 5: tu decisión de entrar'}"><i class="${eon ? 'on' : ''}${eon && !camEst[ek] ? ' nueva' : ''}" style="--k:${ek}">${CAM_STAR}</i></span>`;
  chip = p.hecho ? `<span class="cm-chip ok">Hecho</span>`
    : !p.abierto ? (cuenta && camAbre(p) ? `<span class="cm-chip cuenta" data-cuenta="${camAbre(p)}"><small>Se abre en</small>${camCuenta(camAbre(p))}</span>` : `<span class="cm-chip no">${candado()}Bloqueado</span>`) : '';
  return `<button class="${cls}" data-cam="${p.k}" data-i="${p.i ?? ''}">
      ${aqui ? '<span class="cm-aqui">Estás aquí</span>' : ''}${nodo}${ico}
      <span class="cm-tx"><small>${eti}</small><b>${tit}</b>${extra}</span>${est}${chip}</button>`;
}

function camSiguiente(P){
  const n = P.findIndex(p => p.abierto && !p.hecho);
  const hechos = P.filter(p => p.hecho).length;
  if (n < 0){
    const prox = P.find(p => !p.hecho);
    if (!prox) return `<section class="cm-sig fin"><img src="assets/trofeo.webp" alt=""><div class="t"><small>Camino completado</small><h2>Los ${RETOS.length} retos entregados</h2><p>Tu siguiente escalón es 11.10K</p></div><button class="btn btn-gold" data-aplicar>Solicitar mi plaza</button></section>`;
    const f = prox.k === 'dir' ? DIRECTOS[prox.i].f : ABRE[prox.i];
    if (camCerrado(prox.i)) return `<section class="cm-sig espera"><img src="assets/candado.webp" alt=""><div class="t"><small>Todo al día</small><h2>${prox.k === 'dir' ? 'Directo · ' + NOMBRES[prox.i] : 'Reto ' + RETOS[prox.i].t}</h2><p>Se abre muy pronto. Te avisaremos.</p></div></section>`;
    if (prox.k === 'dir') return `<section class="cm-sig espera dir"><img src="assets/candado.webp" alt=""><div class="t"><small>Próximo directo</small><h2>${NOMBRES[prox.i]}</h2><p>${capital(largo(f))}</p></div>${camReloj(f)}</section>`;
    return `<section class="cm-sig espera"><img src="assets/candado.webp" alt=""><div class="t"><small>Todo al día</small><h2>${prox.k === 'dir' ? 'Directo · ' + NOMBRES[prox.i] : 'Reto ' + RETOS[prox.i].t}</h2><p>Se abre en <b data-cuenta="${f}">${camCuenta(f)}</b> · ${largo(f)}</p></div></section>`;
  }
  const p = P[n];
  let img, tit, sub, bt;
  if (p.k === 'bien'){ img = 'assets/sello-is.webp'; tit = 'Vídeo de Bienvenida'; sub = 'Esto es lo que sucederá ahora'; bt = 'Empezar'; }
  else if (p.k === 'dir'){
    const d = DIRECTOS[p.i], esHoy = r1Hoy() === d.f;
    img = `assets/cursos/${ICONOS[p.i].ico}`; tit = `Directo · ${NOMBRES[p.i]}`;
    sub = esHoy ? 'Hoy en directo' : `Grabación del ${d.d}`; bt = esHoy ? 'Entrar' : 'Ver directo';
  } else {
    const F = camFases(p.i), fa = F.findIndex(c => c !== 'ok');
    const fin = camDia(r1Mas(R1_INICIO[p.i], 8)), quedan = Math.max(0, Math.ceil((fin - hoy())/864e5));   // el reto acaba con su resultado
    img = `assets/cursos/${ICONOS[p.i].ico}`; tit = `Reto ${RETOS[p.i].t}`;
    sub = `Fase ${fa < 0 ? F.length : fa + 1} de ${F.length}${quedan ? ` · ${quedan === 1 ? 'te queda 1 día' : `te quedan ${quedan} días`}` : ''}`; bt = F.some(Boolean) ? 'Continuar' : 'Empezar';
  }
  // el día del directo, hasta la hora: la cuenta atrás en lugar del botón
  if (p.k === 'dir' && r1Hoy() === DIRECTOS[p.i].f && camDirMs(DIRECTOS[p.i].f) > 0)
    return `<section class="cm-sig dir"><img src="${img}" alt=""><div class="t"><small>Hoy en directo</small><h2>${NOMBRES[p.i]}</h2><p>Hoy a las ${HORA_DIRECTO} (hora de España)</p></div>${camReloj(DIRECTOS[p.i].f)}</section>`;
  return `<section class="cm-sig"><img src="${img}" alt=""><div class="t"><small>Tu siguiente paso</small><h2>${tit}</h2><p>${sub}</p></div>
    <button class="btn btn-gold" data-cam="${p.k}" data-i="${p.i ?? ''}">${bt}</button></section>`;
}

function camCima(P){
  const hechos = P.filter(p => p.hecho).length, pct = Math.round(hechos / P.length * 100);
  const dia = Math.floor((hoy() - INICIO) / 864e5) + 1, est = camOn().filter(Boolean).length;
  const cuando = dia < 1 ? `Empieza el ${corto(DIRECTOS[0].f)}` : dia > 33 ? 'Intensivo completado' : `Día ${dia} de 33`;
  return `<div class="cm-cima-est">${camEstrellas('heroe')}<span>${est} de 5 estrellas</span></div>`;
}

function pintarCamino(){
  const el = document.getElementById('camino'); if (!el) return;
  const P = camPasos(), n = P.findIndex(p => p.abierto && !p.hecho), nb = P.findIndex(p => !p.abierto);
  // la semana cerrada entera queda tras la niebla; el día que se abre, la niebla se disipa (una vez)
  const semana = (cab, ks, w) => {
    const cerrada = ks.every(k => !P[k].abierto && !P[k].hecho);
    const disipa = !cerrada && w != null && !camNie[w]; if (!cerrada && w != null) camNie[w] = true;
    return `<div class="cm-semana ${cerrada ? 'bloq niebla' : ''}${disipa ? ' disipa' : ''}">${cab}${ks.map(tarj).join('')}${cerrada || disipa ? '<span class="cm-bruma" aria-hidden="true"><i></i><i></i><i></i></span>' : ''}</div>`; };
  const rango = i => { const a = camDia(DIRECTOS[i].f), b = i < 3 ? new Date(camDia(DIRECTOS[i + 1].f).getTime() - 864e5) : camDia(FIN_IS);   // hasta la víspera del siguiente directo (el 2 pasó al lunes 4 ene)
    const m = d => d.toLocaleDateString('es-ES', {month:'short'}).replace('.', '');
    return a.getMonth() === b.getMonth() ? `${a.getDate()} – ${b.getDate()} ${m(b)}` : `${a.getDate()} ${m(a)} – ${b.getDate()} ${m(b)}`; };
  const tarj = k => camTarjeta(P[k], k === n, k === nb);
  const finDisipa = puedeAplicar() && !camNie.fin; if (puedeAplicar()) camNie.fin = true;
  // la entrada animada solo la primera vez: al repintar (marcar, contador, girar) no se relanza
  el.classList.toggle('sin-entrada', el.dataset.pintado === '1'); el.dataset.pintado = '1';
  el.innerHTML = `${camCima(P)}${camSiguiente(P)}
    <div class="cm-tit"><h3>Continúa tu camino</h3><span>30 dic – 31 ene</span></div>
    <div class="cm-ruta"><i class="cm-oro"></i>
      ${semana(`<div class="cm-cab"><b>Inicio</b><span>Empieza aquí</span></div>`, [0])}
      ${DIRECTOS.map((_, i) => semana(`<div class="cm-cab"><b>Semana ${i+1}</b><span>${NOMBRES[i]}</span><em>${rango(i)}</em></div>`, [1 + i*2, 2 + i*2], i)).join('')}
      <div class="cm-semana cm-zona-fin ${puedeAplicar() ? (finDisipa ? 'disipa' : '') : 'bloq niebla'}">
      <div class="cm-cab cm-cab-fin"><b>Final</b><span>Tu siguiente escalón</span></div>
      <div class="cm-final ${puedeAplicar() ? 'listo' : ''}"><span class="cm-nodo"></span>
        <span class="cm-ico-k"><img src="assets/sello-1110k.png" alt="11.10K"></span>
        <span class="cm-tx"><small>11.10K</small><b>Consultoría de negocio</b><em>${puedeAplicar() ? 'Ya puedes solicitar tu plaza' : `Enciende las 5 estrellas para solicitar tu plaza`}</em>${camEstrellas('final')}</span>
        ${puedeAplicar() ? `<button class="btn btn-gold" data-aplicar>Solicitar mi plaza</button>` : `<button class="btn cm-btn-bloq" data-estrellas>${candado()}Solicitar mi plaza</button>`}</div>
      ${!puedeAplicar() || finDisipa ? '<span class="cm-bruma" aria-hidden="true"><i></i><i></i><i></i></span>' : ''}</div>
    </div>`;
  // las 5 estrellas también bajo el 11.10K del menú
  const ce = document.getElementById('cofre-estrellas'); if (ce) ce.innerHTML = camEstrellas('menu');
  // lo que ya se ha celebrado no se vuelve a animar
  P.forEach(p => { if (p.hecho) camSel[camClave(p)] = true; });
  camOn().forEach((o, k) => { if (o) camEst[k] = true; });
  camGuarda();
  camOro(); setTimeout(camOro, 1300);
}
// la cuenta atrás roja del directo, segundo a segundo; al llegar a cero, se repinta
setInterval(() => {
  document.querySelectorAll('#camino [data-reloj]').forEach(e => {
    if (camDirMs(e.dataset.reloj) <= 0) return pintar();
    e.innerHTML = camRelojTxt(e.dataset.reloj);
  });
}, 1000);
// la cuenta atrás corre sola
setInterval(() => { let rehacer = false;
  document.querySelectorAll('#camino [data-cuenta]').forEach(e => {
    const t = camCuenta(e.dataset.cuenta); if (!t){ rehacer = true; return; }
    if (e.tagName === 'B') e.textContent = t; else e.lastChild.textContent = t;
  });
  if (rehacer) pintar();
}, 30000);
// la línea de oro llega hasta el último paso hecho o hasta «Estás aquí»
function camOro(){
  const ruta = document.querySelector('#camino .cm-ruta'); if (!ruta) return;
  const nodos = [...ruta.querySelectorAll('.cm-paso.hecho .cm-nodo, .cm-paso.aqui .cm-nodo')], fin = nodos.at(-1);
  const r = ruta.getBoundingClientRect();
  ruta.style.setProperty('--hasta', fin && r.height ? (fin.getBoundingClientRect().top + 10 - r.top) + 'px' : '0px');
}
let anchoOro = innerWidth;
addEventListener('resize', () => { if (innerWidth !== anchoOro){ anchoOro = innerWidth; camOro(); } });
new ResizeObserver(() => camOro()).observe(document.getElementById('camino') || document.body);

// cada paso abre lo suyo
function camAbrir(k, i){
  if (k === 'bien'){
    const v = !!vistas['0-0'];
    panel(`<span class="eti">Empieza aquí</span><h3>Vídeo de Bienvenida</h3><p class="sub-tit">Esto es lo que sucederá ahora</p><div class="vid"><span><svg width="20" viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z" fill="#F9CB85"/></svg></span></div>
      ${v ? '<p>Ya la has visto. Tu siguiente paso te espera en el camino.</p>' : '<button class="btn btn-gold cm-ok" data-cam-ok="bien">He visto la bienvenida</button>'}`);
    return;
  }
  if (k === 'dir'){
    const d = DIRECTOS[i], h = hoy();
    if (camCerrado(i)) return bloqueo(`Directo ${i+1}`, NOMBRES[i], null, 'Te avisaremos en cuanto se abra.');
    if (!camTodo() && h < new Date(d.f + 'T00:00')) return bloqueo(`Directo ${i+1}`, NOMBRES[i], d.f, 'El enlace de Zoom llega por el grupo de WhatsApp el mismo día.');
    const esHoy = r1Hoy() === d.f, v = !!camDV[i];
    panel(`<span class="eti">${d.n} · ${d.d}</span><h3>${NOMBRES[i]}</h3><div class="vid"><span><svg width="20" viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z" fill="#F9CB85"/></svg></span></div>
      <p>${esHoy ? 'Hoy en directo. El enlace de Zoom llega por el grupo de WhatsApp.' : 'Grabación del directo.'}</p>
      ${v ? '' : `<button class="btn btn-gold cm-ok" data-cam-ok="dir" data-i="${i}">He terminado el directo</button>`}`);
    return;
  }
  if (k === 'reto'){
    if (!abierta(i)) return bloqueo(`Reto ${i+1}`, RETOS[i].t, camCerrado(i) ? null : ABRE[i], camCerrado(i) ? 'Te avisaremos en cuanto se abra.' : `Se abre con el ${DIRECTOS[i].n}.`);
    retoDesde = 'camino'; abrirReto1(i);
  }
}

document.addEventListener('click', e => {
  const ok = e.target.closest('[data-cam-ok]');
  if (ok){
    document.getElementById('panel').classList.remove('abierto');
    if (ok.dataset.camOk === 'bien'){ vistas['0-0'] = true; guardar(); pintar(); }
    else { const i = +ok.dataset.i; camDV[i] = true; camG(); pintar();
      if (typeof winsInvita === 'function') setTimeout(() => winsInvita('directo', NOMBRES[i]), 500); }
    return;
  }
  const b = e.target.closest('#camino [data-cam]'); if (!b) return;
  e.preventDefault();
  camAbrir(b.dataset.cam, b.dataset.i === '' ? null : +b.dataset.i);
});

pintarCamino();
