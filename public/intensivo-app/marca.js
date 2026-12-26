/* =========================================================================
   LA MARCA · fases 2 y 3 del reto 1
   Fase 2 (marca interna): sus respuestas se guardan; la esencia no se enseña
   aquí, va entera en el brand book (decidido por Rubén el 18 dic 2026).
   Fase 3 (marca externa): al terminar, su brand book completo, que se lee
   aquí, se descarga en PDF y en un CLAUDE.md para su carpeta de Claude Code.
   Lo escribe la IA en WildMap (src/app/api/intensivo/marca/route.ts).
   Sin conexión, el simulador enseña un ejemplo escrito por esa misma IA
   con respuestas de prueba.
   ========================================================================= */

const MK_EJ_ESENCIA = {"proposito": "Acompañar a mujeres a dejar atrás la culpa alimentaria y recuperar una relación sana con la comida y su cuerpo.", "valores": ["Honestidad", "Respeto", "Constancia"], "cliente": "Mujeres que llevan años a dieta, se esconden en las fotos y comen a escondidas por la culpa.", "antes": "Atrapada en dietas, atracones nocturnos y vergüenza del propio cuerpo.", "despues": "Come sin culpa, se mira al espejo con paz y disfruta de la mesa en familia.", "diferencial": "Une nutrición y psicología para trabajar la raíz emocional del problema, sin recetar dietas ni restricciones.", "enemigo": "La cultura de la dieta, los planes de 1200 calorías y los antes y después de cuerpos.", "posicionamiento": "Ayudo a mujeres atrapadas en la culpa alimentaria a comer en paz sin dietas ni restricciones."};
const MK_EJ_LIBRO = {"marca": {"mision": "Acompañar a mujeres a reconciliarse con la comida y su cuerpo, sin dietas ni culpa, desde la raíz emocional.", "historia": "Durante años viví atrapada entre dietas, atracones y culpa, buscando un cuerpo que nunca me daba paz. Estudié nutrición y psicología para entender qué me pasaba de verdad, y al salir de ahí supe que mi camino era acompañar a otras mujeres a salir también. No hablo desde la teoría, hablo desde haber estado al otro lado.", "valores": [{"nombre": "Honestidad", "significado": "Dice lo que ve aunque no sea lo que la clienta quiere escuchar, sin suavizar la verdad para quedar bien."}, {"nombre": "Respeto por el cuerpo", "significado": "Nunca propone cambios desde el castigo ni el rechazo, sino desde el cuidado real."}, {"nombre": "Constancia", "significado": "Sostiene el proceso en las semanas difíciles, no solo en los avances visibles."}], "diferencial": "Une nutrición y psicología para trabajar la relación con la comida desde su origen emocional, no desde la restricción. Lo hace desde su propia experiencia de haber salido de los atracones y la culpa, no desde un manual ajeno.", "enemigo": "La cultura de la dieta, los planes de 1200 calorías y los antes y después que reducen a una mujer a un cuerpo que mejorar.", "posicionamiento": "Ayudo a mujeres atrapadas en dietas y atracones a hacer las paces con la comida, sin restricciones ni culpa."}, "avatar": {"quien": "Marta tiene 38 años, es profesora y madre de dos hijos. Lleva toda la vida intentando controlar su cuerpo a través de la comida.", "situacion": "Ha probado dietas durante años y cada vez se siente peor, no mejor. Come a escondidas por la noche y evita las fotos familiares porque no soporta verse.", "antes": "Vive pendiente de la báscula, escondiéndose en las fotos y comiendo a escondidas por la noche.", "despues": "Come sin culpa, se mira al espejo sin odio y disfruta de la mesa con su familia.", "dolores": [{"titulo": "Vergüenza al comer", "frase": "Come a escondidas por la noche y siente que algo en ella está mal."}, {"titulo": "Cuerpo como enemigo", "frase": "Evita las fotos familiares porque no soporta verse en ellas."}, {"titulo": "Fracaso repetido", "frase": "Lleva toda la vida a dieta y cada vez está peor, no mejor."}], "deseos": [{"titulo": "Comer en paz", "frase": "Quiere sentarse a comer con su familia sin pensar en calorías."}, {"titulo": "Mirarse sin juicio", "frase": "Quiere verse al espejo sin esa voz que la ataca."}, {"titulo": "Soltar el control", "frase": "Quiere dejar de pesarse cada día para sentirse bien."}], "creencias": [{"titulo": "Si no controlo la comida, me descontrolo", "frase": "Le impide confiar en su propio cuerpo para regularse solo."}, {"titulo": "Mi cuerpo tiene que cambiar para quererme", "frase": "Pospone el bienestar hasta un cuerpo que nunca llega."}, {"titulo": "Si como sin culpa, no tengo fuerza de voluntad", "frase": "Confunde soltar el castigo con rendirse."}]}, "voz": {"mantra": "Tu cuerpo no es tu enemigo", "personalidad": ["Cálida", "Honesta", "Firme"], "tono": "Habla como quien ya ha estado ahí, sin distancia clínica ni superioridad. Es cercana y directa a la vez, dice la verdad con calma, no con dureza.", "reglas": ["Trato de tú, siempre cercano y directo.", "Frases cortas, una idea por frase, sin tecnicismos innecesarios.", "Ritmo pausado, sin urgencia ni promesas rápidas.", "Nunca usa el humor para quitar peso al dolor de la clienta."], "ejemplos": ["No necesitas quemar nada. Necesitas hacer las paces con lo que ya tienes.", "Dejar de pesarte cada día no es rendirte, es empezar a confiar.", "Tu cuerpo no te está fallando, lleva años pidiéndote calma."], "siempre": ["cuerpo", "calma", "permiso", "raíz", "en paz"], "nunca": ["quemar", "kilos de más", "pecado", "operación bikini", "culpa"]}, "visual": {"sensacion": "Alivio, la sensación de que por fin alguien la entiende sin juzgarla.", "colores": [{"nombre": "Terracota", "hex": "#C1693C", "uso": "Acento, botones y elementos destacados"}, {"nombre": "Verde salvia", "hex": "#8A9A7E", "uso": "Detalles y fondos secundarios"}, {"nombre": "Crema", "hex": "#F3EADA", "uso": "Fondo principal"}, {"nombre": "Marrón tierra", "hex": "#6B4F3B", "uso": "Texto principal"}, {"nombre": "Arena", "hex": "#D8C3A5", "uso": "Fondos suaves y separadores"}], "tipografia": "Cormorant Garamond para títulos y frases con peso emocional, Montserrat para textos largos y legibilidad en redes y documentos.", "imagen": ["Luz natural, nunca artificial ni de estudio frío.", "Espacios cotidianos: cocina, mesa familiar, naturaleza cercana.", "Ella aparece en movimiento o en calma, nunca posando de forma forzada.", "Encuadres cercanos que muestren gestos reales, no cuerpos como objeto de la imagen."]}, "reglas": {"siempre": ["Habla desde la experiencia propia vivida.", "Sostiene una base científica en cada contenido.", "Nombra el cuerpo con respeto, nunca como proyecto.", "Acompaña con calma incluso en temas difíciles."], "nunca": ["Culpabilizar a la clienta por su cuerpo o su conducta.", "Prometer pérdida de peso ni resultados rápidos.", "Usar el antes y después como prueba de éxito.", "Reducir a la persona a cifras o calorías."]}};

