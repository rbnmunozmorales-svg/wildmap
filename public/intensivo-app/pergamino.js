/* =========================================================================
   EL PERGAMINO DE IDENTIDAD
   Al terminar el cuestionario de identidad: ceremonia, el pergamino se
   desenrolla bajo una lluvia de polvo de oro y se puede descargar en PDF.
   El texto lo escribe la IA con las respuestas de cada persona (en WildMap).
   En el simulador, sin conexión a la IA, se usa un texto de ejemplo.
   ========================================================================= */

// La IA vive en WildMap: el navegador solo manda las respuestas y el prompt
// está en el servidor (src/app/api/intensivo/pergamino/route.ts).
// En pruebas locales se puede apuntar a otro sitio con ?ia=http://localhost:3077
const PG_IA_URL = location.origin + '/api/intensivo/pergamino';

const PG_EJEMPLO = 'Hoy dejo de esperar el momento perfecto. Durante años guardé mi luz para un día que nunca llegaba, y llamé prudencia a lo que era miedo. Ya no. Lo que sé no está hecho para esconderse, está hecho para entregarse. Hablo con verdad aunque incomode, decido antes de tener certezas y cumplo lo que me prometo, también el día que nadie me mira. Cuando aparezca la voz pequeña, la reconoceré, la miraré de frente y volveré a elegirme. No necesito convertirme en nadie. Siempre lo he sido. Hoy, simplemente, dejo de apagarlo.';

const pgNombre = () => (document.querySelector('.cab-cursos .nombre')?.textContent || '').trim();
const pgMayus = s => s ? s[0].toUpperCase() + s.slice(1) : s;

