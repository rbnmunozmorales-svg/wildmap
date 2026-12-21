/* =========================================================
   EL RITUAL SALVAJE · paso 1 del reto 1, de una sentada
   El Arca: cuestionario de la identidad que muere y el papel que se quema.
   El Desierto: se compromete con 3 no negociables y ve su semana (7 retos).
   El Alba: cuestionario de la identidad nueva y su pergamino.
   Los cuestionarios (arca y alba) están en CUESTIONARIOS (reto1.js).
   Se guarda en r1.rit, dentro del progreso del reto 1.
   ========================================================= */

const RIT_IDS = ['arca', 'alba'];
const ritPaso = id => RIT_IDS.includes(id) ? 'identidad' : id;
const rit = () => (r1.rit = r1.rit || {});

// EL CÓDIGO DEL DESIERTO y sus 7 días: textos literales de reto-1/ritual-contenido.json
const RIT_PREGUNTA = '¿Por qué identidad decido votar hoy?';
const RIT_IDEA = 'No vas a ganar confianza pensando diferente. Vas a ganar confianza comprobando que haces lo que dices.';
const RIT_NN = [
  {c:'Despertar', d:'A la hora prometida. Sin negociar con el despertador.', ej:'A las 6:30'},
  {c:'Entrenar', d:'Cuando está previsto o tú decides entrenar. No cuando apetece.', ej:'Lunes, miércoles y viernes a las 7:00'},
  {c:'Crear', d:'Publicar o crear cuando te has comprometido. Aunque no esté perfecto.', ej:'Una historia diaria con lo que aprendo'}
];
const RIT_PROMESA = {c:'Promesa del día', d:'Cada mañana escribes una promesa concreta y por la noche la compruebas.'};
const RIT_REGLA = 'Cero compensaciones. Si hoy no cumples algo, no haces el doble mañana para sentirte mejor. Lo registras, entiendes qué ocurrió y vuelves al Código. La identidad se construye con integridad, no con castigo.';
const RIT_PIEDRAS = 'Cada noche pones una piedra física en un recipiente, solo si puedes responder sí: «Hoy hice algo que mi antigua versión habría negociado». No representa ser perfecto. Representa una prueba de integridad.';
const RIT_DIAS = [
  ['I', 'Energía', 'Elimina', 'Lista de energía.', '¿Dónde he entregado hoy mi energía sin elegirlo?'],
  ['II', 'Cuerpo', 'Gobierna', 'Entrena tu mente con ducha o baño de agua fría. Elige el tiempo antes de entrar: 30 segundos, 60 segundos o 90 segundos.', '¿En qué momento mi cuerpo me pidió parar y quién decidió finalmente?'],
  ['III', 'Silencio', 'Persiste', 'Elige una distancia para correr y cúmplela. Si no puedes correr, camina. La prueba no es la velocidad, es terminar lo que empiezas.\n\nHazlo sin música, sin podcast ni distracciones.', '¿Qué conversación aparece en mi cabeza cuando algo empieza a costar?'],
  ['IV', 'Vacío', 'Domina el impulso', 'Ayuno de +24 horas y cero contenido corto como reels.\n\nSi estás embarazada, tienes diabetes, antecedentes de trastornos alimentarios o cualquier contraindicación médica, haz solo el ayuno de redes, azúcar, compras o estímulos superfluos.', '¿Qué intento llenar constantemente para evitar sentir el vacío?'],
  ['V', 'Exposición', 'Atraviesa el miedo', 'Haz algo que tu antigua identidad evita por miedo al juicio, con una incomodidad de 6 o 7 sobre 10: publicar algo imperfecto, habla a cámara y cuenta una anécdota, una llamada difícil, poner un límite, subir un precio.\n\nPuedes contar tu experiencia en el Intensivo Salvaje en una historia de Instagram (etiquétame si lo haces, @emprendimientosalvaje).', '¿Qué pensaba que iba a ocurrir y qué ocurrió realmente?'],
  ['VI', 'Diseño', 'Elige tu vida', 'Diseña tu día perfecto preferido, desde que abres los ojos hasta que los cierras. Después elige 3 cambios que empiezas ya.', '¿Qué parte de este día puedo empezar a vivir ya, sin más dinero, éxito ni permiso?'],
  ['VII', 'Conexión', 'Demuestra quién eres', 'Empieza con un paseo al amanecer. Después, cumple absolutamente todo lo prometido.', 'Durante estos siete días, ¿qué pruebas he obtenido de que ya no soy la misma persona?']
];
const RIT_RETOS = RIT_DIAS.map(d => [d[1], d[3]]);   // compatibilidad
// las caras de la identidad que muere, en el papel que se copia a mano y se quema
// los recuerdos (pregunta 1) se quedan en el Arca: el trigo no se quema
const RIT_PAPEL = [[9,'La versión que termina hoy'], [1,'Quién he sido'], [2,'Lo que hago por miedo'], [3,'Lo que creo'], [4,'Lo que tolero'], [5,'Lo que aplazo'], [6,'Cómo me hablo'], [8,'Lo que ya no me acompaña']];
const RIT_ETAPAS = [{t:'El Arca', l:'Triticum in horreum'}, {t:'El Desierto', l:'Sibilus tenuis'}, {t:'El Alba', l:'Et facta est lux'}];

