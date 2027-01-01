/* =========================================================
   LOS RETOS · una sola página para los 4
   El mapa de las 3 fases arriba y, debajo, el vídeo del paso que toca.
   Reto 1: 3 vídeos, cada uno con su cuestionario debajo.
   Retos 2, 3 y 4: formación y aplicación.
   El reto 2 lleva en la aplicación el cuestionario de su historia (historia.js).
   ========================================================= */

const R1_INICIO = ['2026-12-30','2027-01-04','2027-01-13','2027-01-20'];   // el día del directo de cada semana
const r1Mas = (iso, d) => { const f = new Date(iso+'T12:00'); f.setDate(f.getDate()+d); return f.toISOString().slice(0,10); };
const R1_VIDEO_SIM = 6;   // segundos de la vista previa, en lugar del vídeo real

/* ---------- el contenido de cada reto ---------- */
// cuestionarios: las preguntas están pendientes de redactar
const r1Pendientes = n => Array.from({length:n}, (_,i) => `Pregunta ${i+1} · pendiente de redactar`);
const CUESTIONARIOS = {
  // EL RITUAL SALVAJE (paso 1): el Arca y el Alba son dos cuestionarios; el Desierto vive en ritual.js.
  // Las mismas 7 caras en los dos: lo que muere (Arca) y lo que nace (Alba). Las respuestas
  // del cuestionario antiguo («Identidad del Creador») siguen guardadas en r1.resp.identidad.
  // Textos literales de reto-1/ritual-contenido.json. **palabra** = dorada y en negrita.
  arca: {t:'El Arca', boton:'Abre el Arca', ico:'r1-identidad', efecto:'arca', preguntas:[
    'Guarda en el Arca **11 recuerdos** de este año y **agradece** haberlos vivido, porque los "buenos" los disfrutaste, los "malos" te han hecho más fuerte.',
    '¿Qué **versión de ti** ha construido tu vida actual, pero **ya no puede construir** la vida que quieres ahora?',
    '¿Qué sigues haciendo por **miedo**, por **aprobación** o por **costumbre**, aunque ya no lo necesites?',
    '¿Qué **crees** sobre ti o sobre lo que **mereces** que te mantiene donde estás?',
    '¿Qué estás **tolerando** en tu vida que tu próxima versión **jamás toleraría**?',
    '¿Qué **decisiones** llevas tiempo **aplazando**?',
    '¿Cómo **te hablas** el día que fallas? Escribe las palabras exactas que repites en tu mente.',
    '¿Qué te ha dado tu identidad actual y qué **precio** has pagado por conservarla?',
    '¿Qué partes de ti **ya no te acompañarán** a partir de ahora? Personas, hábitos, lugares, objetos, compromisos...',
    'Completa sin explicar: «La versión de mí que **termina hoy** es la que…»'
  ]},
  alba: {t:'El Alba', boton:'Declara quién eres', ico:'mascara', efecto:'mascara', preguntas:[
    {t:'¿**Quién eres** ahora? Una sola frase que empiece por «Yo soy…».', ecoDe:'arca', eco:1},
    {t:'¿Qué **3 creencias** eliges a partir de hoy?', ecoDe:'arca', eco:3},
    {t:'¿Qué **3 estándares** no negocias nunca más?', ecoDe:'arca', eco:4},
    {t:'¿Qué hace esta persona cada día, incluso cuando **nadie la observa**?', ecoDe:'arca', eco:2},
    {t:'¿Qué **3 cosas ya no haces** nunca más?', ecoDe:'arca', eco:8},
    {t:'Cuando aparezcan el miedo, el cansancio o las ganas de volver atrás, ¿cómo te hablas ahora, con **Ofensivo Amor**?', ecoDe:'arca', eco:6},
    {t:'Si ya fueras esta persona, ¿qué decisiones de las que aplazabas serían **obvias**?', ecoDe:'arca', eco:5},
    {t:'¿Qué **precio** exige tu nueva identidad que hasta ahora no habías querido pagar?', ecoDe:'arca', eco:7},
    '¿Cómo **viste** y cómo **se presenta** esta persona ante el mundo?',
    'Si 2027 ya estuviera vivido como deseas, ¿qué tendría que haber sido verdad sobre ti para que ese resultado fuera **inevitable**?',
    '¿Qué harás en las próximas 24 horas como **primera prueba** de que esto no fue solo un ejercicio escrito?'
  ]},
  negocio:   {t:'Fundamentos de marca', boton:'Construye los cimientos de tu marca', ico:'r1-marca-interna', efecto:'esencia', preguntas:[
    '¿Qué has vivido que hace que quieras ayudar a otros con esto? Cuenta el momento concreto y qué decidiste a partir de ahí.',
    'Tus valores se ven en lo que haces, no en lo que dices. ¿Qué 3 cosas harás siempre con tus clientes, aunque te cuesten tiempo o dinero? Por ejemplo: decir la verdad aunque incomode.',
    '¿A quién ayudas o te gustaría ayudar? Describe a esa persona y lo que le pasa, con las palabras que usaría ella. Si aún no lo sabes, especifica qué habilidad te gustaría dominar para enseñarla a otros mientras aprendes.',
    '¿Cómo queda esa persona después de trabajar contigo? Si aún no sabes a quién ayudas, ¿qué podrá conseguir o cómo vivirá una persona después de que tú le enseñes esa habilidad?',
    '¿Qué haces o puedes hacer tú que no hace nadie más en tu sector?',
    '¿Qué has vivido tú que nadie más en tu sector puede contar? Una experiencia, un error o un logro de tu propia historia.',
    '¿Contra qué luchas? Nombra una creencia o una forma de hacer las cosas en tu sector que rechazas.'
  ]},
  marca:     {t:'Brand book', boton:'Diseña cómo te ven y te escuchan', ico:'r1-marca-externa', efecto:'brandbook', preguntas:[
    'Si tu marca fuera una persona, ¿cómo hablaría? Describe su carácter y su energía en 3 palabras. Por ejemplo: directa, firme y cercana.',
    '¿Qué palabras usas siempre y cuáles no dirías jamás?',
    '¿Qué frase o mantra te representa y representará a tus seguidores?',
    '¿Qué tiene que sentir alguien en el primer segundo de ver tu contenido?',
    '¿Qué colores y qué estilo de imagen te representan, y cuáles no te pegan nada?',
    {t:'¿Qué tipografía representa tu marca? Elige una pareja.', tipos:[
      {n:'Firme y poderosa',        a:'Poppins Bold',       b:'Poppins Light', nota:'La de Emprendimiento Salvaje'},
      {n:'Clásica y elegante',      a:'Cormorant Garamond', b:'Montserrat'},
      {n:'Moderna e impactante',    a:'Bebas Neue',         b:'Inter'},
      {n:'Cálida y cercana',        a:'Playfair Display',   b:'Lato'},
      {n:'Editorial y sofisticada', a:'Instrument Serif',   b:'DM Sans'}]},
    '¿Qué estará siempre en lo que publiques y qué no aparecerá jamás? Por ejemplo: siempre hablo desde mi experiencia, nunca prometo resultados rápidos.'
  ]},
  // reto 2 · con esto la IA escribe su cine mudo, su carrusel y su vídeo a cámara (historia.js)
  historia:  {t:'Tu historia', boton:'Convierte tu historia en 3 contenidos', ico:'r1-identidad', efecto:'historia', preguntas:[
    '¿En qué año empezó lo más duro y qué pasó? Cuéntalo como si se lo contaras a un amigo.',
    '¿Qué vino después? Lo que te costó y cómo cambió tu día a día.',
    '¿Qué sentiste? Con palabras exactas: vergüenza, soledad, rabia, miedo…',
    '¿Qué decisión lo cambió todo? El momento en que dijiste basta.',
    '¿Qué hiciste después? Tres o cuatro acciones concretas que otra persona podría copiar.',
    '¿Qué has conseguido desde entonces? Logros reales, con cifras si las tienes.',
    '¿Qué logro cierra la herida del principio? Si aún no has llegado, cuéntanos en qué punto del camino estás hoy.',
    '¿Qué aprendiste y a quién quieres ayudar con ello?'
  ]}
};
// reto 2 · la aplicación no lleva vídeo: 7 días, cada uno con lo que hay que hacer (propuesta-reto-2-la-voz)
const R2_DIAS = [
  {t:'Educa tu Instagram y profesionaliza tu perfil', pasos:[
    ['Deja de seguir todas las cuentas que no te aportan','Y silencia las historias de las cuentas que vas a seguir pero tampoco suman.'],
    ['Crea una foto que represente tu marca y energía.','Una foto en la que salgas tú, con la cara visible y buena luz.'],
    ['Nombre y nombre de usuario','<b>Nombre:</b> pon tu nombre | más palabra clave.<br><b>Nombre de usuario:</b> tu nombre o el nombre de tu proyecto.<br>Por ejemplo, en nombre: <b>Rubén Salvaje | Vive de tu conocimiento</b>. En nombre de usuario: <b>Emprendimiento Salvaje</b>.'],
    ['Describe tu perfil','Un ejemplo: en la primera línea, cómo ayudas a las personas. En la segunda, una línea de credibilidad. En la tercera, una llamada a la acción (como verás en el Bonus 3). Pero esto es solo un ejemplo: piensa bien cómo transmitir lo que haces de forma atractiva y disruptiva para que la persona que llegue se quiera quedar.'],
    ['Pon los ajustes de tu Instagram de manera correcta','Haz clic en tu perfil. Después, arriba a la derecha, en las 3 rayitas. Luego ve a <b>Tipo de cuenta y herramientas</b> y arriba, en <b>Tipo de cuenta</b>, selecciona <b>Profesional</b>.']]},
  {t:'El vídeo Fijado de tu historia', txt:'Cuenta tu historia con una de las plantillas. Publícalo y fíjalo en tu perfil.',
   lista:['Mira el Bonus 1 para dominar tu StorySelling','Usa una estructura simple como las que te dejo aquí abajo','Si no sabes editar, mira antes el Extra 3'],
   descarga:{url:'assets/descargas/3-estructuras-storytelling-ee02b7ff441dbc81ee46.pdf', nombre:'3 estructuras de storytelling - Intensivo Salvaje.pdf', texto:'Descargar estructuras'}},
  {t:'Prueba social o testimonios', txt:'Crea un vídeo o un carrusel que muestre casos de éxito: lo que tus clientes han conseguido gracias a trabajar contigo. Si no tienes casos de éxito, cuenta una victoria profesional aplicando la metodología o el conocimiento que ahora enseñas. Usa tu creatividad para mostrarlo al mundo de la mejor manera posible.'},
  {t:'Reel que muestre tu servicio', txt:'Publica un vídeo que explique qué es exactamente lo que haces, de qué va tu formación. No expliques ni informes de lo que es: habla del problema que soluciona o del deseo que ayudas a conseguir.'},
  {t:'Vídeo de las dos perspectivas', txt:'Usa la plantilla que tienes aquí abajo para contar al mundo partes de tu historia que conecten y te den autoridad.',
   descarga:{pronto:true, texto:'Descargar plantilla'}},
  {t:'Vídeo de valor (MOFU)', txt:'Publica un vídeo en el que expliques una solución a un problema concreto que tiene tu avatar.'},
  {t:'Vídeo auténtico', txt:'Con lo que has aprendido de comunicación y de contenido de corto formato, crea un reel y publícalo.',
   nota:'No olvides ser la primera persona que le da a me gusta a tu propio contenido.'}
];
function r2DiasHTML(){
  const D = r1.dias = r1.dias || {}, abre = r1.diaAbre || (R2_DIAS.findIndex((d,i) => !D[i+1]) + 1 || 1);
  return `<p class="r2-regla">Hecho mejor que perfecto. Con el móvil, luz de ventana, menos de 60 segundos y subtítulos.</p>
  <div class="r2-dias">${R2_DIAS.map((d,i) => { const n = i+1, ok = !!D[n];
    return `<div class="r2-dia ${ok?'hecho':''} ${abre===n?'abierto':''}">
      <button class="r2-dia-cab" data-r1="dia-abre" data-v="${n}"><span class="r2-dia-n">${ok ? R1_OK : n}</span><span class="r2-dia-t"><small>Día ${n}</small>${d.t}</span><i class="r2-flecha"></i></button>
      <div class="r2-dia-cuerpo">${d.txt ? `<p>${d.txt}</p>` : ''}${d.pasos ? `<ol class="r2-pasos">${d.pasos.map(([t,x],k) => `<li><span>Paso ${k+1}</span><b>${t}</b><p>${x}</p></li>`).join('')}</ol>` : ''}${d.lista ? `<ul>${d.lista.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}${d.nota ? `<p class="r2-nota">${d.nota}</p>` : ''}${d.descarga?.pronto ? `<div class="r2-descarga"><span class="btn btn-gold r2-pronto-btn" aria-disabled="true"><svg width="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/></svg>${d.descarga.texto}</span><small>Muy pronto</small></div>` : ''}${d.descarga && !d.descarga.pronto ? `<div class="r2-descarga"><a class="btn btn-gold" href="${d.descarga.url}" download="${d.descarga.nombre}"><svg width="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/></svg>${d.descarga.texto}</a></div>` : ''}${d.pendiente ? '<p class="r2-pronto">La idea de este día estará aquí muy pronto.</p>' : ''}
        <button class="btn btn-sm ${ok?'btn-gold':''} r2-dia-ok" data-r1="dia-ok" data-v="${n}">${ok ? `${R1_OK} Hecho` : 'Marcar como hecho'}</button></div>
    </div>`; }).join('')}</div>`;
}
function r2DiaPinta(){ const c = document.getElementById('r2-hueco'); if (c) c.innerHTML = r2DiasHTML(); if (R2_CUES_OCULTO) r1PintaPie('d0'); }
// cuestionario «Convierte tu historia en 3 contenidos»: oculto por ahora (poner false para volver a encenderlo)
const R2_CUES_OCULTO = true;
const cqOculto = p => R2_CUES_OCULTO && R1K === 1 && p.id === 'd0';

const R1_FORMA = [
  {fases:['El Ritual Salvaje','Fundamentos de marca','Brand book'],
   pasos:[{id:'identidad', fase:1, t:'El Ritual Salvaje'},
          {id:'negocio',   fase:2, t:'Fundamentos de marca', cues:'negocio'},
          {id:'marca',     fase:3, t:'Brand book', cues:'marca'}],
   ico:['r1-identidad','r1-marca-interna','r1-marca-externa'],
   fecha:() => R1_PARTIDA},
  (() => { const F = r1FormaBase(); F.pasos[1].cues = 'historia'; return F; })(),   // reto 2: su historia en 3 contenidos
  null, null
];
function r1FormaBase(){                 // retos 2, 3 y 4: formación y aplicación (explica todo lo que hay que publicar)
  return {fases:['Formación','Aplicación'],                     // los ids partida y d0 no cambian: el progreso guardado se mantiene
    pasos:[{id:'partida', fase:1, t:'Formación'},
           {id:'d0',      fase:2, n:1, t:'Aplicación'}],
    ico:['r2-formacion','r2-aplicacion'],
    fecha:id => id === 'partida' ? R1_PARTIDA : r1Mas(R1_PARTIDA, 1)};
}

let R1K = -1, R1_PARTIDA, R1_TRES, R1_PASOS, R1_FECHA, r1;
function r1Usar(k){                      // carga el reto k: sus fechas, sus pasos y su progreso
  if (k === R1K) return;
  R1K = k; R1_PARTIDA = R1_INICIO[k];
  const F = R1_FORMA[k] || r1FormaBase();
  R1_TRES = F.fases.map((t,i) => ({n:'0'+(i+1), t, ico:(F.ico||[])[i] || 'fase'+(i+1)}));
  R1_PASOS = F.pasos; R1_FECHA = F.fecha;
  r1 = r1Leer(r1Clave());
  r1.hecho = r1.hecho || {}; r1.visto = r1.visto || {}; r1.resp = r1.resp || {}; r1.qk = r1.qk || {}; r1.qhecho = r1.qhecho || {}; r1.qabre = r1.qabre || {};
}
const r1Clave = () => R1K === 0 ? 'is-reto1-v4' : `is-reto${R1K+1}-v3`;
// guardar nunca rompe nada: si el navegador no deja escribir, se reintenta al salir
function r1Leer(clave){ try { const v = JSON.parse(localStorage.getItem(clave) || '{}'); return v && typeof v === 'object' ? v : {}; } catch(e){ return {}; } }
const r1g = () => { try { localStorage.setItem(r1Clave(), JSON.stringify(r1)); } catch(e){} };
// al cerrar la pestaña, cambiar de app o bloquear el móvil, se guarda lo último escrito
// (solo si hay algo sin guardar: una pestaña vieja no pisa lo hecho en otro dispositivo)
const r1gSiCambio = () => { try { if (localStorage.getItem(r1Clave()) !== JSON.stringify(r1)) r1g(); } catch(e){} };
addEventListener('pagehide', r1gSiCambio);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') r1gSiCambio(); });
r1Usar(0);

let r1Abierto = null;     // paso que se ve debajo del mapa, 'fin' o 'espera:<id>'
let r1Recien = null;      // paso recién completado, para encender el mapa
let r1Reloj = null;

/* ---------- estado ---------- */
const r1Hoy = () => hoy().toISOString().slice(0,10);
const r1Paso = id => R1_PASOS.find(p => p.id === id);
const r1Fecha = id => R1_FECHA(id);
const r1Hecho = id => !!r1.hecho[id];
const r1Siguiente = () => R1_PASOS.find(p => !r1Hecho(p.id));
const r1Ultimo = () => R1_PASOS[R1_PASOS.length - 1].id;
const r1Todo = () => R1_PASOS.every(p => r1Hecho(p.id));                  // el reto se entrega con todos sus pasos
const r1EsElUltimo = id => R1_PASOS.every(p => p.id === id || r1Hecho(p.id));   // ¿es lo único que falta?
const r1DeFase = f => R1_PASOS.filter(p => p.fase === f);
const r1Min = s => s.replace(/^\w/, c => c.toLowerCase());

function r1EstadoPaso(id){
  if (r1Hecho(id)) return 'hecho';
  const k = R1_PASOS.findIndex(p => p.id === id);
  const antes = k === 0 || r1Hecho(R1_PASOS[k-1].id) || (R1_PASOS[k-1].id === 'identidad' && typeof ritDesierto === 'function' && ritDesierto());
  const todo = typeof TODO_ABIERTO !== 'undefined' && TODO_ABIERTO;    // el admin: todos los pasos abiertos
  return todo || (antes && r1Hoy() >= r1Fecha(id)) ? 'abierto' : 'cerrado';
}
function r1EstadoFase(f){
  const P = r1DeFase(f);
  if (P.every(p => r1Hecho(p.id))) return 'hecho';
  return P.some(p => r1Hecho(p.id) || r1EstadoPaso(p.id) === 'abierto') ? 'abierto' : 'cerrado';
}
function r1PasoDeFase(f){               // qué paso se abre al tocar una fase
  const P = r1DeFase(f), sig = P.find(p => !r1Hecho(p.id));
  if (sig && r1EstadoPaso(sig.id) === 'abierto') return sig.id;
  const hechos = P.filter(p => r1Hecho(p.id));
  return (hechos[hechos.length-1] || P[0]).id;
}

/* ---------- mapa ---------- */
const R1_OK = '<svg width="11" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#1a1200" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function r1Arcos(P){                     // un arco por día alrededor de la fase que tiene varios
  const R = 57, c = 60, gap = 7, N = P.length;
  return P.map((p,i) => {
    const a0 = (-90 + i*360/N + gap/2) * Math.PI/180, a1 = (-90 + (i+1)*360/N - gap/2) * Math.PI/180;
    const pt = a => `${(c + R*Math.cos(a)).toFixed(2)} ${(c + R*Math.sin(a)).toFixed(2)}`;
    return `<path class="${r1EstadoPaso(p.id)} ${r1Recien===p.id?'recien':''}" d="M${pt(a0)} A${R} ${R} 0 0 1 ${pt(a1)}"/>`;
  }).join('');
}

function r1Mapa(){
  const sig = r1Siguiente(), faseAhora = sig ? sig.fase : 0;
  const N = R1_TRES.length, E = R1_TRES.map((f,k) => r1EstadoFase(k+1));
  const cx = k => Math.round((k + .5) * 1000 / N), curva = k => { const a = cx(k), b = cx(k+1), d = Math.round((b - a) * .31); return `M${a} 60 C ${a+d} 4, ${b-d} 116, ${b} 60`; };
  const faseRecien = r1Recien ? r1Paso(r1Recien).fase : 0;
  const ultimoDe = f => { const P = r1DeFase(f); return P[P.length-1].id; };
  const tramo = (d, ok, traza) => `<path class="${ok?'ok':''} ${traza?'traza':''}" d="${d}" vector-effect="non-scaling-stroke"/>`;
  return `<div class="r1-mapa" id="r1-mapa" style="--n:${N}">
    <svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="r1mg" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#b8872a"/><stop offset=".5" stop-color="#f7e3a1"/><stop offset="1" stop-color="#c99a3c"/></linearGradient></defs></svg>
    <svg class="r1-mapa-ruta" viewBox="0 0 1000 120" preserveAspectRatio="none" aria-hidden="true">
      ${R1_TRES.slice(1).map((f,k) => tramo(curva(k), E[k]==='hecho', r1Recien===ultimoDe(k+1))).join('')}
    </svg>
    ${R1_TRES.map((f,k) => {
      const n = k+1, e = E[k], P = r1DeFase(n);
      return `<button class="r1-hito ${e} ${faseAhora===n?'ahora':''} ${faseRecien===n?'enciende':''}" data-r1="f${n}" ${e==='cerrado'?'aria-disabled="true"':''}>
        <span class="r1-med">
          ${P.length > 1 ? `<svg class="r1-arcos" viewBox="0 0 120 120">${r1Arcos(P)}</svg>` : ''}
          <span class="r1-foto" style="background-image:url(assets/cursos/${f.ico}.webp?v=2)"></span>
          ${e==='cerrado'?`<span class="r1-med-badge">${candado()}</span>`:e==='hecho'?`<span class="r1-med-badge ok">${R1_OK}</span>`:''}
        </span>
        <span class="r1-hito-eti">Fase ${f.n}</span><b>${f.t}</b>
      </button>`;
    }).join('')}
  </div>`;
}

/* ---------- botón único ---------- */
function r1Cta(){
  const p = r1Siguiente();
  if (!p) return {txt:'Reto completado', id:'fin'};
  const txt = r1EsElUltimo(p.id) ? 'Terminar reto' : (p.id === R1_PASOS[0].id && !r1.visto[p.id]) ? 'Iniciar reto' : 'Continuar reto';
  return {txt, id: r1EstadoPaso(p.id) === 'abierto' ? p.id : null, fecha: r1Fecha(p.id)};
}

/* ---------- escena: el vídeo del paso ---------- */
const r1Sello = () => `<span class="r1-sello"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24" fill="none" stroke="url(#r1mg)" stroke-width="1.2"/><path d="M16 27l7 7 14-15" fill="none" stroke="url(#r1mg)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;

/* al terminar un reto: su estrella gira y se enciende; después se enciende también la suya bajo 11.10K (solo la primera vez se anima) */
const R1_STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.75 5.9 6.45.75-4.78 4.4 1.27 6.38L12 16.85 6.31 20.03l1.27-6.38L2.8 9.25l6.45-.75z"/><image class="e3" href="assets/estrella-oro.webp" x="2.5" y="2.1" width="19" height="19"/></svg>';
function r1FinVisto(){ try { return !!JSON.parse(localStorage.getItem('is-estrella-fin') || '{}')[R1K]; } catch(e){ return false; } }
function r1FinMarca(){ try { const v = JSON.parse(localStorage.getItem('is-estrella-fin') || '{}'); v[R1K] = true; localStorage.setItem('is-estrella-fin', JSON.stringify(v)); } catch(e){} }
function r1EstrellaFin(){
  return `<span class="r1-estrella ${r1FinVisto() ? '' : 'anima'}">${R1_STAR}</span>`;
}
function r1KFin(){
  const k = R1K + 1, anima = !r1FinVisto(), on = [true, ...RETOS.map((_, i) => !!retos[i])];
  const html = `<div class="r1-kfin ${anima ? 'anima' : ''}">
      <img src="assets/sello-1110k.png" alt="11.10K">
      <div class="r1-kfin-est">${on.map((o, i) => `<i class="${o ? 'on' : ''}${i === k ? ' esta' : ''}">${R1_STAR}</i>`).join('')}</div>
      <p>${on.every(Boolean) ? 'Las 5 estrellas. Ya puedes solicitar tu plaza en 11.10K' : `Estrella ${k + 1} de 5 · colecciona las 5 para aplicar a 11.10K`}</p></div>`;
  if (anima) setTimeout(r1FinMarca, 4000);
  return html;
}

function r1Escena(){
  if (!r1Abierto) return '';
  if (r1Abierto === 'fin') return `<section class="r1-esc r1-fin" id="r1-esc">
      ${r1EstrellaFin()}
      <span class="r1-enhorabuena">Enhorabuena</span><span class="r1-esc-eti">Reto completado</span>
      ${r1KFin()}
      <div class="r1-esc-pie">${R1K === 0 && r1.qhecho.marca ? `<button class="btn btn-gold" data-r1="q-libro">Ver mi brand book</button>` : `<button class="btn btn-gold" data-vista="camino">Volver a tu camino</button>`}</div></section>`;
  if (r1Abierto.startsWith('espera:')) {
    const p = r1Paso(r1Abierto.slice(7)), algo = R1_PASOS.some(x => r1Hecho(x.id));
    return `<section class="r1-esc r1-espera" id="r1-esc">
      ${algo ? r1Sello() : ''}
      <span class="r1-esc-eti">${algo ? 'Hoy está hecho' : 'Todavía no'}</span>
      <h2>${p.t}</h2>
      <p class="r1-esc-txt">Se abre el ${r1Min(largo(r1Fecha(p.id)))}.</p></section>`;
  }
  const p = r1Paso(r1Abierto), visto = !!r1.visto[p.id], hecho = r1Hecho(p.id);
  const P = r1DeFase(p.fase), varios = P.length > 1;
  const eti = varios ? `Fase ${R1_TRES[p.fase-1].n} · Día ${p.n} de ${P.length}` : `Fase ${R1_TRES[p.fase-1].n}`;
  const dias = varios ? `<div class="r1-dias7">${P.map(x => `<i class="${r1EstadoPaso(x.id)} ${x.id===p.id?'act':''}"></i>`).join('')}</div>` : '';
  return `<section class="r1-esc" id="r1-esc">
    <span class="r1-esc-eti">${eti}</span><h2>${p.t}</h2>${dias}
    ${R1K === 1 && p.id === 'd0' ? `<div id="r2-hueco">${r2DiasHTML()}</div>` : `<button class="r1-player ${visto?'visto':''}" data-r1="play">
      <span class="r1-poster" style="background-image:url(assets/cursos/${RETOS[R1K].img}-blanco.webp?v=2)"></span>
      <span class="r1-play"><svg width="22" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="#1a1200"/></svg></span>
      <span class="r1-pchip">${visto ? 'Ver de nuevo' : 'Vista previa · aquí irá el vídeo'}</span>
      <span class="r1-pbar"><i></i></span>
    </button>`}
    <div id="cq-hueco">${p.id === 'identidad' && typeof ritHTML === 'function' ? ritHTML() : p.cues && !cqOculto(p) ? (r1.qabre[p.id] ? cqHTML(p.id) : cqBoton(p.id)) : ''}</div>
    
    <div class="r1-esc-pie">${r1Pie(p.id, visto, hecho)}</div>
  </section>`;
}
function r1Pie(id, visto, hecho){
  const p = r1Paso(id);
  if (id === 'identidad' && typeof ritPie === 'function') return ritPie();
  if (cqOculto(p)){                       // sin cuestionario: se termina al marcar hechos los 7 días
    if (hecho) return `<span class="r1-esc-ok">${R1_OK} Completado</span>`;
    return R2_DIAS.every((d,i) => r1.dias && r1.dias[i+1]) ? `<button class="btn btn-gold r1-sigue" data-r1="hecho" data-v="${id}">${r1EsElUltimo(id) ? 'Terminar reto' : 'Continuar reto'}</button>` : '';
  }
  // con cuestionario: «Continuar» solo aparece con el cuestionario abierto y terminado
  if (p.cues) return r1.qhecho[id] && r1.qabre[id] ? `${cqDe(id).efecto === 'esencia' ? `<p class="mk-promesa"><span>Lo que viene</span>Al terminar el reto recibirás tu brand book completo, tu marca entera en un solo documento.</p>` : ''}<button class="btn btn-gold r1-sigue" data-r1="sigue">${r1EsElUltimo(id) ? 'Terminar reto' : 'Continuar reto'}</button>` : '';
  if (hecho) return `<span class="r1-esc-ok">${R1_OK} Completado</span>`;
  if (!visto && !p.cues) return `<p class="r1-esc-nota">Al terminar el vídeo podrás continuar.</p>`;
  return `<button class="btn btn-gold r1-sigue" data-r1="hecho" data-v="${id}">${r1EsElUltimo(id) ? 'Terminar reto' : 'Continuar reto'}</button>`;
}

/* =========================================================
   CUESTIONARIO · una pregunta cada vez, guardado al escribir
   ========================================================= */
const cqDe = id => CUESTIONARIOS[(r1Paso(id) || {}).cues || id];
const cqPasoDe = id => typeof ritPaso === 'function' ? ritPaso(id) : id;   // arca y alba viven dentro del paso «identidad»
const cqHueco = () => document.getElementById('rt-etapa') || document.getElementById('cq-hueco');
const cqResp = id => (r1.resp[id] = r1.resp[id] || []);
const cqHechas = id => cqResp(id).filter(x => x && x.trim()).length;
const cqEsc = s => (s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;');
const cqCrudo = q => typeof q === 'string' ? q : q.t;
const cqTexto = q => cqCrudo(q).replace(/\*\*/g, '');      // sin marcas, para listas y resúmenes
const cqDorado = t => t.replace(/\*\*(.+?)\*\*/g, '<b class="cq-dorada">$1</b>');
const cqActo = (Q, i) => (Q.actos || []).find(a => i < a.hasta) || {c:'oro'};    // el acto al que pertenece la pregunta i

// el botón que abre el cuestionario: sube despacio con el vídeo
function cqBoton(id){
  const Q = cqDe(id), N = Q.preguntas.length;
  const ico = Q.ico === 'mascara'
    ? `<span class="cqb-ico cqb-mascara"><i class="cq-oro"></i><i class="cqb-piedra"></i></span>`
    : `<span class="cqb-ico cqb-foto" style="background-image:url(assets/cursos/${Q.ico}.webp?v=1)"></span>`;
  return `<button class="cqb" data-r1="q-abre" data-q="${id}">
      <span class="cqb-brillo" aria-hidden="true"></span>
      ${ico}
      <span class="cqb-txt"><small>Cuestionario · ${N} preguntas</small><b>${Q.boton}</b></span>
      <span class="cqb-ir" aria-hidden="true"><svg width="16" viewBox="0 0 24 24"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="#1a1200" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
    </button>`;
}
function cqAbrir(id){                       // el botón se disuelve y el cuestionario sube en su lugar
  r1.qabre[id] = true; r1g();
  const hueco = cqHueco(), bt = hueco.querySelector('.cqb');
  bt.classList.add('sale');
  setTimeout(() => {
    hueco.innerHTML = cqHTML(id); cqMontar(id, false);
    document.getElementById('cq').classList.add('aparece');
    setTimeout(() => r1Desliza(document.getElementById('cq'), 'start'), 200);
    r1PintaPie(cqPasoDe(id));
  }, 520);
}

function cqCerrar(id){                      // el cuestionario se disuelve y vuelve su botón; lo escrito queda guardado
  clearTimeout(cqTecla); r1.qabre[id] = false; r1g();
  const hueco = cqHueco(), c = document.getElementById('cq');
  cqMascaraReset(); c.classList.remove('aparece'); c.classList.add('sale');
  document.querySelector('#r1-esc .r1-esc-pie .r1-sigue')?.classList.add('sale');
  setTimeout(() => r1PintaPie(cqPasoDe(id)), 520);
  setTimeout(() => { hueco.innerHTML = cqBoton(id); }, 520);
}

const RIT_IDS_Q = ['arca', 'alba'];        // los cuestionarios del ritual llevan su nombre como título
function cqHTML(id){
  const Q = cqDe(id), N = Q.preguntas.length, fin = !!r1.qhecho[id] && r1.qk[id] == null;
  const cab = `<div class="cq-cab">${RIT_IDS_Q.includes(id) ? `<h3 class="cq-titulo">${Q.t}</h3>` : `<span class="cq-eti">Cuestionario · ${Q.t}</span>`}<span class="cq-num" id="cq-num"></span></div>`;
  // identidad: el simulador de la vieja identidad a la nueva, arriba del todo
  const arriba = Q.efecto === 'mascara' ? `<div class="cq-ritual" aria-hidden="true">
      <div class="cq-polo vieja"><span>Identidad vieja</span><small>Lo que dejas morir</small></div>
      <div class="cq-mascara"><span class="cq-halo"></span><span class="cq-oro"></span><span class="cq-piedra a"></span><span class="cq-piedra b"></span></div>
      <div class="cq-polo nueva"><span>Identidad nueva</span><small>Quien eliges ser</small></div>
      <div class="cq-via">
        <div class="cq-via-sup"><em id="cq-pct">0 % revelada</em></div>
        <div class="cq-via-pista"><i id="cq-barra"></i><u class="cq-via-punto" id="cq-punto"></u>${Q.preguntas.map((_,i) => `<b class="${cqActo(Q, i).c}" style="left:${(i+1)/N*100}%"></b>`).join('')}</div>
        <div class="cq-actos">${(Q.actos||[]).map((a,j) => { const d = j ? Q.actos[j-1].hasta : 0;
          return `<span class="cq-acto ${a.c}" style="left:${d/N*100}%;width:${(a.hasta-d)/N*100}%"><small>Acto ${['I','II','III','IV'][j]}</small>${a.t}</span>`; }).join('')}</div>
      </div>
    </div>${cab}` : `${cab}<div class="cq-barra"><i id="cq-barra"></i></div>`;
  return `<div class="cq ${Q.efecto?'con-efecto':''} ${fin?'cq-fin':''}" id="cq" data-cq="${id}">
    <button class="cq-volver" data-r1="q-cierra" aria-label="Volver"><svg width="14" viewBox="0 0 24 24"><path d="M19 12H6M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    ${arriba}
    <div class="cq-cuerpo" id="cq-cuerpo">${fin ? cqResumen(id) : cqPregunta(id)}</div>
  </div>`;
}
function cqPregunta(id){
  const Q = cqDe(id), N = Q.preguntas.length, k = Math.min(r1.qk[id] || 0, N-1);
  let v = cqResp(id)[k] || '';
  if (!v.trim() && Q.preguntas[k].pre && typeof ritPre === 'function') v = ritPre(Q.preguntas[k].pre);   // llega escrito: solo se guarda si sigue adelante
  return `<div class="cq-paso">
      ${(() => { const q = Q.preguntas[k], e = q.eco != null && (((q.ecoDe ? r1.resp[q.ecoDe] : cqResp(id)) || [])[q.eco] || '').trim();      // a veces se le recuerda lo que escribió antes
        return e ? `<blockquote class="cq-eco"><span class="${q.ecoDe ? 'quemado' : ''}">${q.ecoDe ? 'Lo que quemaste' : 'Lo que escribiste'}</span><p>${cqEsc(e)}</p></blockquote>` : ''; })()}
      ${cqPregHTML(cqCrudo(Q.preguntas[k]))}
      ${Q.preguntas[k].tipos ? cqTipos(Q.preguntas[k].tipos, v) : `<textarea class="cq-resp" id="cq-resp" rows="2" placeholder="Escribe aquí, sin prisa…">${cqEsc(v)}</textarea>`}
    </div>
    <div class="cq-nav">
      <button class="cq-ant" data-r1="q-ant" ${k===0?'disabled':''}>← Anterior</button>
      <span class="cq-guardado" id="cq-guardado">Guardado</span>
      <button class="btn btn-gold cq-sig ${v.trim()?'':'vacio'}" data-r1="q-sig">${k===N-1 ? 'Terminar cuestionario' : 'Siguiente'}</button>
    </div>`;
}
// la pregunta, en grande; lo que la aclara, debajo y discreto
function cqPregHTML(t){
  const i = t.indexOf('? ');
  const preg = i < 0 ? t : t.slice(0, i+1), ayuda = i < 0 ? '' : t.slice(i+2).trim();
  return `<p class="cq-preg">${cqDorado(preg)}</p>${ayuda ? `<p class="cq-preg-ayuda">${cqDorado(ayuda)}</p>` : ''}`;
}
// pregunta de elegir tipografía: tres parejas, cada una escrita con sus propias letras
const cqTipoTxt = t => `${t.n} · ${t.a} + ${t.b}`;
function cqTipos(T, v){
  return `<div class="cq-tipos">${T.map((t,i) => `<button class="cq-tipo ${v === cqTipoTxt(t) ? 'sel' : ''}" data-r1="q-tipo" data-i="${i}">
      ${t.nota ? `<em class="cq-tipo-nota">${t.nota}</em>` : ''}
      <span class="cq-tipo-t" style="${cqFuente(t.a, true)}">Tu marca</span>
      <span class="cq-tipo-c" style="${cqFuente(t.b, false)}">Así se leerá todo lo que escribas.</span>
      <small><b>${t.n}</b>${t.a} + ${t.b}</small></button>`).join('')}</div>`;
}
// «Poppins Bold» → familia y peso; el peso de mkFuente (marca.js) es el mismo que se usa en el pergamino
function cqFuente(nombre, titulo){
  const F = typeof mkFuente === 'function' ? mkFuente(nombre, titulo) : {f: nombre, w: 400};
  return `font-family:'${F.f}';font-weight:${F.w}`;
}
// editar las respuestas ahí mismo, viéndolas todas: cada cambio se guarda al escribir
function cqEditarAqui(id){
  const tus = document.querySelector('#cq .cq-tus'); if (!tus) return;
  tus.open = true; tus.classList.add('editando');
  tus.querySelectorAll('.cq-item p').forEach((p, i) => {
    const ta = document.createElement('textarea'); ta.className = 'cq-edita'; ta.dataset.i = i; ta.rows = 1;
    ta.value = cqResp(id)[i] || ''; p.replaceWith(ta); cqAltura(ta);
  });
  const bt = tus.querySelector('[data-r1="q-editar"]'); bt.dataset.r1 = 'q-listo'; bt.textContent = 'Listo';
  tus.querySelector('.cq-edita')?.focus({preventScroll:true});
}
function cqListo(id){
  const tus = document.querySelector('#cq .cq-tus'); if (!tus) return;
  tus.classList.remove('editando');
  tus.querySelectorAll('.cq-edita').forEach(ta => { const p = document.createElement('p'); p.textContent = ta.value; ta.replaceWith(p); });
  const bt = tus.querySelector('[data-r1="q-listo"]'); bt.dataset.r1 = 'q-editar'; bt.textContent = 'Editar respuestas';
}
const cqAltura = ta => { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; };
document.addEventListener('input', ev => {
  const ta = ev.target; if (!ta.classList || !ta.classList.contains('cq-edita')) return;
  const id = document.getElementById('cq').dataset.cq; r1Usar(typeof retoAbierto !== 'undefined' ? retoAbierto : 0);
  cqResp(id)[+ta.dataset.i] = ta.value; r1g(); cqAltura(ta);
});
function cqResumen(id){
  const Q = cqDe(id);
  return `<div class="cq-paso cq-cierre">
      ${r1Sello()}
      <span class="cq-hecho">Cuestionario completado</span>
      ${Q.efecto === 'mascara' ? `<button class="btn btn-gold cq-perg" data-r1="q-perg">Ver mi decreto de identidad</button>` : ''}
      ${Q.efecto === 'brandbook' ? `<button class="btn btn-gold cq-perg" data-r1="q-libro">Ver mi brand book</button>` : ''}
      ${Q.efecto === 'historia' && typeof hsHTML === 'function' ? hsHTML() : ''}
      <details class="cq-tus" ${id === 'arca' ? 'open' : ''}><summary>Ver tus respuestas</summary>
        ${Q.preguntas.map((q,i) => `<div class="cq-item"><span>${cqTexto(q)}</span><p>${cqEsc(cqResp(id)[i])}</p></div>`).join('')}
        <button class="btn btn-linea btn-sm" data-r1="q-editar">Editar respuestas</button>
      </details>
      <button class="cq-rehacer" data-r1="q-rehacer"><svg width="13" viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v5h5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>Volver a hacer el cuestionario</button>
    </div>`;
}
function cqPintarEstado(id, animar){        // número, barra y máscara según lo respondido
  const Q = cqDe(id), N = Q.preguntas.length, fin = !!r1.qhecho[id] && r1.qk[id] == null;
  const k = Math.min(r1.qk[id] || 0, N-1);
  const num = document.getElementById('cq-num'); if (num) num.textContent = fin ? `${N} / ${N}` : `${String(k+1).padStart(2,'0')} / ${String(N).padStart(2,'0')}`;
  const p = fin ? 1 : (r1.qrehace || {})[id] ? k/N : cqHechas(id)/N;     // al rehacerlo, avanza con la pregunta en la que está
  const bar = document.getElementById('cq-barra'); if (bar) bar.style.width = (p*100) + '%';
  document.querySelectorAll('#cq .cq-via-pista b').forEach((b,i) => b.classList.toggle('ok', i < Math.round(p*N)));
  const punto = document.getElementById('cq-punto');
  if (punto){ punto.style.left = (p*100) + '%'; punto.className = 'cq-via-punto ' + (p >= 1 ? 'oro' : cqActo(Q, Math.min(N-1, fin ? N-1 : k)).c); }
  document.querySelectorAll('#cq .cq-acto').forEach((el,j) => {        // el acto en curso se enciende con su color
    const a = Q.actos[j], d = j ? Q.actos[j-1].hasta : 0, cur = !fin && k >= d && k < a.hasta;
    el.classList.toggle('ahora', cur); el.classList.toggle('pasado', fin || k >= a.hasta);
  });
  const pct = document.getElementById('cq-pct'); if (pct) pct.textContent = Q.efecto === 'mascara' ? (p >= 1 ? 'Identidad revelada' : `${Math.round(p*100)} % revelada`) : (p >= 1 ? 'Completado' : `${Math.round(p*100)} % completado`);
  document.getElementById('cq')?.style.setProperty('--avance', p.toFixed(3));
  if (Q.efecto === 'mascara') cqMascara(p, animar);
  const ta = document.getElementById('cq-resp');
  if (ta){ ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; }
}
function cqMontar(id, animar){              // tras pintar el html del cuestionario
  const c = document.getElementById('cq'); if (!c) return;
  cqMascaraReset(); cqPintarEstado(id, animar);
}

// cambiar de pregunta: la actual se desvanece hacia arriba y la nueva sube despacio
function cqIr(id, k){
  const Q = cqDe(id), N = Q.preguntas.length, cuerpo = document.getElementById('cq-cuerpo');
  if (k >= N){ r1.qhecho[id] = true; delete r1.qk[id]; if (r1.qrehace) delete r1.qrehace[id]; } else r1.qk[id] = Math.max(0, k);
  r1g();
  const fin = !!r1.qhecho[id] && r1.qk[id] == null;
  const pinta = () => {
    cuerpo.innerHTML = fin ? cqResumen(id) : cqPregunta(id);
    document.getElementById('cq').classList.toggle('cq-fin', fin);
    cuerpo.classList.remove('sale'); cuerpo.classList.add('entra');
    cqPintarEstado(id, true);
    setTimeout(() => cuerpo.classList.remove('entra'), 900);
    if (!fin && !matchMedia('(hover:none)').matches) document.getElementById('cq-resp')?.focus({preventScroll:true});
    if (fin){
      if (id === 'arca' && typeof ritTrasArca === 'function') return ritTrasArca();   // del Arca se pasa al papel que se quema
      if (id === 'alba'){ if (!r1Hecho('identidad')) r1Desbloquea('identidad'); }
      else if (!r1Hecho(id)) r1Desbloquea(id);      // al terminar: se enciende la fase siguiente del mapa
      r1PintaPie(cqPasoDe(id));
      if (Q.efecto === 'mascara' && typeof pgAbrir === 'function'){ pgCargarDatos(); setTimeout(() => pgAbrir(id, true), 1700); }   // la máscara termina de hacerse oro y empieza la ceremonia
      if (Q.efecto === 'brandbook' && typeof mkAbrirLibro === 'function') setTimeout(() => mkAbrirLibro(true), 1400);
      if (Q.efecto === 'historia' && typeof hsGenerar === 'function') hsGenerar();
    }
  };
  cuerpo.classList.add('sale');
  setTimeout(pinta, 420);
}
// volver a hacerlo: se archiva una copia y sus respuestas siguen escritas en cada pregunta,
// para que cambie solo lo que quiera; la máscara vuelve a ser piedra y se dora a medida que avanza
function cqRehacer(id){
  r1.hist = r1.hist || {}; (r1.hist[id] = r1.hist[id] || []).push({resp: cqResp(id).slice(), fecha: Date.now()});
  r1.qrehace = r1.qrehace || {}; r1.qrehace[id] = true;
  r1.qhecho[id] = false; r1.qk[id] = 0; r1g();
  const c = document.getElementById('cq'); c.classList.add('sale');
  setTimeout(() => {
    cqHueco().innerHTML = cqHTML(id);
    const n = document.getElementById('cq'); n.classList.add('aparece'); cqMontar(id, true);
    r1PintaPie(cqPasoDe(id));
  }, 520);
}
let cqTecla = null;
// al escribir hacia abajo, la página baja sola y despacio: la línea que escribes nunca se esconde
let cqBaja = 0;
function cqSigueEscritura(ta){
  if (ta.selectionEnd < ta.value.length - 1) return;            // solo si escribe al final del texto
  const vv = window.visualViewport, alto = vv ? vv.height : innerHeight;
  const libre = alto - (innerWidth < 700 ? 110 : 150);            // deja sitio a la barra inferior y a «Siguiente»
  const d = ta.getBoundingClientRect().bottom - libre;
  if (d <= 0) return;
  const y0 = scrollY, t0 = performance.now(), id = ++cqBaja;
  const paso = t => { if (id !== cqBaja) return; const u = Math.min(1, (t - t0)/420); scrollTo(0, y0 + d*(1 - Math.pow(1 - u, 3))); if (u < 1) requestAnimationFrame(paso); };
  requestAnimationFrame(paso);
}
document.addEventListener('input', ev => {
  if (ev.target.id !== 'cq-resp') return;
  const id = document.getElementById('cq').dataset.cq; r1Usar(retoAbierto);
  const k = r1.qk[id] || 0, v = ev.target.value;
  cqResp(id)[k] = v; r1g();                  // se guarda con cada letra: nunca se pierde nada
  clearTimeout(cqTecla);
  cqTecla = setTimeout(() => { const g = document.getElementById('cq-guardado'); if (g){ g.classList.remove('ve'); void g.offsetWidth; g.classList.add('ve'); } }, 350);
  ev.target.style.height = 'auto'; ev.target.style.height = ev.target.scrollHeight + 'px';
  cqSigueEscritura(ev.target);
  document.querySelector('#cq .cq-sig')?.classList.toggle('vacio', !v.trim());
});
document.addEventListener('keydown', ev => {
  if (ev.target.id === 'cq-resp' && ev.key === 'Enter' && (ev.metaKey || ev.ctrlKey)){ ev.preventDefault(); document.querySelector('#cq .cq-sig')?.click(); }
});

/* ---------- la máscara: la piedra se desintegra y aparece el rostro de oro ---------- */
const CQ_FOTOS = 48;
let cqF = 0, cqAnim = null;
function cqMascaraReset(){ cancelAnimationFrame(cqAnim); cqF = -1; }
function cqFoto(f){
  const a = document.querySelector('#cq .cq-piedra.a'), b = document.querySelector('#cq .cq-piedra.b'); if (!a) return;
  const i = Math.floor(f), j = Math.min(CQ_FOTOS-1, i+1), t = f - i;
  const pos = n => (n/(CQ_FOTOS-1)*100).toFixed(4) + '% 0';
  a.style.backgroundPosition = pos(i); b.style.backgroundPosition = pos(j); b.style.opacity = t.toFixed(3);
  const m = document.querySelector('#cq .cq-mascara'); if (m) m.style.setProperty('--p', (f/(CQ_FOTOS-1)).toFixed(3));
}
function cqMascara(p, animar){
  const meta = p*(CQ_FOTOS-1);
  cancelAnimationFrame(cqAnim);
  if (!animar || cqF < 0 || matchMedia('(prefers-reduced-motion: reduce)').matches){ cqF = meta; return cqFoto(meta); }
  const f0 = cqF, d = meta - f0, dur = 1400 + Math.abs(d)*25, t0 = performance.now();
  const paso = t => { const u = Math.min(1, (t - t0)/dur); cqF = f0 + d*r1Curva(u); cqFoto(cqF); if (u < 1) cqAnim = requestAnimationFrame(paso); };
  cqAnim = requestAnimationFrame(paso);
}
// la piedra del reto 1 (sprite de 580 KB) se precarga cuando la página ya está quieta, sin competir con la entrada
(() => { const pre = () => { new Image().src = 'assets/cursos/re0-piedra.webp?v=2'; new Image().src = 'assets/cursos/re0-oro.webp'; };
  const luego = () => (window.requestIdleCallback ? requestIdleCallback(pre, {timeout: 4000}) : setTimeout(pre, 1500));
  document.readyState === 'complete' ? luego() : addEventListener('load', luego, {once: true}); })();

/* ---------- pintar ---------- */
function abrirReto1(k = 0){ if (typeof retoAbierto !== "undefined") retoAbierto = k; r1Usar(k); r1Abierto = null; clearTimeout(r1Reloj); document.getElementById('lado')?.classList.remove('abierto'); mostrar('reto'); }

function pintarR1(){
  const el = document.getElementById('vista-reto'); if (!el) return;
  const k = typeof retoAbierto !== 'undefined' ? retoAbierto : 0; r1Usar(k);
  const c = r1Cta(), R = RETOS[k];
  const ico = k === 0
    ? `<img class="r1-cara" src="assets/cursos/re0-cara.webp" width="400" height="440" alt="">`
    : (() => { const [,,cw,ch] = ICONOS[k].caja, f = Math.min(118/cw, 100/ch);   // cabe en 118×100
        return `<img class="r1-cara rn-ico" src="assets/cursos/${ICONOS[k].ico}" style="--w:${Math.round(cw*f)}px;--h:${Math.round(ch*f)}px" alt="">`; })();
  el.innerHTML = `<button class="r1-volver" data-vista="${retoDesde === 'camino' ? 'camino' : 'retos'}">${retoDesde === 'camino' ? '← Tu camino' : '← Tus retos'}</button>
    <header class="r1-cab2">${ico}
      <div><span class="eti">Reto 0${k+1} ${r1Todo()?'· Entregado':''}</span><h1>${R.t}</h1><p>${R.s}</p></div></header>
    ${r1Mapa()}
    <div class="r1-cta" ${r1Abierto?'hidden':''}><button class="btn btn-gold" data-r1="cta">${c.txt}</button></div>
    <div id="r1-escena">${r1Escena()}</div>`;
  if (r1Abierto && document.getElementById('cq')) cqMontar(document.getElementById('cq').dataset.cq, false);
}

function r1Abrir(id){                    // muestra un paso debajo del mapa y desliza hasta él
  clearTimeout(r1Reloj);
  r1Abierto = id;
  document.querySelector('#vista-reto .r1-cta')?.setAttribute('hidden','');
  document.getElementById('r1-escena').innerHTML = r1Escena();
  if (document.getElementById('cq')) cqMontar(document.getElementById('cq').dataset.cq, false);
  setTimeout(() => r1Desliza(document.getElementById('r1-esc'), 'start'), 120);
}

// la página baja despacio, arrancando y posándose con suavidad (no el salto rápido del navegador)
const r1Curva = t => t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3)/2;
let r1Mueve = 0;
// alLlegar (opcional): se llama una sola vez cuando el viaje va por el 80 %, o al momento si no hay que moverse
function r1Desliza(el, donde, alLlegar){
  let avisado = false; const avisa = () => { if (!avisado && alLlegar){ avisado = true; alLlegar(); } };
  if (!el && donde !== 'arriba') return avisa();
  const b = el ? el.getBoundingClientRect() : null, y0 = scrollY;
  const meta = donde === 'arriba' ? 0 : donde === 'center' ? y0 + b.top - (innerHeight - b.height)/2 : y0 + b.top - 30;
  const y1 = Math.max(0, Math.min(meta, document.documentElement.scrollHeight - innerHeight)), d = y1 - y0;
  if (Math.abs(d) < 2) return avisa();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches){ scrollTo(0, y1); return avisa(); }
  const dur = Math.min(2100, 1300 + Math.abs(d)*.6), t0 = performance.now(), id = ++r1Mueve;
  const para = () => { r1Mueve++; removeEventListener('wheel', para); removeEventListener('touchstart', para); avisa(); };   // si la persona toca o hace scroll, manda ella
  addEventListener('wheel', para, {passive:true}); addEventListener('touchstart', para, {passive:true});
  const paso = t => { if (id !== r1Mueve) return; const u = Math.min(1, (t - t0)/dur); scrollTo(0, y0 + d*r1Curva(u)); if (u >= .8) avisa(); if (u < 1) requestAnimationFrame(paso); else para(); };
  requestAnimationFrame(paso);
}