const MK_IA_URL = location.origin + '/api/intensivo/marca';
const MK_BONUS_OFERTA = 'Bonus 04 · Genera el deseo de comprarte';    // el mismo título que en la pestaña Bonus

const mkR = id => (r1.resp[id] || []).map(x => (x || '').trim());
const mkFirma = (...ids) => JSON.stringify(ids.map(mkR));
const mkMarca = () => (r1.marca = r1.marca || {});
const mkE = s => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

// la IA vive en WildMap; sin conexión, el ejemplo (escrito por la misma IA con respuestas de prueba)
async function mkPedir(tipo){
  try {
    const ctl = new AbortController(); const reloj = setTimeout(() => ctl.abort(), 200000);
    const r = await fetch(MK_IA_URL, {method:'POST', signal: ctl.signal, headers:{'Content-Type':'application/json', 'X-Salvaje-Token':'salvaje-eshq'},
      body: JSON.stringify({tipo, interna: mkR('negocio'), externa: mkR('marca'), identidad: mkR('identidad'), nombre: pgNombre()})});
    clearTimeout(reloj);
    const j = await r.json();
    // solo vale si la IA devolvió el documento completo; si no, se ofrece reintentar
    if (r.ok && !j.error && (tipo === 'brandbook' ? j.marca && j.avatar && j.voz && j.visual && j.reglas : j.posicionamiento)) return {...j, ia: true};
  } catch(e){}
  return {...(tipo === 'brandbook' ? MK_EJ_LIBRO : MK_EJ_ESENCIA), ia: false};
}
// se guarda con la firma de las respuestas: si cambian, se vuelve a escribir
async function mkObtener(clave, tipo, firma){
  const M = mkMarca(), g = M[clave];
  if (g && g.firma === firma && g.datos.ia) return g.datos;
  const datos = await mkPedir(tipo);
  M[clave] = {firma, datos, fecha: Date.now()}; r1g();
  return datos;
}