/* ---------- estado ---------- */
const ritQuemado = () => !!rit().quemado;
const ritDesierto = () => !!rit().inicio;                    // ya se ha comprometido
function ritEtapa(){
  if (!r1.qhecho.arca) return 'arca';
  if (!ritQuemado()) return 'papel';
  if (!ritDesierto()) return 'desierto';
  return 'alba';
}
const ritPre = () => '';
let ritVer = null;                     // etapa ya hecha que está mirando de nuevo (arca o desierto)
const ritCorta = iso => new Date(iso + 'T12:00').toLocaleDateString('es-ES', {weekday:'short', day:'numeric'}).replace(/\./g, '');

/* ---------- pintar ---------- */
function ritTira(){
  const e = ritEtapa(), i = e === 'arca' || e === 'papel' ? 0 : e === 'desierto' ? 1 : 2, fin = r1Hecho('identidad');
  return `<div class="rt-tira">${RIT_ETAPAS.map((x, j) => {
      const est = fin || j < i ? 'hecho' : j === i ? 'ahora' : 'cerrado';
      const v = ['arca', 'desierto', 'alba'][j], mira = ritVer ? ritVer === v : j === i;
      return `<button class="rt-et ${est} ${mira ? 'mira' : ''}" data-r1="rt-ver" data-v="${v}" ${est === 'cerrado' ? 'disabled' : ''}><i>${est === 'hecho' ? R1_OK : j + 1}</i><b>${x.t}</b><small>${x.l}</small></button>`; }).join('<span class="rt-et-linea"></span>')}</div>`;
}
function ritHTML(){ return `<div id="rt">${ritTira()}<div id="rt-etapa">${ritEtapaHTML()}</div></div>`; }
function ritEtapaHTML(){
  if (ritVer === 'arca') return cqHTML('arca');              // sus respuestas del Arca, para releerlas o editarlas
  if (ritVer === 'desierto') return ritDesiertoHTML();
  const e = ritEtapa();
  if (e === 'arca') return r1.qabre.arca ? cqHTML('arca') : cqBoton('arca');
  if (e === 'papel') return ritPapelHTML();
  if (e === 'desierto') return ritDesiertoHTML();
  return r1.qabre.alba ? cqHTML('alba') : cqBoton('alba');
}
function ritPintar(){                   // vuelve a pintar el ritual con un fundido
  const rt = document.getElementById('rt'); if (!rt) return;
  rt.classList.add('sale');
  setTimeout(() => {
    rt.outerHTML = ritHTML();
    const n = document.getElementById('rt'); n.classList.add('entra');
    if (document.getElementById('cq')) cqMontar(document.getElementById('cq').dataset.cq, false);
    r1PintaPie('identidad');
    setTimeout(() => r1Desliza(n.querySelector('#rt-etapa'), 'start'), 150);
  }, 450);
}

