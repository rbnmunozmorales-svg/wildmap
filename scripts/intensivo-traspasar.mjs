#!/usr/bin/env node
/**
 * TRASPASO NOCTURNO · del simulador del Intensivo a WildMap.
 *
 *   node scripts/intensivo-traspasar.mjs [carpeta-del-simulador]
 *
 * La academia de WildMap ES el simulador de Rubén: mismo HTML, mismo CSS,
 * mismo JavaScript. Este script lo copia y lo adapta en tres piezas:
 *
 *   1. public/intensivo-app/                  los .js, .css y assets/ tal cual
 *   2. src/features/intensivo/academia/plantilla.html
 *        el index.html sin la barra del simulador, con el puente de
 *        WildMap (wildmap.js) y un hueco donde entra el contenido.
 *   3. src/features/intensivo/academia/contenido.js
 *        S, NOMBRES, ABRE, DIRECTOS, AURA, RETOS, EXTRAS_INFO, BONUS_INFO…
 *        copiados con la misma forma que en el simulador. Lo que hay debajo
 *        de la marca «SOLO WILDMAP» (los vídeos) se conserva siempre.
 *
 * Si el simulador cambia tanto que algo no se encuentra, el script PARA y
 * dice qué falta, en vez de dejar una academia a medias.
 */
import fs from 'node:fs'
import path from 'node:path'

const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const SIM = path.resolve(
  process.argv[2] ||
    '/Users/salvaje/Documents/Emp. Salvaje HQ/Producto/7. INTENSIVO SALVAJE/simulador',
)
const PUBLICO = path.join(RAIZ, 'public/intensivo-app')
const ACADEMIA = path.join(RAIZ, 'src/features/intensivo/academia')

/** Las constantes de contenido del index.html, en este orden. */
const CONTENIDO = [
  'S', 'NOMBRES', 'ABRE', 'DIRECTOS', 'AURA', 'INICIO', 'FIN_IS',
  'RETOS', 'EXTRAS_INFO', 'BONUS_INFO',
]
const MARCA_INI = '// ===== DESDE EL SIMULADOR · lo escribe scripts/intensivo-traspasar.mjs, no lo edites aquí ====='
const MARCA_FIN = '// ===== SOLO WILDMAP · esto se conserva en cada traspaso ====='

function parar(msg) {
  console.error(`\n⛔ ${msg}\n   No se ha cambiado nada a medias: revisa el simulador y vuelve a lanzarlo.\n`)
  process.exit(1)
}

/** Recorre JS desde `ini` hasta el final de la sentencia (`;` o salto de línea a profundidad 0). */
function finDeSentencia(js, ini) {
  let prof = 0
  let i = ini
  let cad = null
  while (i < js.length) {
    const c = js[i]
    if (cad) {
      if (c === '\\') { i += 2; continue }
      if (c === cad) cad = null
      i++
      continue
    }
    if (c === '"' || c === "'" || c === '`') { cad = c; i++; continue }
    if (c === '/' && js[i + 1] === '/') { while (i < js.length && js[i] !== '\n') i++; continue }
    if (c === '(' || c === '[' || c === '{') prof++
    else if (c === ')' || c === ']' || c === '}') prof--
    else if (prof === 0 && c === ';') return i + 1
    else if (prof === 0 && c === '\n') {
      const resto = js.slice(i + 1).match(/^\s*(\S)/)
      if (!resto || resto[1] !== '.') return i
    }
    i++
  }
  return i
}

// ---------- 0 · lo que hay ----------
const indexHtml = path.join(SIM, 'index.html')
if (!fs.existsSync(indexHtml)) parar(`No encuentro ${indexHtml}`)
let html = fs.readFileSync(indexHtml, 'utf8')

// ---------- 1 · el script de la academia y su contenido ----------
const abre = html.search(/<script>\s*\n/)
const cierra = html.indexOf('</script>', abre)
if (abre < 0 || cierra < 0) parar('No encuentro el <script> principal del index.html')
const iniJs = html.indexOf('>', abre) + 1
let js = html.slice(iniJs, cierra)

const trozos = []
for (const nombre of CONTENIDO) {
  const m = new RegExp(`^const ${nombre}\\s*=`, 'm').exec(js)
  if (!m) parar(`No encuentro «const ${nombre} =» en el index.html`)
  const fin = finDeSentencia(js, m.index + m[0].length)
  trozos.push({ nombre, ini: m.index, fin, texto: js.slice(m.index, fin).trim().replace(/;?$/, ';') })
}
const primero = Math.min(...trozos.map((t) => t.ini))
for (const t of [...trozos].sort((a, b) => b.ini - a.ini)) {
  js = js.slice(0, t.ini) + (t.ini === primero ? '/*@@CONTENIDO@@*/' : '') + js.slice(t.fin)
}