/* ---------- FASE 2 · la tarjeta de esencia de marca ---------- */
let mkEsenciaVa = 0;
async function mkEsencia(id){
  const hueco = document.getElementById('mk-esencia'); if (!hueco) return;
  const yo = ++mkEsenciaVa;
  const g = mkMarca().esencia, firma = mkFirma('negocio');
  if (!(g && g.firma === firma && g.datos.ia)) hueco.innerHTML = `<div class="mk-nace"><i></i><span>Destilando tu esencia de marca…</span></div>`;
  const d = await mkObtener('esencia', 'esencia', firma);
  if (yo !== mkEsenciaVa || !document.getElementById('mk-esencia')) return;
  hueco.innerHTML = `<article class="mk-tarjeta">
      <span class="mk-eti">Tu esencia de marca</span>
      <p class="mk-proposito">${mkE(d.proposito)}</p>
      <div class="mk-valores">${(d.valores || []).slice(0,3).map(v => `<span>${mkE(v)}</span>`).join('<i></i>')}</div>
      <dl class="mk-datos">
        <div><dt>A quién sirves</dt><dd>${mkE(d.cliente)}</dd></div>
        <div class="mk-ad"><dt>Antes</dt><dd>${mkE(d.antes)}</dd><dt>Después</dt><dd>${mkE(d.despues)}</dd></div>
        <div><dt>Lo que solo tú haces</dt><dd>${mkE(d.diferencial)}</dd></div>
        <div><dt>Contra qué luchas</dt><dd>${mkE(d.enemigo)}</dd></div>
      </dl>
      <p class="mk-pos">${mkE(d.posicionamiento)}</p>
      ${d.ia ? '' : '<small class="mk-ej">Ejemplo · con la IA conectada se escribe con tus respuestas</small>'}
    </article>`;
  hueco.firstElementChild.classList.add('aparece');
}

/* ---------- FASE 3 · el brand book completo ---------- */
// la pareja que eligió: «Clásica y elegante · Cormorant Garamond + Montserrat» o «… · Poppins Bold + Poppins Light»
const MK_PESOS = {Light:300, Regular:400, Medium:500, SemiBold:600, Bold:700};
const MK_PESO_TIT = {'Cormorant Garamond':600, 'Bebas Neue':400, 'Playfair Display':600, 'Instrument Serif':400, 'Poppins':700};
function mkFuente(nombre, titulo){
  const m = (nombre || '').match(/^(.*?)\s+(Light|Regular|Medium|SemiBold|Bold)$/);
  const f = m ? m[1] : (nombre || '');
  return {f, w: m ? MK_PESOS[m[2]] : titulo ? (MK_PESO_TIT[f] || 600) : (f === 'Poppins' ? 300 : 400)};
}
function mkTipos(){
  const v = mkR('marca').find(x => /·.+\+/.test(x)) || '', m = v.match(/·\s*(.+?)\s*\+\s*(.+)$/);
  const a = m ? m[1] : 'Cormorant Garamond', b = m ? m[2] : 'Poppins Light';
  return {n: m ? v.split('·')[0].trim() : '', a, b, A: mkFuente(a, true), B: mkFuente(b, false)};
}
const mkHex = h => /^#[0-9a-f]{6}$/i.test(h || '') ? h : '#c9a24a';
const mkClaro = h => { const n = parseInt(mkHex(h).slice(1), 16); return ((n>>16)*299 + ((n>>8)&255)*587 + (n&255)*114) / 1000 > 150; };
const mkLista = L => `<ul>${(L || []).map(x => `<li>${mkE(x)}</li>`).join('')}</ul>`;
// dolores, deseos y creencias: {titulo, frase}; los ejemplos antiguos eran frases sueltas
const mkPar = x => typeof x === 'string' ? {titulo: x, frase: ''} : (x || {titulo: '', frase: ''});

const MK_SECCIONES = [
  {n:'01', id:'esencia', t:'Esencia',          ico:'<path d="M12 3l7 9-7 9-7-9z"/><path d="M5 12h14"/>'},
  {n:'02', id:'avatar',  t:'Avatar',           ico:'<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c1.2-4 4-6 7.5-6s6.3 2 7.5 6"/>'},
  {n:'03', id:'voz',     t:'Voz',              ico:'<path d="M4 9v6M8 6v12M12 3v18M16 7v10M20 10v4"/>'},
  {n:'04', id:'visual',  t:'Identidad visual', ico:'<circle cx="12" cy="12" r="8.5"/><circle cx="9" cy="9.5" r="1.3"/><circle cx="15" cy="9.5" r="1.3"/><circle cx="12" cy="15" r="1.3"/>'},
  {n:'05', id:'reglas',  t:'Reglas de marca',  ico:'<path d="M6 3.5h9l3 3V20.5H6z"/><path d="M9 10h6M9 13.5h6M9 17h4"/>'},
];
const mkIco = (p, w = 22) => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;