/* ---------- El Arca: el papel que se quema ---------- */
function ritTrasArca(){ ritVer = null; setTimeout(ritPintar, 700); }
function ritPapelHTML(){
  const R = r1.resp.arca || [];
  return `<div class="rt-papel">
    <div class="rt-hoja" id="rt-hoja">${RIT_PAPEL.map(([k, t]) => (R[k] || '').trim() ? `<div class="rt-hoja-it"><span>${t}</span><p>${cqEsc(R[k].trim())}</p></div>` : '').join('')}
      <p class="rt-hoja-fin">«Gracias por haberme protegido. Ya no necesito que conduzcas mi vida.»</p></div>
    <p class="rt-txt">Cópialo a mano en un papel, busca un lugar tranquilo y quémalo con intención.</p>
    <button class="btn btn-gold rt-quemar" data-r1="rt-quemar">Ya lo he escrito y está listo para quemar</button>
  </div>`;
}
function ritQuemar(){
  const hoja = document.getElementById('rt-hoja'); if (!hoja || hoja.classList.contains('arde')) return;
  document.querySelector('#rt .rt-quemar').disabled = true;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!quieto){
    hoja.classList.add('arde');
    const b = hoja.getBoundingClientRect();
    for (let i = 0; i < 34; i++){                   // brasas que suben
      const e = document.createElement('i'); e.className = 'rt-brasa';
      e.style.left = (Math.random()*100) + '%'; e.style.top = (40 + Math.random()*60) + '%';
      e.style.setProperty('--x', ((Math.random() - .5) * 120).toFixed(0) + 'px');
      e.style.setProperty('--y', (-(b.height*.6 + Math.random()*160)).toFixed(0) + 'px');
      e.style.animationDelay = (Math.random()*1.6).toFixed(2) + 's';
      hoja.appendChild(e);
    }
  }
  rit().quemado = Date.now(); r1g();
  setTimeout(ritPintar, quieto ? 200 : 3200);
}

/* ---------- El Desierto: el Código y sus 7 días, empieza mañana ---------- */
let ritAbierto = null;                    // el día desplegado en la lista
function ritDesiertoHTML(){
  const nn = rit().nnBorrador || rit().nn || ['', '', ''], ini = rit().inicio || r1Mas(r1Hoy(), 1);
  return `<div class="rt-nn">
    <span class="rt-eti">El Código del Desierto</span>
    <p class="rt-voto-q">${RIT_PREGUNTA}</p>
    <p class="rt-txt">${RIT_IDEA}</p>
    <ol class="rt-codigo">${RIT_NN.map((q, i) => `<li><b>${q.c}</b><span>${q.d}</span>
        <input class="rt-nn-in" data-i="${i}" placeholder="${q.ej}" value="${cqEsc(nn[i] || '').replace(/"/g, '&quot;')}"></li>`).join('')}
      <li><b>${RIT_PROMESA.c}</b><span>${RIT_PROMESA.d}</span></li></ol>
    <p class="rt-regla">${RIT_REGLA}</p>
    <span class="rt-eti rt-eti-sem">Tus 7 días</span>
    <ol class="rt-dias7">${RIT_DIAS.map(([r, nom, verbo, reto, noche], i) => `<li class="${ritAbierto === i ? 'abierto' : ''}">
        <button class="rt-d-cab" data-r1="rt-dia" data-v="${i}"><i>${r}</i><b>${nom}</b><small>${verbo}</small><em>${ritCorta(r1Mas(ini, i))}</em></button>
        <div class="rt-d-cuerpo"><div><p>${cqEsc(reto).replace(/\n\n/g, '</p><p>')}</p><p class="rt-noche"><span>Por la noche</span>${noche}</p></div></div></li>`).join('')}</ol>
    <p class="rt-piedras">${RIT_PIEDRAS}</p>
    <div class="rt-botones">
      <button class="btn btn-gold" data-r1="rt-entrar" ${ritNNValidos(nn) ? '' : 'disabled'}>${ritDesierto() ? 'Guardar' : 'Me comprometo'}</button>
      <button class="btn btn-linea" data-r1="rt-mapa">Descargar el Mapa del Desierto</button>
    </div>
  </div>`;
}
// el Mapa del Desierto: una página limpia para imprimir o guardar en PDF, con todo lo de la semana
function ritMapa(){
  const nn = (rit().nnBorrador || rit().nn || []).map(x => (x || '').trim()), ini = rit().inicio || r1Mas(r1Hoy(), 1);
  const w = window.open('', '_blank'); if (!w) return;
  w.document.write(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>El Mapa del Desierto</title>
  <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;500;600&family=Cormorant+Garamond:ital,wght@0,500;1,500&display=swap" rel="stylesheet">
  <style>body{font-family:Poppins,sans-serif;font-weight:300;color:#1d1b18;max-width:720px;margin:40px auto;padding:0 24px;line-height:1.6}
  h1{font-family:'Cormorant Garamond',serif;font-weight:500;font-size:40px;margin:0}.eti{font-size:10px;font-weight:600;letter-spacing:.28em;text-transform:uppercase;color:#a07a24}
  .q{font-family:'Cormorant Garamond',serif;font-style:italic;font-size:22px;margin:6px 0 0}h2{font-size:13px;font-weight:600;letter-spacing:.2em;text-transform:uppercase;color:#a07a24;margin:34px 0 8px}
  li{margin-bottom:8px}.dia{break-inside:avoid;border-top:1px solid #e8e1d2;padding:16px 0}.dia b{font-weight:600}.dia small{color:#8a857b}
  .noche{font-style:italic;color:#5d584f}.piedras{display:flex;gap:14px;margin-top:10px}.piedras span{width:26px;height:26px;border-radius:50%;border:1px solid #c9b88f}
  @media print{body{margin:0 auto}}</style></head><body>
  <span class="eti">El Ritual Salvaje · II</span><h1>El Mapa del Desierto</h1><p class="q">${RIT_PREGUNTA}</p><p>${RIT_IDEA}</p>
  <h2>El Código</h2><ol>${RIT_NN.map((q, i) => `<li><b>${q.c}:</b> ${cqEsc(nn[i] || '')}</li>`).join('')}<li><b>${RIT_PROMESA.c}:</b> ${RIT_PROMESA.d}</li></ol><p><i>${RIT_REGLA}</i></p>
  <h2>Los 7 días</h2>${RIT_DIAS.map(([r, nom, verbo, reto, noche], i) => `<div class="dia"><b>${r} · ${nom}</b> <small>· ${verbo} · ${ritCorta(r1Mas(ini, i))}</small><p>${cqEsc(reto).replace(/\n\n/g, '</p><p>')}</p><p class="noche">Por la noche: ${noche}</p></div>`).join('')}
  <h2>Las 7 piedras</h2><p>${RIT_PIEDRAS}</p><div class="piedras">${'<span></span>'.repeat(7)}</div>
  <script>setTimeout(() => print(), 600)<\/script></body></html>`);
  w.document.close();
}
const ritNNValidos = nn => /\d/.test(nn[0] || '') && (nn[1] || '').trim().length > 3 && (nn[2] || '').trim().length > 3;
function ritEntrar(){
  const nn = (rit().nnBorrador || rit().nn || []).map(x => (x || '').trim());
  if (!ritNNValidos(nn)) return;
  rit().nn = nn; delete rit().nnBorrador;
  if (!ritDesierto()){
    rit().inicio = r1Mas(r1Hoy(), 1);         // el Desierto empieza mañana
    r1.qabre.alba = true;                      // y sigue sin parar: el Alba se abre ya
  }
  ritVer = null; r1g(); ritPintar();
}