// arranque: en WildMap no hay pantalla de pago ni barra de simulación
const ARRANQUE = /pintar\(\); mostrar\("camino"\);\s*\nver\(location\.hash\.slice\(1\) \|\| 'pago'\);/
if (!ARRANQUE.test(js)) parar('Ha cambiado el arranque del index.html (pintar(); mostrar("camino"); ver(...))')
js = js.replace(ARRANQUE, 'pintar(); mostrar(window.WM ? WM.vistaInicial() : "camino");\nver(window.WM ? WM.pantallaInicial() : "bienvenida");')

html = html.slice(0, iniJs) + js + html.slice(cierra)

// ---------- 2 · la plantilla ----------
const SIMBAR = /<!-- barra del simulador -->\s*<div class="sim">[\s\S]*?<\/div>/
if (!SIMBAR.test(html)) parar('No encuentro la barra del simulador (<div class="sim">)')
html = html.replace(SIMBAR, '<input type="hidden" id="fecha" value="">')
html = html.replace(/<title>[^<]*<\/title>/, '<title>Intensivo Salvaje</title>')
html = html.replace(
  /<head>/,
  '<head>\n<base href="/intensivo-app/">\n<meta name="robots" content="noindex,nofollow">',
)
html = html.replace(
  /<script>\s*\n/,
  (m) => `<script>window.__WM = /*@@WM@@*/null;</script>\n<script src="wildmap.js?v=@@V@@"></script>\n${m}`,
)
html = html.replace(/<\/body>/, '<script src="wildmap-fin.js?v=@@V@@"></script>\n</body>')

// ---------- 3 · los ficheros que carga ----------
const refs = [...html.matchAll(/(?:src|href)="([a-z0-9-]+\.(?:js|css))(?:\?[^"]*)?"/gi)].map((m) => m[1])
const copiar = [...new Set(refs)].filter((f) => !f.startsWith('wildmap'))
for (const f of copiar) if (!fs.existsSync(path.join(SIM, f))) parar(`El index.html carga ${f} y no existe`)

// todo listo: ahora sí se escribe
fs.mkdirSync(PUBLICO, { recursive: true })
fs.mkdirSync(ACADEMIA, { recursive: true })
for (const f of copiar) {
  let txt = fs.readFileSync(path.join(SIM, f), 'utf8')
  // las IA del reto: en WildMap van al propio servidor, no a wildmap.es
  txt = txt.replace(/\(new URLSearchParams\(location\.search\)\.get\('ia'\) \|\| 'https:\/\/wildmap\.es'\)/g, 'location.origin')
  fs.writeFileSync(path.join(PUBLICO, f), txt)
}
// Los .js que el index.html no carga (perfil.js, boceto…) no se copian:
// no forman parte de la academia hasta que Rubén los enchufe.
function copiarCarpeta(de, a) {
  fs.mkdirSync(a, { recursive: true })
  for (const e of fs.readdirSync(de, { withFileTypes: true })) {
    if (e.name.startsWith('.') || /-original\./.test(e.name)) continue
    const o = path.join(de, e.name)
    const d = path.join(a, e.name)
    if (e.isDirectory()) copiarCarpeta(o, d)
    else fs.copyFileSync(o, d)
  }
}
copiarCarpeta(path.join(SIM, 'assets'), path.join(PUBLICO, 'assets'))
fs.writeFileSync(path.join(ACADEMIA, 'plantilla.html'), html)

// ---------- 4 · contenido.js ----------
const destino = path.join(ACADEMIA, 'contenido.js')
let soloWildmap = `${MARCA_FIN}
// Lo que el simulador no tiene. Cada hueco a null se ve como en el
// simulador (el marcador con el botón de play). Pon aquí el enlace de
// YouTube (o el id) o la URL de un .mp4 y la academia lo reproduce.
const VIDEOS = {
  bienvenida: null,                 // el botón se activa al terminar este vídeo
  clases: {},                       // '0-0': semana 1, clase 1 …
  directos: {},                     // 0: grabación del Directo 1 …
  aura: {},                         // '2027-02-03': grabación de ese miércoles
  extras: {},                       // '0': Extra 1 · '0-2': Extra 1, clase 3
  bonus: {},                        // '2-0': Bonus 3, clase 1 …
};
`
if (fs.existsSync(destino)) {
  const viejo = fs.readFileSync(destino, 'utf8')
  const k = viejo.indexOf(MARCA_FIN)
  if (k >= 0) soloWildmap = viejo.slice(k)
}
fs.writeFileSync(
  destino,
  `/* eslint-disable */
// EL CONTENIDO DE LA ACADEMIA DEL INTENSIVO · un solo archivo.
// Misma forma que el index.html del simulador. Lo de arriba se copia
// solo cada noche con «node scripts/intensivo-traspasar.mjs».
${MARCA_INI}
${trozos.map((t) => t.texto).join('\n')}

${soloWildmap}`,
)

console.log(`✓ Traspaso hecho desde ${SIM}`)
console.log(`  ${copiar.length} ficheros de código, assets/, plantilla.html y contenido.js`)