// El Ritual Salvaje: el pergamino es el de la identidad nueva (el Alba), con lo que trae
// del Desierto. La IA recibe también el Arca, solo como contexto: lo que murió no se escribe.
const pgRitual = id => id === 'alba' && typeof ritEtapa === 'function';
function pgCuerpo(resp, id){
  if (!pgRitual(id)) return {respuestas: resp, nombre: pgNombre()};
  // respuestas: lo que la IA ya entiende hoy; ritual: todo el contexto para cuando WildMap lo use
  return {respuestas: resp, ritual: {arca: r1.resp.arca || [], alba: resp, noNegociables: rit().nn || []}, nombre: pgNombre()};
}
// del ritual, todo menos el decreto sale tal cual de sus respuestas del Alba
const pgDelRitual = resp => ({
  soy: pgMayus((resp[0] || '').trim().replace(/^["«“']+|["»”']+$/g, '').replace(/^yo soy[:,]?\s*/i, '')),   // la etiqueta ya dice «Yo soy»
  secciones: [['YO CREO', pgLista(resp[1], 3)], ['YO NO NEGOCIO', pgLista(resp[2], 3)], ['YO HAGO', pgLista(resp[3], 3)], ['YO YA NO', pgLista(resp[4], 3)]],
  prueba: (resp[10] || '').trim(), ritual: true});
// el decreto del ritual es corto, 3 o 4 líneas: frases enteras hasta unos 320 caracteres
const pgCorto = t => { let o = ''; for (const f of (t || '').match(/[^.!?]+[.!?]+/g) || [t]){ if (o && (o + f).length > 320) break; o += f; } return o.trim(); };
const pgLista = (t, n) => (t || '').split(/\n+|(?<=[.;!?])\s+/).map(s => s.replace(/^[-•*\d.)\s]+/, '').replace(/[.;]+$/, '').trim()).filter(Boolean).slice(0, n).map(pgMayus);

async function pgTexto(resp, id){
  try {
    const ctl = new AbortController(); const reloj = setTimeout(() => ctl.abort(), 45000);
    const r = await fetch(PG_IA_URL, {method:'POST', signal: ctl.signal, headers:{'Content-Type':'application/json', 'X-Salvaje-Token':'salvaje-eshq'}, body: JSON.stringify(pgCuerpo(resp, id))});
    clearTimeout(reloj);
    const j = await r.json();
    if (r.ok && j.manifiesto) return pgRitual(id)    // del ritual: lo que la IA no trae sale de sus propias palabras
      ? {...pgDelRitual(resp), manifiesto: pgCorto(j.manifiesto), ia: true} : {...j, ia: true};
  } catch(e){}
  // sin conexión con la IA: texto de ejemplo + sus mantras y su palabra, ordenados
  if (pgRitual(id)) return {...pgDelRitual(resp), manifiesto: pgCorto(PG_EJEMPLO), ia: false};
  const mantras = (resp[8] || '').split(/\n+|(?<=[.;!?])\s+/).map(s => s.replace(/^[-•*\d.)\s]+/, '').replace(/[.;]+$/, '').trim()).filter(Boolean).slice(0, 3).map(pgMayus);
  const palabra = (resp[10] || '').trim().replace(/^["«“']+|["»”'.]+$/g, '');
  return {manifiesto: PG_EJEMPLO, mantras, palabra, ia: false};
}

/* ---------- datos (papel y sello en datos, para que el PDF funcione también abriendo el archivo) ---------- */
let pgDatos = null;
function pgCargarDatos(){
  if (pgDatos) return pgDatos;
  pgDatos = new Promise(res => {
    if (window.PERGAMINO_DATOS) return res(window.PERGAMINO_DATOS);
    const s = document.createElement('script'); s.src = 'assets/cursos/pergamino-datos.js?v=1';
    s.onload = () => res(window.PERGAMINO_DATOS); s.onerror = () => res(null);
    document.head.appendChild(s);
  });
  return pgDatos;
}
const pgImg = src => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });

/* ---------- dibujar el pergamino en un lienzo A4 ---------- */
const PG_W = 1240, PG_H = 1754, PG_TINTA = '#3a2612', PG_SEPIA = '#7a5526';
const PG_F = '"Cormorant Garamond", "Iowan Old Style", Georgia, serif';

function pgEspaciado(ctx, txt, x, y, sep){        // texto con espaciado entre letras, centrado en x
  const anchos = [...txt].map(c => ctx.measureText(c).width);
  let cx = x - (anchos.reduce((a,b) => a+b, 0) + sep*(anchos.length-1)) / 2;
  const al = ctx.textAlign; ctx.textAlign = 'left';
  [...txt].forEach((c,i) => { ctx.fillText(c, cx, y); cx += anchos[i] + sep; });
  ctx.textAlign = al;
}
function pgLineas(ctx, txt, ancho){
  const out = []; let l = '';
  txt.split(/\s+/).forEach(w => { const t = l ? l + ' ' + w : w; if (ctx.measureText(t).width > ancho && l){ out.push(l); l = w; } else l = t; });
  if (l) out.push(l); return out;
}
function pgAdorno(ctx, y, ancho){                // línea fina con un rombo en el centro
  const x = PG_W/2; ctx.save(); ctx.strokeStyle = 'rgba(122,85,38,.55)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(x - ancho/2, y); ctx.lineTo(x - 18, y); ctx.moveTo(x + 18, y); ctx.lineTo(x + ancho/2, y); ctx.stroke();
  ctx.fillStyle = 'rgba(122,85,38,.75)'; ctx.beginPath(); ctx.moveTo(x, y-8); ctx.lineTo(x+8, y); ctx.lineTo(x, y+8); ctx.lineTo(x-8, y); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function pgOroTinta(ctx, y0, y1){
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, '#6b4513'); g.addColorStop(.5, '#a8741f'); g.addColorStop(1, '#5a3a10'); return g;
}

async function pgDibujar(cv, t){
  const D = await pgCargarDatos();
  const [papel, sello] = D ? await Promise.all([pgImg(D.papel), pgImg(D.sello)]) : [null, null];
  try { await Promise.all([`500 40px "Cormorant Garamond"`, `italic 500 40px "Cormorant Garamond"`, `600 40px "Cormorant Garamond"`].map(f => document.fonts.load(f))); } catch(e){}
  cv.width = PG_W; cv.height = PG_H;
  const ctx = cv.getContext('2d');
  if (papel) ctx.drawImage(papel, 0, 0, PG_W, PG_H); else { ctx.fillStyle = '#efe2c4'; ctx.fillRect(0, 0, PG_W, PG_H); }

  // marco doble
  ctx.strokeStyle = 'rgba(110,72,28,.42)'; ctx.lineWidth = 2; ctx.strokeRect(66, 66, PG_W-132, PG_H-132);
  ctx.lineWidth = 1; ctx.strokeRect(80, 80, PG_W-160, PG_H-160);
  [[80,80],[PG_W-80,80],[80,PG_H-80],[PG_W-80,PG_H-80]].forEach(([x,y]) => {
    ctx.fillStyle = 'rgba(122,85,38,.7)'; ctx.beginPath(); ctx.moveTo(x, y-9); ctx.lineTo(x+9, y); ctx.lineTo(x, y+9); ctx.lineTo(x-9, y); ctx.closePath(); ctx.fill();
  });

  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  // cabecera
  ctx.fillStyle = PG_SEPIA; ctx.font = `600 22px ${PG_F}`; pgEspaciado(ctx, t.ritual ? 'EL RITUAL SALVAJE' : 'INTENSIVO SALVAJE', PG_W/2, 175, 9);
  pgAdorno(ctx, 210, 300);
  const nombre = pgNombre();
  ctx.font = `600 25px ${PG_F}`; ctx.fillStyle = PG_SEPIA; pgEspaciado(ctx, nombre ? 'DECRETO DE IDENTIDAD DE' : 'DECRETO DE IDENTIDAD', PG_W/2, 300, 6);
  let y = 300;
  if (nombre){ ctx.font = `italic 500 104px ${PG_F}`; ctx.fillStyle = pgOroTinta(ctx, 320, 410); ctx.fillText(nombre, PG_W/2, 400); y = 400; }
  pgAdorno(ctx, y + 52, 180);

  // cuerpo: se mide primero sin dibujar y se baja el tamaño hasta que todo cabe por encima del sello
  const limite = 1395, top = y + 120, ANCHO = 900;
  const cuerpo = (s, dibuja) => {
    const fM = Math.round(36*s), lhM = Math.round(fM*1.5), fT = Math.round(31*s), lhT = Math.round(fT*1.4);
    const txt = (l, x, yy) => { if (dibuja) ctx.fillText(l, x, yy); };
    let y = top;
    ctx.font = `500 ${fM}px ${PG_F}`; ctx.fillStyle = PG_TINTA;
    pgLineas(ctx, t.manifiesto, ANCHO).forEach(l => { txt(l, PG_W/2, y + fM); y += lhM; });
    const titulo = (tt, sep = true) => { y += (sep ? 46 : 34)*s; if (dibuja && sep) pgAdorno(ctx, y, 90); y += (sep ? 26*s + 30 : 0); ctx.font = `600 ${Math.round(21*s)}px ${PG_F}`; ctx.fillStyle = PG_SEPIA; if (dibuja) pgEspaciado(ctx, tt, PG_W/2, y, 6); y += 18*s; };
    const lineas = (texto, f) => { ctx.font = `italic 500 ${f}px ${PG_F}`; ctx.fillStyle = PG_TINTA; pgLineas(ctx, texto, ANCHO - 80).forEach(l => { y += Math.round(f*1.4); txt(l, PG_W/2, y); }); };
    if (t.ritual){
      if (t.soy){                         // YO SOY, la frase grande en oro
        titulo('YO SOY');
        const f = Math.round((t.soy.length > 60 ? 38 : 46)*s);
        ctx.font = `italic 600 ${f}px ${PG_F}`;
        pgLineas(ctx, t.soy, ANCHO - 60).forEach(l => { y += Math.round(f*1.3); ctx.fillStyle = pgOroTinta(ctx, y - f, y); txt(l, PG_W/2, y); });
      }
      (t.secciones || []).filter(([, L]) => L.length).forEach(([tt, L], i) => { if (i) y += 22*s; titulo(tt, i === 0); L.forEach(m => { lineas(m, fT); y += 6*s; }); });
      if (t.prueba){ titulo('MI PRIMERA PRUEBA ES'); lineas(t.prueba, fT); }
      y += 90*s; ctx.font = `italic 600 ${Math.round(52*s)}px ${PG_F}`; ctx.fillStyle = pgOroTinta(ctx, y - 52*s, y); txt('Está hecho.', PG_W/2, y);
      return y;
    }
    // el pergamino antiguo (sin ritual): mantras y palabra
    if ((t.mantras || []).length){ titulo('MIS MANTRAS'); t.mantras.forEach(m => { lineas(m, fT); y += 14*s; }); }
    if (t.palabra){
      y += 72*s;
      ctx.font = `600 ${Math.round(21*s)}px ${PG_F}`; ctx.fillStyle = PG_SEPIA; if (dibuja) pgEspaciado(ctx, 'MI PALABRA', PG_W/2, y, 6);
      let fP = Math.round((t.palabra.length > 22 ? 50 : 70)*s);
      ctx.font = `600 ${fP}px ${PG_F}`;
      while (ctx.measureText(t.palabra.toUpperCase()).width + t.palabra.length*8 > ANCHO && fP > 26){ fP -= 2; ctx.font = `600 ${fP}px ${PG_F}`; }
      y += fP + 26*s; ctx.fillStyle = pgOroTinta(ctx, y - fP, y); if (dibuja) pgEspaciado(ctx, t.palabra.toUpperCase(), PG_W/2, y, Math.round(8*s));
    }
    return y;
  };
  let s = t.ritual ? 1.45 : 1.1;      // empieza grande y baja hasta que todo cabe
  while (s > .5 && cuerpo(s, false) > limite) s -= .02;
  cuerpo(s, true);

  // pie: fecha, sello y firma
  const fecha = new Date(t.fecha || Date.now()).toLocaleDateString('es-ES', {day:'numeric', month:'long', year:'numeric'});
  ctx.strokeStyle = 'rgba(110,72,28,.45)'; ctx.lineWidth = 1.4;
  [[300, fecha, 'Fecha'], [PG_W-300, '', 'Firma']].forEach(([x, v, et]) => {
    ctx.beginPath(); ctx.moveTo(x-140, 1580); ctx.lineTo(x+140, 1580); ctx.stroke();
    if (v){ ctx.font = `italic 500 30px ${PG_F}`; ctx.fillStyle = PG_TINTA; ctx.fillText(v, x, 1566); }
    ctx.font = `600 18px ${PG_F}`; ctx.fillStyle = PG_SEPIA; pgEspaciado(ctx, et.toUpperCase(), x, 1612, 5);
  });
  if (sello){
    const w = 236, h = w * sello.height / sello.width;
    ctx.save(); ctx.shadowColor = 'rgba(60,20,5,.35)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
    ctx.drawImage(sello, PG_W/2 - w/2, 1535 - h/2, w, h); ctx.restore();
  }
}

/* ---------- polvo de oro ---------- */
function pgPolvo(cv){
  const dpr = Math.min(2, devicePixelRatio || 1), ctx = cv.getContext('2d');
  let W, H; const ajusta = () => { W = cv.clientWidth; H = cv.clientHeight; cv.width = W*dpr; cv.height = H*dpr; ctx.setTransform(dpr,0,0,dpr,0,0); };
  ajusta(); addEventListener('resize', ajusta);
  const nuevo = (arriba) => ({x: Math.random()*W, y: arriba ? -10 - Math.random()*H*.6 : Math.random()*H*-1, v: .18 + Math.random()*.55,
    r: Math.random() < .86 ? .35 + Math.random()*.75 : 1 + Math.random()*.9, f: .6 + Math.random()*2.2, fase: Math.random()*6.3,
    amp: .2 + Math.random()*.6, tono: Math.random()});
  const N = Math.round(Math.min(620, W*H/1900)), P = Array.from({length: N}, () => nuevo(false));
  let vivo = true, apagar = 0, t0 = performance.now(), raf;
  const paso = (now) => {
    const t = (now - t0)/1000; ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    const g = apagar ? Math.max(0, 1 - (now - apagar)/2600) : Math.min(1, t/1.2);
    for (const p of P){
      p.y += p.v; p.x += Math.sin(t*p.f*.5 + p.fase)*p.amp*.35;
      if (p.y > H + 6){ if (vivo) Object.assign(p, nuevo(true)); else continue; }
      const brillo = .35 + .65*Math.abs(Math.sin(t*p.f + p.fase));
      const c = p.tono < .5 ? '255,226,160' : p.tono < .85 ? '249,203,133' : '255,246,214';
      ctx.fillStyle = `rgba(${c},${(brillo*g*.95).toFixed(3)})`;
      if (p.r < .8) ctx.fillRect(p.x, p.y, p.r*1.6, p.r*1.6);
      else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill(); }
    }
    if (apagar && g <= 0) return removeEventListener('resize', ajusta);
    raf = requestAnimationFrame(paso);
  };
  raf = requestAnimationFrame(paso);
  return {parar(){ vivo = false; apagar = performance.now(); }, cortar(){ cancelAnimationFrame(raf); removeEventListener('resize', ajusta); }};
}