/* ---------- pie del paso ---------- */
function ritPie(){
  if (!r1Hecho('identidad')) return '';
  return r1.qabre.alba && r1.qhecho.alba ? `<button class="btn btn-gold r1-sigue" data-r1="sigue">${r1EsElUltimo('identidad') ? 'Terminar reto' : 'Continuar reto'}</button>` : `<span class="r1-esc-ok">${R1_OK} Completado</span>`;
}

/* ---------- acciones ---------- */
function ritAccion(a, b){
  if (a === 'rt-quemar') return ritQuemar();
  if (a === 'rt-entrar') return ritEntrar();
  if (a === 'rt-mapa') return ritMapa();
  if (a === 'rt-dia'){                             // despliega o pliega un día
    const i = +b.dataset.v; ritAbierto = ritAbierto === i ? null : i;
    document.querySelectorAll('#rt .rt-dias7 > li').forEach((li, j) => li.classList.toggle('abierto', j === ritAbierto));
    return;
  }
  if (a === 'rt-ver'){                             // toca una etapa de la tira
    const v = b && b.dataset.v, actual = ritEtapa() === 'alba' ? 'alba' : null;
    const nuevo = (v === 'arca' && r1.qhecho.arca) || (v === 'desierto' && ritDesierto()) ? v : null;
    if (nuevo === ritVer || (!nuevo && !ritVer) || (v === actual && !ritVer)) return;
    if (nuevo === 'arca') r1.qabre.arca = true;
    ritVer = nuevo; return ritPintar();
  }
}
// la flecha de volver del cuestionario: si estaba releyendo el Arca, vuelve a donde iba
function ritVolver(id){
  if (!RIT_IDS.includes(id)) return false;
  if (ritVer){ ritVer = null; ritPintar(); return true; }
  return false;
}
document.addEventListener('input', ev => {
  const t = ev.target; if (!t.classList || !t.classList.contains('rt-nn-in')) return;
  r1Usar(typeof retoAbierto !== 'undefined' ? retoAbierto : 0);
  const nn = rit().nnBorrador = (rit().nnBorrador || rit().nn || ['', '', '']).slice();
  nn[+t.dataset.i] = t.value; r1g();
  const bt = document.querySelector('#rt [data-r1="rt-entrar"]'); if (bt) bt.disabled = !ritNNValidos(nn);
});
