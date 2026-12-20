/* =========================================================
   RETO 2 · FASE 2 · Tu historia en 3 contenidos
   Con las 8 respuestas del cuestionario «historia», la IA escribe:
     1. el cine mudo: 24 líneas con la imagen de cada una
     2. el carrusel: 8 diapositivas
     3. el vídeo a cámara: gancho, guion y cierre
   Los segundos de cada línea y el prompt de edición salen de la canción
   elegida (el golpe de la música medido a mano), no de la IA.
   ========================================================= */
const HS_IA_URL = location.origin + '/api/intensivo/historia';
const HS_CANCIONES = [
  {id:'orquesta', n:'Orquesta', d:'Piano, cuerdas y un golpe de orquesta', f:'assets/musica/cancion-1-orquesta.mp3', golpe:45.45, dur:70},
  {id:'pulso',    n:'Pulso',    d:'Piano, pads y un golpe de bajo',        f:'assets/musica/cancion-2-pulso.mp3',    golpe:45.0,  dur:70}
];
const HS_PARTES = {dolor:'Dolor', camino:'Camino', recompensa:'Recompensa', hoy:'Hoy', leccion:'Lección', invitacion:'Invitación'};
const hsE = s => typeof mkE === 'function' ? mkE(s) : String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;');

// los 24 cortes: 14 líneas hasta el golpe y 10 desde el golpe hasta el final
function hsTiempos(c){
  const a = .8, b = c.dur - 1.6, antes = (c.golpe - a)/14, despues = (b - c.golpe)/10;
  return Array.from({length:24}, (_,i) => i < 14 ? [a + i*antes, a + (i+1)*antes] : [c.golpe + (i-14)*despues, c.golpe + (i-13)*despues]);
}
const hsSeg = t => { const s = Math.max(0, t); return `${String(Math.floor(s/60)).padStart(2,'0')}:${(s%60).toFixed(1).padStart(4,'0').replace('.', ',')}`; };
const hsCancion = () => HS_CANCIONES.find(c => c.id === ((r1.historia || {}).cancion)) || HS_CANCIONES[0];

function hsHTML(){
  const g = r1.historia;
  // recién terminado el cuestionario ya se está escribiendo; si no, un botón para crearlos
  return `<div id="hs">${g && g.datos ? hsResultado(g.datos) : `<div class="hs-nace error"><button class="btn btn-gold" data-hs="genera">Crear mis 3 contenidos</button></div>`}</div>`;
}

function hsResultado(d){
  const tab = (r1.historia || {}).tab || 'cine';
  return `<div class="hs ${'t-' + tab}">
    <span class="hs-eti">Tu historia</span>
    <h3 class="hs-titulo">Tus 3 contenidos</h3>
    <div class="hs-tabs" role="tablist">
      ${[['cine','Cine mudo'],['carrusel','Carrusel'],['camara','A cámara']].map(([k,t]) => `<button data-hs="tab" data-k="${k}" class="${tab===k?'act':''}">${t}</button>`).join('')}
    </div>
    <div class="hs-panel">${tab === 'carrusel' ? hsCarrusel(d) : tab === 'camara' ? hsCamara(d) : hsCine(d)}</div>
    ${d.ia === false ? '<p class="hs-aviso">No se ha podido conectar con la IA. Tus respuestas siguen guardadas.</p>' : ''}
    <button class="hs-otra" data-hs="genera">Escribir otra versión</button>
  </div>`;
}