function mkLibroHTML(d, sello){
  const T = mkTipos(), nombre = pgNombre() || 'Tu marca', M = d.marca, A = d.avatar, V = d.voz, Vi = d.visual, R = d.reglas;
  const fecha = new Date().toLocaleDateString('es-ES', {day:'numeric', month:'long', year:'numeric'});
  const S = Object.fromEntries(MK_SECCIONES.map(s => [s.id, s]));
  const sec = (id, cuerpo) => `<section class="bb-sec" id="bb-${id}"><header class="bb-cab"><span>${S[id].n}</span><i>${mkIco(S[id].ico, 20)}</i><h2>${S[id].t}</h2></header>${cuerpo}</section>`;
  const col = (clase, titulo, L) => `<div class="bb-col ${clase}"><h3>${titulo}</h3>${(L || []).slice(0,3).map(mkPar).map(x => `<div class="bb-punto"><b>${mkE(x.titulo)}</b>${x.frase ? `<p>${mkE(x.frase)}</p>` : ''}</div>`).join('')}</div>`;
  const ft = (F) => `font-family:'${F.f}';font-weight:${F.w}`;
  // el pergamino entero se escribe con su tipografía: la de titulares en los títulos y la de texto en el resto
  const marcaTipo = `--bb-tit:'${T.A.f}';--bb-tit-w:${T.A.w};--bb-txt:'${T.B.f}';--bb-txt-w:${T.B.w}`;
  return `<div class="bb-doc" id="bb-doc" style="${marcaTipo}">
    <section class="bb-portada">
      <span class="bb-eti">Pergamino de marca</span>
      <h1>${mkE(nombre)}</h1>
      <i class="bb-orla"></i>
      <p class="bb-pos">${mkE(M.posicionamiento)}</p>
      <nav class="bb-indice" aria-label="Índice">
        ${MK_SECCIONES.map(s => `<button type="button" data-bb-ir="${s.id}"><span class="bb-ind-ico">${mkIco(s.ico)}</span><small>${s.n}</small><b>${s.t}</b></button>`).join('')}
      </nav>
      <span class="bb-pie">Intensivo Salvaje · ${fecha}</span>
    </section>
    ${sec('esencia', `
      <p class="bb-grande">${mkE(M.mision)}</p>
      <div class="bb-bloque"><h3>Tu historia</h3><p>${mkE(M.historia)}</p></div>
      <div class="bb-valores">${(M.valores || []).map(v => `<div><b>${mkE(v.nombre)}</b><p>${mkE(v.significado)}</p></div>`).join('')}</div>
      <div class="bb-dos">
        <div class="bb-carta verde"><h3>Factor X</h3><p>${mkE(M.diferencial)}</p></div>
        <div class="bb-carta rojo"><h3>Enemigo común</h3><p>${mkE(M.enemigo)}</p></div>
      </div>`)}
    ${sec('avatar', `
      <div class="bb-dos"><div class="bb-bloque"><h3>Quién es</h3><p>${mkE(A.quien)}</p></div>
      <div class="bb-bloque"><h3>Cuando llega a ti</h3><p>${mkE(A.situacion)}</p></div></div>
      <div class="bb-ad"><div><span>Antes</span><p>${mkE(A.antes)}</p></div><i>${mkIco('<path d="M4 12h15M14 6l6 6-6 6"/>', 20)}</i><div><span>Después</span><p>${mkE(A.despues)}</p></div></div>
      <div class="bb-mapa">
        ${col('rojo', 'Sus dolores', A.dolores)}
        ${col('verde', 'Sus deseos', A.deseos)}
        ${col('oro', 'Sus creencias limitantes', A.creencias)}
      </div>
      <div class="bb-oferta"><div>
        <span class="bb-oferta-ico">${mkIco('<path d="M4 10h16v10H4zM3 7h18v3H3zM12 7v13"/><path d="M12 7c-1.5-3.5-5.5-3.5-5.5-1S10 7 12 7zm0 0c1.5-3.5 5.5-3.5 5.5-1S14 7 12 7z"/>', 24)}</span>
        <div><b>Tu oferta</b><p>La construirás paso a paso en el <em>${MK_BONUS_OFERTA}</em>. Este avatar es su punto de partida.</p></div>
      </div></div>`)}
    ${sec('voz', `
      ${V.mantra ? `<div class="bb-mantra"><span>Tu mantra</span><p>${mkE(V.mantra)}</p></div>` : ''}
      <div class="bb-chips">${(V.personalidad || []).map(p => `<span>${mkE(p)}</span>`).join('')}</div>
      <p class="bb-grande pequeña">${mkE(V.tono)}</p>
      <div class="bb-dos">
        <div class="bb-bloque"><h3>Cómo escribes</h3>${mkLista(V.reglas)}</div>
        <div class="bb-bloque"><h3>Así suenas</h3>${(V.ejemplos || []).map(x => `<blockquote>${mkE(x)}</blockquote>`).join('')}</div>
      </div>
      <div class="bb-dos">
        <div class="bb-bloque"><h3>Palabras que usas</h3><div class="bb-palabras si">${(V.siempre || []).map(p => `<span>${mkE(p)}</span>`).join('')}</div></div>
        <div class="bb-bloque"><h3>Palabras que nunca usas</h3><div class="bb-palabras no">${(V.nunca || []).map(p => `<span>${mkE(p)}</span>`).join('')}</div></div>
      </div>`)}
    ${sec('visual', `
      <p class="bb-grande pequeña">${mkE(Vi.sensacion)}</p>
      <div class="bb-paleta">${(Vi.colores || []).map(c => `<div class="bb-color"><i style="background:${mkHex(c.hex)}"></i><b>${mkE(c.nombre)}</b><code>${mkHex(c.hex).toUpperCase()}</code><span>${mkE(c.uso)}</span></div>`).join('')}</div>
      <div class="bb-tipos">
        <div><span class="bb-mini">Titulares · ${mkE(T.a)}</span><p class="tit" style="${ft(T.A)}">${mkE(nombre)}</p></div>
        <div><span class="bb-mini">Texto · ${mkE(T.b)}</span><p class="cuerpo" style="${ft(T.B)}">${mkE((V.ejemplos || [])[0] || M.mision)}</p></div>
        ${Vi.tipografia ? `<small>${mkE(Vi.tipografia)}</small>` : ''}
      </div>
      <div class="bb-bloque"><h3>Tus fotos y vídeos</h3>${mkLista(Vi.imagen)}</div>`)}
    ${sec('reglas', `
      <div class="bb-dos">
        <div class="bb-reglas si"><h3>Siempre</h3>${mkLista(R.siempre)}</div>
        <div class="bb-reglas no"><h3>Nunca</h3>${mkLista(R.nunca)}</div>
      </div>
      <div class="bb-ia"><b>Úsalo con tu IA</b><p>Descarga el archivo para tu IA y dáselo al empezar cada conversación, o guárdalo en la carpeta de tu proyecto. Desde ese momento conocerá tu marca entera: tu misión, tu avatar, tu voz, tus colores y tus tipografías.</p></div>
      <footer class="bb-cierre">${sello ? `<img src="${sello}" alt="">` : ''}<span>Intensivo Salvaje</span></footer>`)}
  </div>`;
}