/* ---------- la ceremonia ---------- */
let pgPolvoActual = null;
const pgEspera = ms => new Promise(r => setTimeout(r, ms));
const pgFirma = resp => JSON.stringify(resp);

async function pgAbrir(id, ceremonia){
  if (document.getElementById('pg')) return;
  const resp = (r1.resp[id] || []).slice();
  const base = pgRitual(id) ? [...resp, ...(rit().nn || [])] : resp;   // la firma cambia si cambia el Desierto
  r1.perg = r1.perg || {};
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ov = document.createElement('div'); ov.id = 'pg'; ov.className = 'pg';
  ov.innerHTML = `<canvas class="pg-polvo"></canvas>
    <button class="pg-x" aria-label="Cerrar"><svg width="16" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
    <div class="pg-nace"><span class="pg-nace-halo"></span><img src="assets/cursos/re0-oro.webp" alt=""><p>Tu nueva identidad está naciendo</p><small>Escribiendo tu decreto…</small></div>
    <div class="pg-escena">
      <div class="pg-rollo"><div class="pg-rodillo arriba"></div><div class="pg-papel"><canvas class="pg-lienzo"></canvas></div><div class="pg-rodillo abajo"></div></div>
      <div class="pg-acciones"><button class="pg-pdf"><svg width="13" viewBox="0 0 24 24"><path d="M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M5 19.5h14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Descargar en PDF</span></button><button class="pg-cerrar">Cerrar</button></div>
      <p class="pg-nota" hidden>No se ha podido conectar con la IA y ves un ejemplo. Tus respuestas siguen guardadas. <button class="pg-reintenta">Volver a intentarlo</button></p>
    </div>`;
  document.body.appendChild(ov); document.body.classList.add('pg-abierto');
  const cerrar = () => { ov.classList.add('sale'); pgPolvoActual?.parar(); setTimeout(() => { pgPolvoActual?.cortar(); pgPolvoActual = null; ov.remove(); document.body.classList.remove('pg-abierto'); }, 700); removeEventListener('keydown', esc); };
  const esc = e => { if (e.key === 'Escape') cerrar(); };
  addEventListener('keydown', esc);
  ov.querySelector('.pg-x').onclick = cerrar; ov.querySelector('.pg-cerrar').onclick = cerrar;
  requestAnimationFrame(() => ov.classList.add('ve'));

  // el texto: se genera una vez y se guarda; si cambian las respuestas, se escribe de nuevo
  let t = r1.perg[id];
  const nuevo = !t || t.firma !== pgFirma(base) || !t.ia;
  const listo = (async () => {
    if (nuevo){ t = {...(await pgTexto(resp, id)), firma: pgFirma(base), fecha: Date.now()}; r1.perg[id] = t; r1g(); }
    await pgDibujar(ov.querySelector('.pg-lienzo'), t);
  })();
  if (ceremonia || nuevo){ ov.classList.add('naciendo'); await Promise.all([listo, pgEspera(quieto ? 300 : 3200)]); ov.classList.remove('naciendo'); ov.classList.add('nacido'); await pgEspera(quieto ? 0 : 900); }
  else await listo;
  if (!document.body.contains(ov)) return;
  ov.querySelector('.pg-nota').hidden = !!t.ia;
  ov.querySelector('.pg-reintenta').onclick = () => { cerrar(); setTimeout(() => pgAbrir(id, true), 760); };
  ov.querySelector('.pg-pdf').onclick = e => pgPdf(ov.querySelector('.pg-lienzo'), e.currentTarget);
  pgDesenrollar(ov, quieto);
}