function r1Reproducir(pl){              // simula el vídeo; con el real, esto lo dispara el evento «ended»
  if (pl.classList.contains('suena')) return;
  const id = r1Abierto;
  pl.classList.remove('visto'); void pl.offsetWidth; pl.classList.add('suena');
  pl.style.setProperty('--dur', R1_VIDEO_SIM + 's');
  pl.querySelector('.r1-pchip').textContent = 'Reproduciendo';
  r1Reloj = setTimeout(() => {
    pl.classList.remove('suena'); pl.classList.add('visto');
    pl.querySelector('.r1-pchip').textContent = 'Ver de nuevo';
    const nuevo = !r1.visto[id];
    if (nuevo) { r1.visto[id] = true; r1g(); }
    const pie = document.querySelector('#r1-esc .r1-esc-pie');
    if (pie) pie.innerHTML = r1Pie(id, true, r1Hecho(id));
  }, R1_VIDEO_SIM * 1000);
}

function r1PintaPie(id){
  const pie = document.querySelector('#r1-esc .r1-esc-pie'); if (!pie) return;
  pie.innerHTML = r1Pie(id, true, r1Hecho(id));
  pie.querySelector('.r1-sigue')?.classList.add('aparece');
}
function r1Desbloquea(id){                 // completa el paso; el mapa se enciende luego, cuando sube con «Continuar reto» y se ve
  r1.hecho[id] = true; r1g();
  if (r1Todo()) { retos[R1K] = `Reto 0${R1K+1} · ${RETOS[R1K].t}`; guardarRetos();
    if (typeof pintarCamino === 'function') setTimeout(() => { pintarCamino(); const n = document.getElementById('n-retos'); if (n) n.textContent = retosHechos() + '/' + RETOS.length; }, 3300);   // a la vez que en la pantalla, se enciende la estrella del menú
    if (typeof winsInvita === 'function') setTimeout(() => winsInvita('reto', RETOS[R1K].t, puedeAplicar() && typeof aplicarPop === 'function' ? aplicarPop : null), 5200); }   // si era el último, después se abre 11.10K   // la enhorabuena y luego su win
}
function r1Seguir(){                        // del paso terminado al siguiente: sube arriba y, al ir llegando, se enciende la etapa
  const id = r1Abierto;
  document.getElementById('r1-esc')?.classList.add('sale');
  r1Subir(id);
}
// sube hasta arriba, donde se ve el mapa entero; al ir llegando se enciende la etapa siguiente y después se abre
function r1Subir(id){
  r1Desliza(null, 'arriba', () => {
    const m = document.getElementById('r1-mapa'); if (!m) return;        // si salió del reto mientras subía, no se abre nada
    r1Recien = id; m.outerHTML = r1Mapa();
    r1Reloj = setTimeout(() => {
      r1Recien = null;
      const sig = r1Siguiente();
      r1Abrir(!sig ? 'fin' : r1EstadoPaso(sig.id) === 'abierto' ? sig.id : 'espera:' + sig.id);
    }, 1000);   // baja cuando la fase termina de encenderse (la luz dura 1,4 s)
  });
}
function r1Completar(id){               // el mapa se enciende y llega el siguiente paso
  r1.hecho[id] = true; r1g();
  if (r1Todo()) { retos[R1K] = `Reto 0${R1K+1} · ${RETOS[R1K].t}`; guardarRetos();
    if (typeof winsInvita === 'function') setTimeout(() => winsInvita('reto', RETOS[R1K].t, puedeAplicar() && typeof aplicarPop === 'function' ? aplicarPop : null), 5200); }   // si era el último, después se abre 11.10K   // la enhorabuena y luego su win
  document.getElementById('r1-esc')?.classList.add('sale');
  r1Subir(id);
}