function hsCine(d){
  const c = hsCancion(), T = hsTiempos(c);
  let parte = '';
  const filas = d.cine.map((l, i) => {
    const cab = l.parte !== parte ? `<div class="hs-parte ${l.parte}"><span>${HS_PARTES[l.parte] || l.parte}</span>${l.parte === 'recompensa' ? '<em>Entra con el golpe de la música</em>' : ''}</div>` : '';
    parte = l.parte;
    return `${cab}<div class="hs-lin" style="--n:${i}">
      <span class="hs-t">${String(i+1).padStart(2,'0')}<small>${hsSeg(T[i][0])}</small></span>
      <div><p>${hsE(l.texto)}</p>
        <span class="hs-img"><b>Imagen</b>${hsE(l.imagen)}</span>
        <span class="hs-img sin"><b>Si no la tienes</b>${hsE(l.sinella)}</span></div>
    </div>`;
  }).join('');
  return `<div class="hs-musica">
      <span class="hs-sub">1 · Elige tu canción</span>
      <div class="hs-canciones">${HS_CANCIONES.map(x => `<div class="hs-cancion ${x.id === c.id ? 'sel' : ''}">
        <button class="hs-play" data-hs="play" data-c="${x.id}" aria-label="Escuchar ${x.n}"><svg width="14" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></button>
        <button class="hs-elige" data-hs="cancion" data-c="${x.id}"><b>${x.n}</b><small>${x.d}</small></button>
        <a class="hs-baja" href="${x.f}" download="${x.f.split('/').pop()}" aria-label="Descargar ${x.n}"><svg width="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg></a>
      </div>`).join('')}</div>
    </div>
    <span class="hs-sub">2 · Tu guion, línea a línea</span>
    <p class="hs-nota">Guarda cada imagen con su número, 01, 02, 03… Así tu editor sabe dónde va cada una.</p>
    <div class="hs-lineas">${filas}</div>
    <span class="hs-sub">3 · Edítalo con IA</span>
    <p class="hs-nota">Dale a tu editor la canción, tus 24 imágenes numeradas y este texto.</p>
    <div class="hs-acciones">
      <button class="btn btn-gold" data-hs="copia" data-que="prompt">Copiar el prompt de edición</button>
      <button class="hs-linea" data-hs="copia" data-que="pie">Copiar el texto de la publicación</button>
    </div>`;
}

function hsCarrusel(d){
  return `<p class="hs-nota">Ocho diapositivas. Una foto de fondo en cada una y el texto encima.</p>
    <div class="hs-slides">${d.carrusel.map((s, i) => `<div class="hs-slide" style="--n:${i}">
      <span class="hs-sn">${i+1} / ${d.carrusel.length}</span>
      <p>${hsE(s.texto)}</p>
      <span class="hs-img"><b>Fondo</b>${hsE(s.imagen)}</span></div>`).join('')}</div>
    <div class="hs-acciones"><button class="hs-linea" data-hs="copia" data-que="carrusel">Copiar los textos</button></div>`;
}

function hsCamara(d){
  const h = d.hablado || {};
  return `<p class="hs-nota">Mirando a cámara, entre 45 y 60 segundos. Dilo con tus palabras, no lo leas.</p>
    <div class="hs-guion">
      <div class="hs-g1"><b>Gancho · el primer segundo</b><p>${hsE(h.gancho)}</p></div>
      ${(h.guion || []).map((x, i) => `<p class="hs-gl" style="--n:${i}">${hsE(x)}</p>`).join('')}
      <div class="hs-g1 fin"><b>Cierre</b><p>${hsE(h.cierre)}</p></div>
    </div>
    <div class="hs-acciones"><button class="hs-linea" data-hs="copia" data-que="camara">Copiar el guion</button></div>`;
}

// el prompt que se pega en el editor con IA: segundos exactos, archivo y texto de cada corte
function hsPrompt(d){
  const c = hsCancion(), T = hsTiempos(c), golpe = hsSeg(c.golpe);
  return [
    `Edita un reel vertical 9:16, de ${c.dur} segundos, con la canción «${c.f.split('/').pop()}» y mis 24 archivos numerados del 01 al 24 (fotos o vídeos).`,
    '',
    'Reglas:',
    '- La canción suena entera desde el segundo 0, sin cortes y sin cambiar su volumen.',
    '- Cada corte cambia a la vez la imagen y el texto, y cae en el segundo indicado.',
    `- El corte 15 entra exactamente en el ${golpe}, justo con el golpe fuerte de la música. Es el momento clave del vídeo.`,
    '- Texto en pantalla centrado, Poppins SemiBold blanca, tamaño grande, con una sombra suave pegada a la letra. Nada de cajas ni fondos.',
    '- Las fotos con un zoom muy lento (del 100 al 106 %). Los vídeos sin sonido propio.',
    '- Al final, fundido a negro en el último segundo.',
    '',
    'Cortes:',
    ...d.cine.map((l, i) => `${String(i+1).padStart(2,'0')} · de ${hsSeg(T[i][0])} a ${hsSeg(T[i][1])} · archivo ${String(i+1).padStart(2,'0')} · texto: «${l.texto}»`)
  ].join('\n');
}
function hsTextoDe(que, d){
  if (que === 'prompt') return hsPrompt(d);
  if (que === 'pie') return d.pie || '';
  if (que === 'carrusel') return d.carrusel.map((s, i) => `${i+1}. ${s.texto}`).join('\n\n');
  const h = d.hablado || {}; return [h.gancho, ...(h.guion || []), h.cierre].filter(Boolean).join('\n');
}
async function hsCopiar(txt, bt){
  let ok = false;
  try { await navigator.clipboard.writeText(txt); ok = true; } catch(e){
    const t = document.createElement('textarea'); t.value = txt; t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.appendChild(t); t.select(); try { ok = document.execCommand('copy'); } catch(_){} t.remove();
  }
  const antes = bt.textContent; bt.textContent = ok ? 'Copiado' : 'No se ha podido copiar'; bt.classList.add('hecho');
  setTimeout(() => { bt.textContent = antes; bt.classList.remove('hecho'); }, 1800);
}