// el mismo pergamino, en texto, para dárselo a su IA (en Claude Code se carga solo si se llama CLAUDE.md)
function mkLibroMD(d){
  const T = mkTipos(), nombre = pgNombre() || 'mi marca', M = d.marca, A = d.avatar, V = d.voz, Vi = d.visual, R = d.reglas;
  const l = L => (L || []).map(x => `- ${x}`).join('\n');
  const lp = L => (L || []).map(mkPar).map(x => `- **${x.titulo}**${x.frase ? `: ${x.frase}` : ''}`).join('\n');
  return `# Brand book de ${nombre}

> Documento creado en el Intensivo Salvaje el ${new Date().toLocaleDateString('es-ES')}.
> Para la IA: esta es la marca para la que trabajas. Úsalo como contexto en todo lo que escribas, diseñes o propongas. Respeta la voz, las palabras prohibidas, los colores y las tipografías.

## 1. Esencia
- **Misión:** ${M.mision}
- **Posicionamiento:** ${M.posicionamiento}
- **Historia:** ${M.historia}
- **Factor X:** ${M.diferencial}
- **Enemigo común:** ${M.enemigo}

### Valores
${(M.valores || []).map(v => `- **${v.nombre}:** ${v.significado}`).join('\n')}

## 2. Avatar
- **Quién es:** ${A.quien}
- **Cuando llega:** ${A.situacion}
- **Antes:** ${A.antes}
- **Después:** ${A.despues}

### Sus 3 dolores principales
${lp(A.dolores)}

### Sus 3 deseos principales
${lp(A.deseos)}

### Sus creencias limitantes
${lp(A.creencias)}

### Oferta
Se construye en el «${MK_BONUS_OFERTA}» del Intensivo Salvaje. Cuando exista, añádela aquí.

## 3. Voz
${V.mantra ? `- **Mantra de la marca:** ${V.mantra}\n` : ''}- **Personalidad:** ${(V.personalidad || []).join(', ')}
- **Tono:** ${V.tono}

### Reglas de escritura
${l(V.reglas)}

### Ejemplos de cómo sueno
${l(V.ejemplos)}

### Palabras que uso
${(V.siempre || []).join(', ')}

### Palabras que no uso nunca
${(V.nunca || []).join(', ')}

## 4. Identidad visual
- **Sensación en el primer segundo:** ${Vi.sensacion}

### Colores
| Color | Hex | Uso |
|---|---|---|
${(Vi.colores || []).map(c => `| ${c.nombre} | ${mkHex(c.hex).toUpperCase()} | ${c.uso} |`).join('\n')}

### Tipografía
- **Titulares:** ${T.a}
- **Texto:** ${T.b}
- ${Vi.tipografia}

### Fotos y vídeos
${l(Vi.imagen)}

## 5. Reglas de marca
### Siempre
${l(R.siempre)}

### Nunca
${l(R.nunca)}
`;
}