function pgDesenrollar(ov, quieto){
  const rollo = ov.querySelector('.pg-rollo'), papel = ov.querySelector('.pg-papel'), abajo = ov.querySelector('.pg-rodillo.abajo');
  ov.classList.add('rollo');
  const H = papel.offsetHeight, DUR = quieto ? 1 : 4200, ESPERA = quieto ? 0 : 650;
  if (!quieto) pgPolvoActual = pgPolvo(ov.querySelector('.pg-polvo'));
  const curva = u => u < .5 ? 4*u*u*u : 1 - Math.pow(-2*u + 2, 3)/2;     // suave al empezar y al terminar
  const pinta = a => { papel.style.clipPath = `inset(0 0 ${((1-a)*100).toFixed(3)}% 0)`; abajo.style.transform = `translateY(${(a*H - H).toFixed(2)}px)`; };
  pinta(0);
  let t0 = null;
  const paso = now => {
    if (t0 === null) t0 = now + ESPERA;
    const u = Math.max(0, Math.min(1, (now - t0)/DUR));
    pinta(curva(u));
    if (u < 1) return requestAnimationFrame(paso);
    ov.classList.add('abierto');
    setTimeout(() => pgPolvoActual?.parar(), 2600);
  };
  requestAnimationFrame(paso);
}