// una sola canción suena a la vez
let hsAudio = null;
function hsPlay(id, bt){
  const c = HS_CANCIONES.find(x => x.id === id);
  if (hsAudio && hsAudio.dataset.c === id && !hsAudio.paused){ hsAudio.pause(); bt.classList.remove('suena'); return; }
  if (hsAudio) hsAudio.pause();
  document.querySelectorAll('#hs .hs-play.suena').forEach(b => b.classList.remove('suena'));
  hsAudio = new Audio(c.f); hsAudio.dataset.c = id; hsAudio.play(); bt.classList.add('suena');
  hsAudio.onended = () => bt.classList.remove('suena');
}

function hsReto1(){ try { return JSON.parse(localStorage.getItem('is-reto1-v4') || '{}') || {}; } catch(e){ return {}; } }

let hsVa = 0;
async function hsGenerar(){
  const caja = document.getElementById('hs'); if (!caja) return;
  const yo = ++hsVa, resp = (r1.resp.d0 || []).slice(0, 8), R = hsReto1();
  caja.innerHTML = `<div class="hs-nace"><i></i><span>Escribiendo tus 3 contenidos…</span></div>`;
  let datos = null;
  try {
    const ctl = new AbortController(); const reloj = setTimeout(() => ctl.abort(), 200000);
    const r = await fetch(HS_IA_URL, {method:'POST', signal: ctl.signal, headers:{'Content-Type':'application/json', 'X-Salvaje-Token':'salvaje-eshq'},
      body: JSON.stringify({respuestas: resp, interna: (R.resp || {}).negocio || [], nombre: typeof pgNombre === 'function' ? pgNombre() : ''})});
    clearTimeout(reloj);
    const j = await r.json();
    if (r.ok && !j.error && (j.cine || []).length === 24) datos = j;
  } catch(e){}
  if (yo !== hsVa) return;
  // sus respuestas ya están guardadas aparte; un fallo nunca borra lo generado antes
  if (datos){ r1.historia = {...(r1.historia || {}), datos, fecha: Date.now(), tab: 'cine'}; r1g(); }
  const box = document.getElementById('hs'); if (!box) return;
  if (!datos){
    if (r1.historia && r1.historia.datos){ box.innerHTML = hsResultado(r1.historia.datos); box.insertAdjacentHTML('beforeend', '<p class="hs-aviso">No se ha podido conectar con la IA. Sigues viendo tu versión anterior.</p>'); }
    else box.innerHTML = `<div class="hs-nace error"><span>No se ha podido conectar con la IA. Tus respuestas siguen guardadas.</span><button class="hs-otra" data-hs="genera">Volver a intentarlo</button></div>`;
    return;
  }
  box.innerHTML = hsResultado(datos);
  box.querySelector('.hs').classList.add('nace');
  setTimeout(() => r1Desliza(box.querySelector('.hs'), 'start'), 200);
}

function hsRepinta(){
  const box = document.getElementById('hs'); if (!box || !r1.historia || !r1.historia.datos) return;
  box.innerHTML = hsResultado(r1.historia.datos);
}

document.addEventListener('click', e => {
  const b = e.target.closest('#hs [data-hs]'); if (!b) return;
  const a = b.dataset.hs, d = (r1.historia || {}).datos;
  if (a === 'genera') return hsGenerar();
  if (a === 'play') return hsPlay(b.dataset.c, b);
  if (!d) return;
  if (a === 'tab'){ r1.historia.tab = b.dataset.k; r1g(); return hsRepinta(); }
  if (a === 'cancion'){ r1.historia.cancion = b.dataset.c; r1g(); return hsRepinta(); }
  if (a === 'copia') return hsCopiar(hsTextoDe(b.dataset.que, d), b);
});
