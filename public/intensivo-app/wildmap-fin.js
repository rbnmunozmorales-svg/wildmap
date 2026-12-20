/* =========================================================
   EL PUENTE DE WILDMAP · segunda parte, después del simulador.

   · Recuerda la última pantalla y la reabre al volver.
   · Marca la bienvenida como vista (el botón solo se activa al terminar
     el vídeo; si vuelve, ya no se le bloquea).
   · Pone los vídeos reales donde el simulador tiene el marcador, en
     cuanto se rellenan en contenido.js (VIDEOS). Mientras estén a null
     se ve exactamente el simulador.
   ========================================================= */
(function () {
  'use strict'
  if (!window.WM) return
  var V = (typeof VIDEOS !== 'undefined' && VIDEOS) || {}

  // ---------- vídeos ----------
  function idYoutube(ref) {
    var m = String(ref).match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([\w-]{11})/)
    if (m) return m[1]
    return /^[\w-]{11}$/.test(String(ref)) ? String(ref) : null
  }
  var estilo = document.createElement('style')
  estilo.textContent =
    '.pantalla-vid.wm-con-video,.video.wm-con-video{display:block;overflow:hidden;padding:0}' +
    '.wm-video{position:absolute;inset:0;width:100%;height:100%;border:0;display:block;background:#000;z-index:3}' +
    '.pantalla-vid.wm-con-video{position:relative}'
  document.head.appendChild(estilo)

  var originales = new WeakMap()
  /** Pone (o quita) el vídeo en un hueco. alTerminar solo para la bienvenida. */
  function ponVideo(caja, ref, alTerminar) {
    if (!caja) return
    if (!originales.has(caja)) originales.set(caja, caja.innerHTML)
    var previo = caja.querySelector('.wm-video')
    if (previo && previo.dataset.ref === String(ref || '')) return
    if (!ref) {
      if (previo) { caja.innerHTML = originales.get(caja); caja.classList.remove('wm-con-video') }
      return
    }
    var yt = idYoutube(ref), el
    if (yt && alTerminar) {
      el = document.createElement('div')
      cargarYT(function () {
        new YT.Player(el, { videoId: yt, playerVars: { autoplay: 1, rel: 0, modestbranding: 1, playsinline: 1 },
          events: { onStateChange: function (e) { if (e.data === 0) alTerminar() } } })
      })
    } else if (yt) {
      el = document.createElement('iframe')
      el.src = 'https://www.youtube-nocookie.com/embed/' + yt + '?rel=0&modestbranding=1&playsinline=1'
      el.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen'
      el.allowFullscreen = true
    } else {
      el = document.createElement('video')
      el.src = ref; el.controls = true; el.playsInline = true; el.preload = 'metadata'
      if (alTerminar) { el.autoplay = true; el.addEventListener('ended', alTerminar) }
    }
    el.className = 'wm-video'; el.dataset.ref = String(ref)
    caja.innerHTML = ''; caja.appendChild(el); caja.classList.add('wm-con-video')
  }
  var ytCola = null
  function cargarYT(f) {
    if (window.YT && window.YT.Player) return f()
    if (!ytCola) {
      ytCola = []
      window.onYouTubeIframeAPIReady = function () { ytCola.forEach(function (g) { g() }) }
      var s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(s)
    }
    ytCola.push(f)
  }

  // la clase abierta de una semana
  var pintar0 = window.pintar
  window.pintar = function () {
    pintar0.apply(this, arguments)
    try { ponVideo(document.querySelector('#fase .pantalla-vid'), (V.clases || {})[faseElegida + '-' + claseElegida]) } catch (e) {}
  }
  // un extra, un bonus o la grabación de un directo
  var pintarDetalle0 = window.pintarDetalle
  window.pintarDetalle = function () {
    pintarDetalle0.apply(this, arguments)
    try {
      var d = detalle, ref = null
      if (d.v === 'directos') ref = (V.directos || {})[d.i]
      else if (d.v === 'aura') ref = (V.aura || {})[AURA[d.i] && AURA[d.i].f]
      else { var L = V[d.v] || {}; ref = L[d.i + '-' + d.k] || (d.k === 0 ? L[d.i] : null) }
      ponVideo(document.getElementById('det-pant'), ref)
    } catch (e) {}
  }

  // ---------- la bienvenida ----------
  function bienVista() {
    WM.guardar('is-bienvenida', { visto: true, fecha: Date.now() })
    document.getElementById('bien-btn').disabled = false
    document.getElementById('bien-aviso').classList.add('fuera')
  }
  var bienReset0 = window.bienReset, bienVer0 = window.bienVer
  window.bienReset = function () {
    bienReset0()
    var b = WM.leer('is-bienvenida')
    if (b && b.visto) { document.getElementById('bien-btn').disabled = false; document.getElementById('bien-aviso').classList.add('fuera') }
  }
  window.bienVer = function () {
    if (V.bienvenida) {
      var caja = document.getElementById('bien-video')
      caja.onclick = null
      ponVideo(caja, V.bienvenida, bienVista)
      return
    }
    bienVer0()   // sin vídeo todavía: el simulador hace la vista previa de 5 s
  }
  document.getElementById('bien-btn').addEventListener('click', function () {
    if (!this.disabled) WM.guardar('is-bienvenida', { visto: true, fecha: Date.now() })
  }, true)
  if (document.getElementById('bienvenida').classList.contains('activa')) window.bienReset()

  // ---------- el formulario «antes de entrar» ----------
  // Si la persona se fue a mitad del formulario, la academia arranca ya en
  // él. Pero ese arranque ocurre antes de que cargue antes.js, así que aquí,
  // con todo cargado, se abre de verdad (en su pregunta y con sus respuestas).
  if (document.getElementById('antes').classList.contains('activa') && typeof antesAbrir === 'function') antesAbrir()

  // ---------- la última pantalla ----------
  var mostrar0 = window.mostrar
  window.mostrar = function (v) {
    mostrar0.apply(this, arguments)
    try {
      var u = { v: v }
      if (v === 'parada') { u.fase = faseElegida; u.clase = claseElegida }
      if (v === 'reto') u.reto = retoAbierto
      if (v === 'detalle') u.detalle = detalle
      WM.guardar('is-ultima', u)
    } catch (e) {}
  }
  try {
    var u = WM.leer('is-ultima') || {}
    if (document.getElementById('academia').classList.contains('activa')) {
      if (u.v === 'parada' && typeof u.fase === 'number' && abierta(u.fase)) {
        faseElegida = u.fase; claseElegida = u.clase; pintar(); mostrar0('parada')
      } else if (u.v === 'reto' && typeof u.reto === 'number' && RETOS[u.reto] && abierta(RETOS[u.reto].fase)) {
        retoDesde = 'retos'; abrirReto(u.reto)
      } else if (u.v === 'detalle' && u.detalle && u.detalle.v) {
        detalle = u.detalle; pintarDetalle(); mostrar0('detalle')
      }
    }
  } catch (e) {}
})()