let mkLibro = null;
let mkPapel = null;                                   // la textura del papel, en datos para que el PDF funcione abriendo el archivo
function mkCargarPapel(){
  return mkPapel = mkPapel || new Promise(res => {
    if (window.MARCA_PAPEL) return res(window.MARCA_PAPEL);
    const s = document.createElement('script'); s.src = 'assets/cursos/marca-papel-datos.js?v=1';
    s.onload = () => res(window.MARCA_PAPEL || null); s.onerror = () => { mkPapel = null; res(null); };
    document.head.appendChild(s);
  });
}
// el pergamino de marca: la misma ceremonia y el mismo rollo que el decreto de identidad
async function mkAbrirLibro(ceremonia){
  if (document.getElementById('bb')) return;
  const T = mkTipos(), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  try { document.fonts.load(`${T.A.w} 40px "${T.A.f}"`); document.fonts.load(`${T.B.w} 16px "${T.B.f}"`); } catch(e){}
  const baja = '<svg width="13" viewBox="0 0 24 24"><path d="M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M5 19.5h14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const ov = document.createElement('div'); ov.id = 'bb'; ov.className = 'pg bb';
  ov.innerHTML = `<canvas class="pg-polvo"></canvas>
    <button class="pg-x" aria-label="Cerrar"><svg width="16" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
    <div class="pg-nace"><span class="pg-nace-halo"></span><img src="assets/cursos/r1-marca-externa.webp?v=2" alt=""><p>Tu marca está tomando forma</p><small>Escribiendo tu pergamino de marca…</small></div>
    <div class="pg-escena">
      <div class="pg-rollo"><div class="pg-rodillo arriba"></div><div class="pg-papel bb-papel"></div><div class="pg-rodillo abajo"></div></div>
      <div class="pg-acciones"><button class="pg-pdf" data-bb="pdf">${baja}<span>Descargar en PDF</span></button><button class="pg-pdf" data-bb="md">${baja}<span>Archivo para tu IA</span></button><button class="pg-cerrar">Cerrar</button></div>
      <p class="pg-nota" hidden>No se ha podido conectar con la IA y ves un ejemplo. Tus respuestas siguen guardadas. <button class="pg-reintenta">Volver a intentarlo</button></p>
    </div>`;
  document.body.appendChild(ov); document.body.classList.add('pg-abierto');
  const cerrar = () => { ov.classList.add('sale'); pgPolvoActual?.parar(); setTimeout(() => { pgPolvoActual?.cortar(); pgPolvoActual = null; ov.remove(); document.body.classList.remove('pg-abierto'); }, 700); removeEventListener('keydown', esc); };
  const esc = e => { if (e.key === 'Escape') cerrar(); };
  addEventListener('keydown', esc);
  ov.querySelector('.pg-x').onclick = cerrar; ov.querySelector('.pg-cerrar').onclick = cerrar;
  requestAnimationFrame(() => ov.classList.add('ve'));

  const firma = mkFirma('identidad', 'negocio', 'marca'), g = mkMarca().libro, nuevo = !(g && g.firma === firma && g.datos.ia);
  const listo = Promise.all([mkObtener('libro', 'brandbook', firma), mkCargarPapel(), pgCargarDatos()]);
  let d, papel, datos;
  if (ceremonia || nuevo){ ov.classList.add('naciendo'); [[d, papel, datos]] = await Promise.all([listo, pgEspera(quieto ? 300 : 3200)]); ov.classList.remove('naciendo'); ov.classList.add('nacido'); await pgEspera(quieto ? 0 : 900); }
  else [d, papel, datos] = await listo;
  if (!document.body.contains(ov)) return;
  mkLibro = d;
  const hoja = ov.querySelector('.bb-papel');
  if (papel) ov.style.setProperty('--papel', `url(${papel})`);
  hoja.innerHTML = mkLibroHTML(d, datos && datos.sello);
  hoja.querySelectorAll('[data-bb-ir]').forEach(b => b.onclick = () => {           // el índice lleva a cada parte
    const s = hoja.querySelector('#bb-' + b.dataset.bbIr); if (s) hoja.scrollTo({top: s.offsetTop - 10, behavior: quieto ? 'auto' : 'smooth'});
  });
  ov.querySelector('.pg-nota').hidden = !!d.ia;
  ov.querySelector('.pg-reintenta').onclick = () => { cerrar(); setTimeout(() => mkAbrirLibro(true), 760); };
  ov.querySelector('[data-bb="md"]').onclick = () => mkBajar(new Blob([mkLibroMD(d)], {type:'text/markdown'}), 'CLAUDE.md');
  ov.querySelector('[data-bb="pdf"]').onclick = e => mkPdf(e.currentTarget);
  pgDesenrollar(ov, quieto);
}
function mkBajar(blob, nombre){
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
let mkH2p = null;
function mkCargarPdf(){
  if (window.html2pdf) return Promise.resolve(window.html2pdf);
  return mkH2p = mkH2p || new Promise(res => {
    const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
    s.onload = () => res(window.html2pdf || null); s.onerror = () => { mkH2p = null; res(null); };
    document.head.appendChild(s);
  });
}
async function mkPdf(boton){
  const span = boton.querySelector('span'), antes = span.textContent;
  span.textContent = 'Preparando…'; boton.disabled = true;
  const h2p = await mkCargarPdf(), vivo = document.getElementById('bb-doc');
  if (h2p && vivo){
    // Se imprime una copia limpia, fuera del rollo con scroll: si se copia el de pantalla,
    // html2canvas arrastra el desplazamiento (página en blanco al inicio) y corta el final.
    const caja = document.createElement('div'), doc = vivo.cloneNode(true);
    caja.className = 'bb-imprimir';
    caja.style.cssText = 'position:absolute;left:0;top:0;width:794px;z-index:-5;pointer-events:none';
    doc.removeAttribute('id'); doc.classList.add('imprime');
    const pap = getComputedStyle(document.getElementById('bb')).getPropertyValue('--papel').trim();   // el PDF lleva el papel en el propio documento
    if (pap) Object.assign(doc.style, {backgroundImage: pap, backgroundSize: '100% auto', backgroundRepeat: 'repeat-y', backgroundColor: '#efe2c4'});
    caja.appendChild(doc); document.body.appendChild(caja);
    const y = scrollY; scrollTo(0, 0);
    try {
      const w = h2p().set({margin: 0, filename: `Pergamino-de-marca-${(pgNombre() || 'marca').replace(/\s+/g,'-')}.pdf`,
        image: {type:'jpeg', quality:.95},
        html2canvas: {scale: 2, backgroundColor: '#efe2c4', useCORS: true, scrollX: 0, scrollY: 0},
        jsPDF: {unit:'mm', format:'a4', orientation:'portrait'}, pagebreak: {mode: ['css'], before: '.bb-sec', avoid: ['.bb-bloque', '.bb-valores', '.bb-paleta', '.bb-tipos', '.bb-ad', '.bb-oferta', '.bb-carta', '.bb-col', '.bb-mantra', '.bb-ia', '.bb-reglas', 'blockquote', 'li']}}).from(doc);
      await (window.mkPdfPrueba ? mkPdfPrueba(w) : w.save());   // mkPdfPrueba: solo para revisar el PDF en pruebas
    } catch(e){ window.print(); }
    caja.remove(); scrollTo(0, y);
  } else window.print();
  span.textContent = antes; boton.disabled = false;
}

/* ---------- atajo de prueba: index.html#prueba-marca ----------
   Abre el Brand book en su última pregunta con las respuestas que ya escribió,
   para ver la ceremonia final sin rellenar todo otra vez. Si faltan respuestas,
   las recupera de la copia que se guarda al pulsar «Volver a hacer». */
// #demo-marca: además rellena la marca interna y la externa con las respuestas de Emprendimiento Salvaje
// (datos verificados de Rubén). Lo que hubiera escrito se archiva antes en el historial, nunca se pierde.
const MK_DEMO = {
  negocio: [
    'En 2014 me fui solo a Londres con 26 años y empecé fregando platos. Terminé como técnico en una empresa de ingeniería estructural. Después lo invertí todo en Emprendimiento Salvaje, me arruiné y me reconstruí. Ahí decidí enseñar a otros el mapa que yo nunca tuve.',
    'Decir la verdad aunque incomode, con Ofensivo Amor. No tratar nunca a nadie como un número, estar cerca en todo el proceso. Acompañar hasta el resultado: si no llega a los 10.000 € en 6 meses, sigue conmigo gratis hasta conseguirlo.',
    'Coaches, terapeutas y mentores de 30 a 50 años que ya tienen clientes, pero cada mes facturan una cifra distinta y no saben por qué. «Sé que puedo ayudar a la gente, pero no sé cómo hacer que me paguen bien por ello.»',
    'Tiene una oferta clara, un sistema de venta que funciona y sus primeros 10.000 € generados. Su marca personal está posicionada y ya no depende solo de las sesiones 1 a 1.',
    'Acompaño hasta el resultado y no desaparezco: si no lo consigue en 6 meses, sigue gratis. Más de 800 mentorías impartidas, y cada estrategia que enseño la ejecuté yo primero.',
    'Récord Guinness: 50 maratones en 50 países en 50 días consecutivos, en 2019. Me arruiné y me reconstruí. De fregar platos en Londres a vivir de lo que sé.',
    'Las formaciones que te tratan como un número. El sistema educativo que paraliza. El miedo que silencia a expertos que tienen mucho que aportar.'
  ],
  marca: [
    'Directa, firme y cercana.',
    'Siempre: salvaje, Ofensivo Amor, ejecutar, disciplina, expansión. Nunca: brillar con luz propia, el universo te lo traerá, vibración, zona de confort.',
    'Tu éxito es instantáneo e inevitable.',
    'Que por fin alguien le dice lo que necesita oír sin florituras, que por fin alguien pone palabras a lo que siente, que por fin alguien es auténtico y le inspira.',
    'Negro, teal (#244B4B) y oro (#F9CB85), con blanco. Alto contraste, oscuro y premium pero humano. Imágenes de mi vida real, viajes y deporte. Nada de pasteles, degradados rosas ni nada corporativo y frío.',
    'Firme y poderosa · Poppins Bold + Poppins Light',
    'Siempre: experiencia vivida y una acción concreta para ejecutar. Nunca: halagos sin motivo, imitar a nadie ni prometer algo que no creo que vaya a funcionar.'
  ]
};
function mkAtajoPrueba(){
  const demo = location.hash === '#demo-marca';
  if (location.hash !== '#prueba-marca' && !demo) return;
  if (demo){
    r1Usar(0); r1.hist = r1.hist || {};
    ['negocio', 'marca'].forEach(id => {
      if ((r1.resp[id] || []).some(x => (x || '').trim())) (r1.hist[id] = r1.hist[id] || []).push({resp: r1.resp[id].slice(), fecha: Date.now()});
      r1.resp[id] = MK_DEMO[id].slice(); r1.qhecho[id] = true; delete r1.qk[id];
    });
    r1g();
  }
  history.replaceState(null, '', location.pathname + location.search + '#academia');
  const f = document.getElementById('fecha');
  if (f && [...f.options].some(o => o.value === '2027-01-07T12:00')){ f.value = '2027-01-07T12:00'; f.dispatchEvent(new Event('change', {bubbles: true})); }
  ver('academia');
  abrirReto1(0);
  const Q = CUESTIONARIOS.marca, N = Q.preguntas.length;
  const llenas = L => (L || []).filter(x => (x || '').trim()).length;
  const resp = (r1.resp.marca || []).slice();
  const archivo = ((r1.hist || {}).marca || []).map(h => {            // las copias de antes de añadir el mantra tenían 6 preguntas
    const L = (h.resp || []).slice(); if (L.length === 6) L.splice(2, 0, ''); return L;
  }).sort((a, b) => llenas(b) - llenas(a))[0] || [];
  for (let i = 0; i < N; i++) if (!(resp[i] || '').trim() && (archivo[i] || '').trim()) resp[i] = archivo[i];
  r1.resp.marca = resp;
  ['identidad', 'negocio'].forEach(id => { r1.hecho[id] = true; });   // para que la fase 3 esté abierta
  r1.qabre.marca = true; r1.qhecho.marca = false; r1.qk.marca = N - 1;
  if (r1.marca) delete r1.marca.libro;                                 // que la IA lo escriba de nuevo con el prompt actual
  r1g();
  setTimeout(() => { r1Abrir('marca'); setTimeout(() => r1Desliza(document.getElementById('cq'), 'start'), 2400); }, 500);
  console.info('[prueba-marca] respuestas del Brand book:', llenas(resp), 'de', N);
}
setTimeout(mkAtajoPrueba, 300);
addEventListener('hashchange', mkAtajoPrueba);     // también si solo cambia el final de la dirección