/* ---------- descarga en PDF ---------- */
let pgJsPdf = null;
function pgCargarJsPdf(){
  if (pgJsPdf) return pgJsPdf;
  pgJsPdf = new Promise(res => {
    if (window.jspdf) return res(window.jspdf);
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
    s.onload = () => res(window.jspdf || null); s.onerror = () => { pgJsPdf = null; res(null); };
    document.head.appendChild(s);
  });
  return pgJsPdf;
}
async function pgPdf(cv, boton){
  const et = boton.querySelector('span'), txt = et.textContent; et.textContent = 'Preparando…'; boton.disabled = true;
  const nombre = 'Decreto-de-identidad' + (pgNombre() ? '-' + pgNombre().replace(/\s+/g, '-') : '');
  try {
    const J = await pgCargarJsPdf();
    if (!J) throw 0;
    const doc = new J.jsPDF({unit: 'mm', format: 'a4', orientation: 'portrait'});
    doc.addImage(cv.toDataURL('image/jpeg', .93), 'JPEG', 0, 0, 210, 297);
    doc.save(nombre + '.pdf');
  } catch(e){                                    // sin conexión: se descarga como imagen
    const a = document.createElement('a'); a.download = nombre + '.png'; a.href = cv.toDataURL('image/png'); a.click();
  }
  et.textContent = txt; boton.disabled = false;
}