/* ---------- acciones ---------- */
document.addEventListener('click', ev => {
  const b = ev.target.closest('#vista-reto [data-r1]'); if (!b) return;
  r1Usar(retoAbierto);
  const a = b.dataset.r1, T = RETOS[R1K].t;
  if (a === 'play') return r1Reproducir(b);
  if (a === 'dia-abre'){ const n = +b.dataset.v; r1.diaAbre = r1.diaAbre === n ? -1 : n; r1g(); return r2DiaPinta(); }
  if (a === 'dia-ok'){ const n = +b.dataset.v; r1.dias = r1.dias || {}; r1.dias[n] = !r1.dias[n];
    if (r1.dias[n]) r1.diaAbre = (R2_DIAS.findIndex((d,i) => !r1.dias[i+1]) + 1) || -1; r1g(); return r2DiaPinta(); }
  if (a === 'hecho') return r1Completar(b.dataset.v);
  if (a === 'sigue') return r1Seguir();
  if (a === 'q-abre') return cqAbrir(b.dataset.q || r1Abierto);
  if (a.startsWith('rt-') && typeof ritAccion === 'function') return ritAccion(a, b);
  if (a === 'q-cierra'){ const q = document.getElementById('cq')?.dataset.cq || r1Abierto; if (typeof ritVolver === 'function' && ritVolver(q)) return; return cqCerrar(q); }
  if (a === 'q-rehacer') return cqRehacer(document.getElementById('cq').dataset.cq);
  if (a === 'q-perg') return pgAbrir(document.getElementById('cq').dataset.cq, false);
  if (a === 'q-libro') return mkAbrirLibro(false);
  if (a === 'q-tipo'){                    // elegir una pareja de tipografías: se guarda al momento
    const id = document.getElementById('cq').dataset.cq, k = r1.qk[id] || 0, t = cqDe(id).preguntas[k].tipos[+b.dataset.i];
    cqResp(id)[k] = cqTipoTxt(t); r1g();
    document.querySelectorAll('#cq .cq-tipo').forEach(x => x.classList.toggle('sel', x === b));
    document.querySelector('#cq .cq-sig')?.classList.remove('vacio');
    return;
  }
  if (a === 'q-listo') return cqListo(document.getElementById('cq').dataset.cq);
  if (a === 'q-sig' || a === 'q-ant' || a === 'q-editar'){
    const id = document.getElementById('cq').dataset.cq, k = r1.qk[id] || 0;
    if (a === 'q-editar') return cqEditarAqui(id);
    if (a === 'q-ant') return cqIr(id, k - 1);
    const ta = document.getElementById('cq-resp');
    if (ta){ if (!ta.value.trim()) return ta.focus(); clearTimeout(cqTecla); cqResp(id)[k] = ta.value; r1g(); }
    else if (!(cqResp(id)[k] || '').trim()) return;     // pregunta de elegir sin elección
    return cqIr(id, k + 1);
  }
  if (a === 'cta') {
    const c = r1Cta();
    if (!c.id) return bloqueo(T, 'Reto bloqueado', c.fecha);
    return r1Abrir(c.id);
  }
  if (a[0] === 'f') {                     // tocar una fase del mapa
    const f = +a.slice(1);
    if (r1EstadoFase(f) === 'cerrado') {
      const id = r1PasoDeFase(f), k = R1_PASOS.findIndex(p => p.id === id), prev = R1_PASOS[k-1];
      if (!prev || r1Hecho(prev.id)) return bloqueo(`${T} · Fase ${R1_TRES[f-1].n}`, 'Reto bloqueado', r1Fecha(id));
      return panel(`<img class="blq-cand" src="assets/candado.webp" alt=""><span class="blq-eti">${T} · Fase ${R1_TRES[f-1].n}</span><h3>${R1_TRES[f-1].t}</h3><i class="blq-linea"></i><span class="blq-se">Se abre al completar</span><span class="blq-fecha">${r1Min(R1_TRES[f-2].t)}</span>`, 'bloqueo');
    }
    return r1Abrir(r1PasoDeFase(f));
  }
});

pintar();
