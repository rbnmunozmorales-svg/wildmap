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
    // El vídeo entero, sin recortar (Rubén, 20 dic 2026): la caja de la
    // bienvenida no se encoge (16:9 exacto); mientras suena crece hasta lo
    // que quepa en la pantalla, y si no cabe todo se baja hasta el botón.
    'video.wm-video.wm-cubre{object-fit:contain}' +
    '#bien-video{flex-shrink:0;height:auto;width:min(860px,100%,calc((100svh - 450px) * 16 / 9))}' +
    '#bienvenida.activa{height:auto;overflow-x:hidden;overflow-y:visible}' +
    '#bien-video.wm-con-video{width:min(860px,100%,calc((100svh - 48px) * 16 / 9))}' +
    '#antes.solo-ig #an-atras{visibility:hidden!important}' +
    '.pantalla-vid.wm-con-video{position:relative}' +
    '.r1-player.wm-r1-vid{cursor:default;display:block}.r1-player.wm-r1-vid .wm-video,.r1-player.wm-r1-vid iframe{position:absolute;inset:0;width:100%;height:100%;border:0}' +
    // la grabación aún no está: un aviso en lugar del play
    '.pantalla-vid.wm-con-pronto{position:relative;overflow:hidden}.wm-con-pronto>.play{display:none}' +
    '.wm-pronto{position:absolute;inset:0;z-index:3;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:24px;text-align:center;background:rgba(4,10,10,.62);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)}' +
    '.wm-pronto .ico{width:54px;height:54px;border-radius:50%;display:grid;place-items:center;border:1px solid rgba(249,203,133,.45);box-shadow:0 0 26px rgba(249,203,133,.18)}' +
    '.wm-pronto b{font-size:17px;font-weight:600;letter-spacing:-.2px;background:var(--oro-grad);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}' +
    '.wm-pronto span{font-size:13px;color:rgba(255,255,255,.72);max-width:340px;line-height:1.5}' +
    // descarga bajo el vídeo
    '.wm-descarga{display:flex;align-items:center;gap:16px;flex-wrap:wrap;padding:18px 4px 22px;border-bottom:1px solid var(--filete)}' +
    '.wm-descarga .btn{padding:14px 28px;font-size:14px}' +
    '.wm-descarga small{font-size:12.5px;color:var(--gris)}' +
    'body.oscuro #vista-detalle .wm-descarga{border-bottom-color:rgba(255,255,255,.08)}' +
    'body.oscuro #vista-detalle .wm-descarga small{color:#9b9587}' +
    // verde metalizado (el de lo terminado): grupo de WhatsApp y «Marcar como terminado»
    '.btn-verde{background:linear-gradient(135deg,#0b3a22 0%,#2f8f5c 22%,#145a3a 44%,#7fd3a5 60%,#1d6b45 80%,#3fa872 100%);color:#fff;text-shadow:0 1px 2px rgba(0,30,15,.55);box-shadow:0 0 18px rgba(79,191,131,.18),0 6px 18px rgba(20,90,55,.32),inset 0 1px 0 rgba(255,255,255,.28)}' +
    '.btn-verde:hover{filter:brightness(1.08);transform:translateY(-1px)}' +
    '#det-term{padding:10px 20px;font-size:12.5px;gap:8px}' +
    '.wm-grupo{margin-top:clamp(12px,2.2vh,22px);padding:12px 26px;font-size:14px;flex-shrink:0}' +
    '.wm-grupo+.btn{margin-top:clamp(10px,1.8vh,18px)!important}' +
    '#bien-video{width:min(860px,100%,calc((100svh - 520px) * 16 / 9))}' +
    '@media (max-width:600px){.wm-grupo{width:100%;max-width:380px}}' +
    '@media (max-width:860px){.wm-descarga .btn{width:100%}.wm-descarga small{width:100%;text-align:center}.wm-pronto b{font-size:15px}.wm-pronto span{font-size:12px}.wm-pronto .ico{width:44px;height:44px}}'
  document.head.appendChild(estilo)

  var originales = new WeakMap()
  /** Pone (o quita) el vídeo en un hueco. alTerminar solo para la bienvenida. */
  function ponVideo(caja, ref, alTerminar) {
    if (!caja) return
    if (!originales.has(caja)) originales.set(caja, caja.innerHTML)
    var previo = caja.querySelector('.wm-video')
    if (previo && previo.dataset.ref === String(ref || '')) return
    if (ref !== 'pronto') caja.classList.remove('wm-con-pronto')
    if (!ref) {
      if (previo) { caja.innerHTML = originales.get(caja); caja.classList.remove('wm-con-video') }
      return
    }
    if (ref === 'pronto') {
      if (previo || !caja.querySelector('.wm-pronto')) {
        caja.innerHTML = originales.get(caja)
        var av = document.createElement('div'); av.className = 'wm-pronto wm-video'; av.dataset.ref = 'pronto'
        av.innerHTML = '<i class="ico"><svg width="22" viewBox="0 0 24 24" fill="none" stroke="#F9CB85" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 2"/></svg></i>' +
          '<b>La grabación estará aquí en breve</b><span>Estamos preparando el vídeo de la formación. Mientras tanto, ya puedes descargar la plantilla.</span>'
        caja.appendChild(av); caja.classList.remove('wm-con-video'); caja.classList.add('wm-con-pronto')
      }
      return
    }
    var yt = idYoutube(ref), el
    if (yt && alTerminar) {
      el = document.createElement('div')
      cargarYT(function () {
        // un instante después: el hueco ya está en la página aunque la API estuviera cargada
        setTimeout(function () {
          new YT.Player(el, { videoId: yt, host: 'https://www.youtube-nocookie.com',
            playerVars: { autoplay: 1, rel: 0, modestbranding: 1, playsinline: 1 },
            events: { onStateChange: function (e) { if (e.data === 0) alTerminar() } } })
        }, 0)
      })
    } else if (yt) {
      el = document.createElement('iframe')
      el.src = 'https://www.youtube-nocookie.com/embed/' + yt + '?rel=0&modestbranding=1&playsinline=1'
      el.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen'
      el.allowFullscreen = true
    } else {
      el = document.createElement('video')
      el.src = ref; el.controls = true; el.playsInline = true; el.preload = 'metadata'
      if (alTerminar) {
        // Safari no siempre avisa del final si arrastran la barra hasta el
        // final (Rubén, 20 dic 2026): se da por visto al llegar a los
        // últimos 1,5 s, se llegue como se llegue.
        var fin = false, alFinal = function () {
          if (fin) return
          var d = el.duration
          if (d && isFinite(d) && el.currentTime >= d - 1.5) { fin = true; alTerminar() }
        }
        el.addEventListener('ended', function () { if (!fin) { fin = true; alTerminar() } })
        ;['timeupdate', 'seeked', 'pause'].forEach(function (t) { el.addEventListener(t, alFinal) })
      }
    }
    el.className = 'wm-video'; el.dataset.ref = String(ref)
    // La bienvenida (vídeo propio): la portada de Rubén se queda tal cual
    // hasta que la tocan; entonces se esconde y el vídeo suena en la misma
    // caja 16:9. play() dentro del mismo toque, para que iPhone lo deje sonar.
    if (alTerminar && !yt) {
      Array.prototype.forEach.call(caja.children, function (c) { c.style.visibility = 'hidden' })
      el.classList.add('wm-cubre')
      caja.appendChild(el); caja.classList.add('wm-con-video')
      try { var pr = el.play(); if (pr && pr.catch) pr.catch(function () {}) } catch (e) {}
      return
    }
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
  // «Marcar vista» (o cualquier repintado) con el vídeo de la clase
  // sonando: el simulador rehace la clase entera y el vídeo volvía a
  // empezar. Si es la misma clase y ya tiene su vídeo puesto, el simulador
  // pinta en una copia escondida y aquí se cambia todo MENOS la pantalla
  // del vídeo, que no sale nunca de la página (sacar un reproductor de
  // YouTube de la página lo reinicia).
  function pintarSinTocarVideo(self, args) {
    var fa = document.getElementById('fase')
    var vid = fa && fa.querySelector('.repro > .pantalla-vid.wm-con-video')
    if (!vid || fa.dataset.clave !== faseElegida + '-' + claseElegida) return false
    var copia = document.createElement('div')
    copia.hidden = true; copia.dataset.clave = fa.dataset.clave
    fa.removeAttribute('id'); copia.id = 'fase'
    fa.parentNode.insertBefore(copia, fa)
    try { pintar0.apply(self, args) } finally { copia.remove(); fa.id = 'fase' }
    var viejo = vid.parentNode, nuevo = copia.querySelector('.repro')
    if (!nuevo) { fa.innerHTML = copia.innerHTML; return true }
    Array.prototype.slice.call(viejo.children).forEach(function (c) { if (c !== vid) c.remove() })
    Array.prototype.slice.call(nuevo.children).forEach(function (c) { if (!c.classList.contains('pantalla-vid')) viejo.appendChild(c) })
    Array.prototype.slice.call(fa.children).forEach(function (c) { if (c !== viejo) c.remove() })
    Array.prototype.slice.call(copia.children).forEach(function (c) { if (c !== nuevo) fa.appendChild(c) })
    return true
  }
  var pintar0 = window.pintar
  window.pintar = function () {
    if (pintarSinTocarVideo(this, arguments)) return
    pintar0.apply(this, arguments)
    try { ponVideo(document.querySelector('#fase .pantalla-vid'), (V.clases || {})[faseElegida + '-' + claseElegida]) } catch (e) {}
  }
  // el vídeo de un paso de los retos (VIDEOS.retos['0-identidad'] …): sustituye
  // a la vista previa del simulador y, al terminar, da el paso por visto igual
  // que ella (Rubén, 23 dic 2026)
  if (typeof window.r1Escena === 'function') {
    var r1Esc0 = window.r1Escena
    window.r1Escena = function () {
      var h = r1Esc0.apply(this, arguments)
      if ((V.retos || {})[R1K + '-' + r1Abierto]) return h.replace('Vista previa · aquí irá el vídeo', 'Ver el vídeo')
      // Fundamentos de marca y Brand book, sin vídeo por ahora: solo el
      // cuestionario (Rubén, 26 dic 2026). Con vídeo en VIDEOS.retos vuelve solo.
      if (R1K === 0 && (r1Abierto === 'negocio' || r1Abierto === 'marca')) {
        return h.replace(/<button class="r1-player[\s\S]*?<\/button>/, '')
      }
      return h
    }
  }
  if (typeof window.r1Reproducir === 'function') {
    var r1Rep0 = window.r1Reproducir
    window.r1Reproducir = function (pl) {
      var id = r1Abierto, ref = (V.retos || {})[R1K + '-' + id]
      if (!ref || !pl) return r1Rep0.apply(this, arguments)
      var caja = document.createElement('div')
      caja.className = 'r1-player wm-r1-vid'
      pl.parentNode.replaceChild(caja, pl)
      ponVideo(caja, ref, function () {
        if (!r1.visto[id]) { r1.visto[id] = true; r1g() }
        if (r1Abierto !== id) return
        var pie = document.querySelector('#r1-esc .r1-esc-pie')
        if (pie) pie.innerHTML = r1Pie(id, true, r1Hecho(id))
      })
    }
  }

  // «Marcar como terminado» en verde metalizado (Rubén, 23 dic 2026)
  if (typeof window.pintarTerm === 'function') {
    var pintarTerm0 = window.pintarTerm
    window.pintarTerm = function () {
      pintarTerm0.apply(this, arguments)
      var b = document.getElementById('det-term')
      if (b && b.classList.contains('btn-gold')) { b.classList.remove('btn-gold'); b.classList.add('btn-verde') }
    }
  }
  // un extra, un bonus o la grabación de un directo
  var pintarDetalle0 = window.pintarDetalle
  window.pintarDetalle = function () {
    pintarDetalle0.apply(this, arguments)
    try {
      var d = detalle, ref = null
      if (d.v === 'directos') ref = (V.directos || {})[d.i]
      else if (d.v === 'aura') ref = (V.aura || {})[AURA[d.i] && AURA[d.i].f]
      else { var L = V[d.v] || {}; ref = L[d.i + '-' + d.k] || L[d.i] || null }
      ponVideo(document.getElementById('det-pant'), ref)
    } catch (e) {}
    try { ponDescarga() } catch (e) {}
    try { ponMasVideos() } catch (e) {}
  }

  // ---------- descargas bajo el vídeo (DESCARGAS en contenido.js) ----------
  function ponDescarga() {
    var info = document.querySelector('#vista-detalle .info-clase')
    if (!info) return
    var viejo = document.getElementById('wm-descarga')
    var D = (typeof DESCARGAS !== 'undefined' && DESCARGAS) || {}, d = detalle
    var f = (d.v === 'extras' || d.v === 'bonus') ? ((D[d.v] || {})[d.i + '-' + d.k] || (D[d.v] || {})[d.i]) : null
    if (!f || f.sin) { if (viejo) viejo.remove(); return }
    if (viejo && viejo.dataset.url === f.url) return
    if (viejo) viejo.remove()
    var c = document.createElement('div'); c.className = 'wm-descarga'; c.id = 'wm-descarga'; c.dataset.url = f.url
    var a = document.createElement('a'); a.className = 'btn btn-gold'; a.href = f.url
    a.setAttribute('download', f.nombre || '')
    a.innerHTML = '<svg width="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/></svg>'
    a.appendChild(document.createTextNode(f.texto || 'Descargar'))
    c.appendChild(a)
    if (f.nota) { var n = document.createElement('small'); n.textContent = f.nota; c.appendChild(n) }
    info.parentNode.insertBefore(c, info.nextSibling)
  }

  // ---------- más vídeos: clases de la lista, no vídeos apilados ----------
  // Rubén, 30 dic 2026: como en la academia de 11.10K, en grande solo el
  // vídeo que se está viendo y debajo la lista con los demás. Cada vídeo
  // de MAS_VIDEOS pasa a ser una clase más del bonus o del extra (la lista
  // «Clase 1 de 2 · Viendo» que ya trae la academia), con su descarga.
  // Se hace una vez al cargar. El «terminado» es del curso entero, así que
  // nadie pierde su progreso por tener una clase más.
  function ponMasVideos() {}
  ;(function () {
    var M = (typeof MAS_VIDEOS !== 'undefined' && MAS_VIDEOS) || {}
    var D = (typeof DESCARGAS !== 'undefined' && DESCARGAS) || {}
    ;['extras', 'bonus'].forEach(function (v) {
      var INFO = v === 'bonus' ? (typeof BONUS_INFO !== 'undefined' ? BONUS_INFO : []) : (typeof EXTRAS_INFO !== 'undefined' ? EXTRAS_INFO : [])
      Object.keys(M[v] || {}).forEach(function (clave) {
        var i = parseInt(clave, 10), c = INFO[i], extra = M[v][clave]
        if (!c || !extra || !extra.length) return
        var lec = c.lecciones ? c.lecciones.slice() : [{ t: c.t }]
        var Vv = V[v] = V[v] || {}, Dv = D[v] = D[v] || {}
        // la primera clase guarda su vídeo y su descarga con su propia clave
        if (lec.length === 1) {
          if (Vv[i + '-0'] == null && Vv[i] != null) Vv[i + '-0'] = Vv[i]
          if (Dv[i + '-0'] == null && Dv[i] != null) Dv[i + '-0'] = Dv[i]
        }
        extra.forEach(function (it) {
          var k = lec.length
          lec.push({ t: it.titulo || c.t, d: it.texto || '' })
          if (it.video) Vv[i + '-' + k] = it.video
          // sin descarga propia, ninguna (que no herede la de la primera)
          Dv[i + '-' + k] = it.descarga || { sin: true }
        })
        c.lecciones = lec
      })
    })
  })()

  // ---------- la bienvenida ----------
  // Bajo el vídeo, el grupo de WhatsApp del Intensivo (Rubén, 23 dic 2026)
  ;(function () {
    var v = document.getElementById('bien-video')
    if (!v || document.getElementById('wm-grupo')) return
    var a = document.createElement('a')
    a.id = 'wm-grupo'; a.className = 'btn btn-verde wm-grupo'
    a.href = 'https://chat.whatsapp.com/CoXCcU3G9OUB3nmKWJoeam'; a.target = '_blank'; a.rel = 'noopener'
    a.innerHTML = '<svg width="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>'
    a.appendChild(document.createTextNode('Entra al grupo de WhatsApp'))
    v.parentNode.insertBefore(a, v.nextSibling)
  })()
  function bienVista() {
    WM.guardar('is-bienvenida', { visto: true, fecha: Date.now() })
    document.getElementById('bien-btn').disabled = false
    document.getElementById('bien-aviso').classList.add('fuera')
  }
  var bienReset0 = window.bienReset, bienVer0 = window.bienVer
  window.bienReset = function () {
    bienReset0()
    // Rubén (26 dic 2026): el botón se puede pulsar desde el principio, sin
    // esperar a que termine el vídeo (al pulsarlo se guarda como vista)
    document.getElementById('bien-btn').disabled = false
    document.getElementById('bien-aviso').classList.add('fuera')
  }
  window.bienVer = function () {
    if (V.bienvenida) {
      var caja = document.getElementById('bien-video')
      caja.onclick = null
      ponVideo(caja, V.bienvenida, bienVista)
      try { caja.scrollIntoView({ block: 'center', behavior: 'smooth' }) } catch (e) {}
      return
    }
    bienVer0()   // sin vídeo todavía: el simulador hace la vista previa de 5 s
  }
  document.getElementById('bien-btn').addEventListener('click', function () {
    if (!this.disabled) WM.guardar('is-bienvenida', { visto: true, fecha: Date.now() })
  }, true)
  if (document.getElementById('bienvenida').classList.contains('activa')) window.bienReset()

  // El panel «Empieza aquí» del camino trae un hueco 16:9 con la portada de
  // Rubén y solo un play. Se vuelve a pintar cada vez que se abre, así que el
  // vídeo se engancha después de camAbrir (camino.js lo reescribe cada noche
  // el traspaso). Suena al tocarlo y se para al cerrar el panel. El botón
  // «He visto la bienvenida» sigue como está.
  if (typeof window.camAbrir === 'function' && V.bienvenida) {
    estilo.textContent += '.panel .vid.wm-bien{cursor:pointer}.panel .vid.wm-con-video{overflow:hidden}'
    var camAbrir0 = window.camAbrir
    window.camAbrir = function (k) {
      camAbrir0.apply(this, arguments)
      if (k !== 'bien') return
      var caja = document.querySelector('#panel-cont .vid')
      if (!caja) return
      caja.classList.add('wm-bien')
      caja.onclick = function () { caja.onclick = null; ponVideo(caja, V.bienvenida, function () {}) }
    }
    var pan = document.getElementById('panel')
    if (pan) new MutationObserver(function () {
      if (pan.classList.contains('abierto')) return
      Array.prototype.forEach.call(pan.querySelectorAll('video.wm-video'), function (v) { try { v.pause() } catch (e) {} })
    }).observe(pan, { attributes: true, attributeFilter: ['class'] })
  }

  // El panel de un directo en el camino trae el mismo hueco con un play de
  // adorno (Dani, 31 dic 2026: «no funciona el play»). Si el directo ya tiene
  // grabación (VIDEOS.directos), al tocar el hueco suena ahí mismo. Al cerrar
  // el panel se quita el vídeo, para que no siga sonando.
  if (typeof window.camAbrir === 'function') {
    estilo.textContent += '.panel .vid.wm-dir{cursor:pointer}.panel .vid.wm-con-video{overflow:hidden}'
    var camAbrirD = window.camAbrir
    window.camAbrir = function (k, i) {
      camAbrirD.apply(this, arguments)
      if (k !== 'dir') return
      var ref = (V.directos || {})[i], d = DIRECTOS[i]
      if (!ref || !d || hoy() < new Date(d.f + 'T00:00')) return
      var caja = document.querySelector('#panel-cont .vid')
      if (!caja) return
      caja.classList.add('wm-dir')
      caja.onclick = function () { caja.onclick = null; ponVideo(caja, ref) }
    }
    var panD = document.getElementById('panel')
    if (panD) new MutationObserver(function () {
      if (panD.classList.contains('abierto')) return
      Array.prototype.forEach.call(panD.querySelectorAll('iframe.wm-video'), function (f) { f.remove() })
    }).observe(panD, { attributes: true, attributeFilter: ['class'] })
  }

  // ---------- el formulario «antes de entrar» ----------
  // Si la persona se fue a mitad del formulario, la academia arranca ya en
  // él. Pero ese arranque ocurre antes de que cargue antes.js, así que aquí,
  // con todo cargado, se abre de verdad (en su pregunta y con sus respuestas).
  //
  // Su nombre va primero (Rubén, 20 dic 2026). Se añade aquí y no en
  // antes.js porque antes.js lo reescribe cada noche el traspaso del
  // simulador. Quien ya tenía respuestas guardadas sin esta pregunta las
  // conserva: se corren un puesto (marca `conNombre`).
  if (typeof AN_PREG !== 'undefined' && typeof anLeer === 'function' && !(AN_PREG[0] && AN_PREG[0].nombre)) {
    AN_PREG.unshift({ t: '¿Cómo te llamas?', ayuda: 'Tu nombre y apellidos, tal y como quieres que te llamemos.', nombre: true })
    var Dn = (window.WM && WM.datos) || window.__WM || {}
    // Solo un nombre de verdad (perfil o Google), nunca el que se deduce del correo.
    var sabido = Dn.nombreReal && String(Dn.nombreReal).indexOf('@') < 0 ? String(Dn.nombreReal) : ''
    var anLeer0 = window.anLeer
    window.anLeer = function () {
      var d = anLeer0()
      if (!d.conNombre) {
        d.resp = [''].concat(d.resp || [])
        if (!d.hecho && d.k) d.k += 1
        d.conNombre = true
      }
      if (!(d.resp[0] || '').trim() && sabido) d.resp[0] = sabido
      // La pregunta de Instagram (Rubén, 20 dic 2026) va justo detrás del
      // nombre. Quien ya tenía respuestas guardadas sin ella las conserva
      // en su sitio: se deja su hueco vacío (marca `conIg`).
      if (!d.conIg && AN_PREG[1] && AN_PREG[1].ig) {
        if (d.resp.length > 1) {
          d.resp.splice(1, 0, '')
          if (!d.hecho && d.k >= 1) d.k += 1
        }
        d.conIg = true
      }
      return d
    }
    try {
      an = anLeer()
      // Lo arreglado (nombre, hueco del Instagram) se guarda ya: si no, al
      // ocultar la pestaña antes.js lo vería distinto y subiría esta copia,
      // que puede ser vieja si mientras tanto respondió en otro dispositivo.
      if (localStorage.getItem(AN_CLAVE) && localStorage.getItem(AN_CLAVE) !== JSON.stringify(an)) anGuardar()
    } catch (e) {}

    var anPintar0 = window.anPintar
    window.anPintar = function () {
      anPintar0.apply(this, arguments)
      if (an.k !== 0) return
      var ta = document.getElementById('an-resp')
      if (!ta) return
      ta.rows = 1
      ta.placeholder = 'Tu nombre y apellidos'
      ta.setAttribute('autocomplete', 'name')
      ta.style.height = ''
      ta.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); anIr(1) } }
    }

    var enviado = ''
    var anIr0 = window.anIr
    window.anIr = function (d) {
      var nom = (an.resp[0] || '').replace(/\s+/g, ' ').trim()
      if (d > 0 && an.k === 0 && nom && nom !== enviado) {
        enviado = nom
        try {
          fetch('/api/intensivo/nombre', {
            method: 'POST', credentials: 'same-origin', keepalive: true,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nombre: nom.slice(0, 120) }),
          }).catch(function () { enviado = '' })
        } catch (e) { enviado = '' }
      }
      return anIr0.apply(this, arguments)
    }
  }
  // ---------- un formulario terminado no vuelve a «sin terminar» ----------
  // antesAbrir() de antes.js pone hecho=false en memoria; si alguien ya
  // terminado vuelve a esta pantalla (?pantalla=antes, la pregunta de
  // Instagram) y escribe, se guardaría así y la próxima vez le saldría el
  // formulario entero. Lo hecho sigue hecho.
  if (typeof antesAbrir === 'function' && typeof anLeer === 'function') {
    var antesAbrirH = window.antesAbrir
    window.antesAbrir = function () {
      var yaHecho = !!(anLeer() || {}).hecho
      antesAbrirH.apply(this, arguments)
      if (yaHecho) an.hecho = true
    }
  }
  if (document.getElementById('antes').classList.contains('activa') && typeof antesAbrir === 'function') antesAbrir()

  // ---------- la pregunta de Instagram, a quien ya terminó ----------
  // Quien hizo el formulario antes de que existiera (20 dic 2026) la ve
  // sola al entrar en la academia, hasta que la responda o marque «No
  // tengo Instagram». Su formulario sigue «hecho» todo el rato: si cierra
  // sin contestar no pierde nada, y la próxima vez se le vuelve a pedir.
  var iIg = typeof AN_PREG !== 'undefined' ? AN_PREG.findIndex(function (q) { return q.ig }) : -1
  var soloIg = false
  if (iIg >= 0 && typeof antesAbrir === 'function') {
    var antesAbrir0 = window.antesAbrir
    window.antesAbrir = function () {
      antesAbrir0.apply(this, arguments)
      if (!soloIg) return
      an.hecho = true; an.k = iIg
      var s = document.getElementById('antes')
      s.classList.remove('con-est', 'ae-anda', 'est-fuera'); s.classList.add('solo-ig')
      anPintar()
    }
    var anIrIg0 = window.anIr
    window.anIr = function (d) {
      if (soloIg) {
        if (d < 0 || anOcupado || !anValida(an.k)) return
        soloIg = false
        document.getElementById('antes').classList.remove('solo-ig')
        anTerminar()
        return
      }
      return anIrIg0.apply(this, arguments)
    }
    var hecho = (typeof an !== 'undefined' && an) || {}
    if (hecho.hecho && !hecho.ig && !hecho.sinIg && !(WM.datos && (WM.datos.forzar || WM.datos.admin)) &&
        document.getElementById('academia').classList.contains('activa')) {
      soloIg = true
      ver('antes')
    }
  }

  // ---------- el panel de Rubén, todo abierto ----------
  // Solo admin (Rubén, 21 dic 2026). Las fechas ya llegan abiertas desde el
  // servidor; aquí se abren también las fases de cada reto, que esperan a
  // completar la anterior. Su progreso no se toca: lo hecho sigue hecho.
  var Dadm = (window.WM && WM.datos) || window.__WM || {}
  if (Dadm.admin && typeof window.r1EstadoPaso === 'function') {
    var r1EstadoPaso0 = window.r1EstadoPaso
    window.r1EstadoPaso = function (id) {
      var e = r1EstadoPaso0(id)
      return e === 'cerrado' ? 'abierto' : e
    }
    try { pintar() } catch (e) {}
  }

  // ---------- Intro avanza en todo el formulario ----------
  // Rubén (21 dic 2026): en las preguntas de después de la bienvenida, Intro
  // hace lo mismo que el botón, sea cual sea la pregunta. En la entrada de la
  // estrella, empieza; en una pregunta, pasa a la siguiente (si no está
  // contestada no pasa, igual que el botón). Mayúsculas+Intro sigue haciendo
  // un salto de línea en las respuestas largas. Va en fase de captura para
  // ir antes que los Intro de cada campo y no avanzar dos veces.
  if (typeof anIr === 'function') {
    window.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || e.shiftKey || e.altKey || e.isComposing || e.keyCode === 229) return
      var s = document.getElementById('antes')
      if (!s || !s.classList.contains('activa')) return
      if (e.target && e.target.id === 'an-atras') return
      e.preventDefault(); e.stopPropagation()
      if (s.classList.contains('con-est')) {
        if (!s.classList.contains('est-fuera') && typeof anEstSeguir === 'function') anEstSeguir()
        return
      }
      window.anIr(1)
    }, true)
  }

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
  // un extra o un bonus que aún no se ha abierto no se reabre por ser la última pantalla vista (Rubén, 31 dic 2026)
  function detalleCerrado(d) {
    try {
      if (typeof TODO_ABIERTO !== 'undefined' && TODO_ABIERTO) return false
      if ((d.v === 'extras' || d.v === 'bonus') && typeof cursoAMano === 'function' && cursoAMano(d.v === 'extras', d.i)) return true
      var a = d.v === 'extras' ? (EXTRAS_INFO[d.i] || {}).abre : d.v === 'bonus' ? bonusAbre(d.i) : null
      return !!a && hoy() < new Date(a + 'T00:00')
    } catch (e) { return false }
  }
  try {
    var u = WM.leer('is-ultima') || {}
    if (document.getElementById('academia').classList.contains('activa')) {
      if (u.v === 'parada' && typeof u.fase === 'number' && abierta(u.fase)) {
        faseElegida = u.fase; claseElegida = u.clase; pintar(); mostrar0('parada')
      } else if (u.v === 'reto' && typeof u.reto === 'number' && RETOS[u.reto] && (typeof retoAb === 'function' ? retoAb(u.reto) : abierta(RETOS[u.reto].fase))) {
        retoDesde = 'retos'; abrirReto(u.reto)
      } else if (u.v === 'detalle' && u.detalle && u.detalle.v && !detalleCerrado(u.detalle)) {
        detalle = u.detalle; pintarDetalle(); mostrar0('detalle')
      }
    }
  } catch (e) {}
})()

/* ===================================================================
 * LA FICHA DEL ALUMNO, ARRIBA A LA DERECHA (como en WildMap 11.10K).
 *
 * La misma idea que el Retrato de 11.10K (shared/components/layout/
 * Retrato.tsx): su foto o su inicial, y al pasar por encima (o tocar,
 * en el móvil) su nombre, su programa, Ajustes y Cerrar sesión. Aquí con
 * el traje de la academia: blanco y oro metalizado.
 *
 * Vive en el puente y no en el simulador, para que el traspaso de cada
 * noche no la borre.
 * =================================================================== */
;(function () {
  var D = (window.WM && WM.datos) || window.__WM || {}
  if (!D.uid) return
  var ac = document.getElementById('academia')
  var main = ac && ac.querySelector('.main')
  if (!main) return

  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]
    })
  }
  var nombre = D.nombreCompleto || D.nombre || 'Salvaje'
  var inicial = (nombre.trim()[0] || 'S').toUpperCase()
  var plan = D.admin ? 'Administrador' : D.programa === 'intensivo' ? 'Intensivo Salvaje'
    : D.programa === '11.100k' ? '11.100K' : '11.10K'
  // Quien también es de 11.10K ve SU ficha de 11.10K, tal cual: mismo
  // aspecto, misma etiqueta de plan y «Mi ficha». El resto, la de la academia.
  // Quien también es de 11.10K ve su etiqueta de plan de 11.10K, pero NADA
  // le saca de la academia (Rubén, 26 dic 2026): «Mi ficha» es para todos
  // la de aquí dentro, sin enlaces a pantallas de 11.10K.
  if (D.fichaOnceDiez) plan = D.fichaOnceDiez.plan || 'Tu lanzamiento'
  var k = null
  // La ficha del alumno del Intensivo (Rubén, 26 dic 2026): vive AQUÍ, en
  // la academia, guardada en su cuenta (clave is-ficha-v1). Quien no es de
  // 11.10K jamás recibe un enlace a /familia: «Mi ficha» abre esta ventana.
  var FK = 'is-ficha-v1'
  var ficha = (!k && WM.leer && WM.leer(FK)) || {}
  if (!k && ficha.nombre) nombre = ficha.nombre
  // mismos nombres de campo que la ficha de 11.10K (fichas_salvajes), para
  // que al hacer el upgrade se pase tal cual; foto y frase, de la primera versión
  if (ficha.foto && !ficha.foto_url) ficha.foto_url = ficha.foto
  if (ficha.frase && !ficha.frase_favorita) ficha.frase_favorita = ficha.frase
  var foto = D.foto || ficha.foto_url || ''

  var css = document.createElement('style')
  css.textContent = [
    '#academia .main{position:relative}',
    '.wm-ret{position:absolute;top:22px;right:30px;z-index:60;font-family:Poppins,system-ui,sans-serif}',
    '.wm-ret.en-movil{position:relative;top:auto;right:auto;margin-left:auto;margin-right:12px}',
    '.wm-ret-bot{width:40px;height:40px;border-radius:50%;padding:2px;border:0;cursor:pointer;background:var(--oro-grad);box-shadow:0 6px 16px -6px rgba(200,160,60,.55);display:block}',
    '.wm-ret-bot span{width:100%;height:100%;border-radius:50%;background:#fff;display:grid;place-items:center;overflow:hidden;font-weight:700;font-size:15px}',
    '.wm-ret-bot span b{background:var(--oro-grad);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}',
    '.wm-ret-bot img{width:100%;height:100%;object-fit:cover}',
    '.wm-ret-menu{position:absolute;right:0;top:50px;width:236px;background:#fff;border-radius:14px;border:1px solid rgba(200,168,74,.35);box-shadow:0 18px 40px -14px rgba(60,45,10,.28);overflow:hidden;opacity:0;transform:translateY(-4px);pointer-events:none;transition:opacity .16s ease,transform .16s ease}',
    '.wm-ret.abierto .wm-ret-menu{opacity:1;transform:none;pointer-events:auto}',
    '.wm-ret-cab{padding:14px 16px 12px;border-bottom:1px solid rgba(200,168,74,.22)}',
    '.wm-ret-cab p{margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.wm-ret-cab .n{font-size:13.5px;font-weight:600;color:#1f1a10}',
    '.wm-ret-cab .c{font-size:12px;color:#8a7d63;margin-top:1px}',
    '.wm-fi-correo{margin:0 0 14px;padding:11px 14px;border-radius:12px;background:#faf6ec;border:1px solid rgba(200,168,74,.25);font-size:13px;color:#5c4a1e;display:flex;gap:8px;flex-wrap:wrap}',
    '.wm-fi-correo span{color:#8a7d63}.wm-fi-correo b{font-weight:600;word-break:break-all}',
    '.wm-ret-cab .p{font-size:11px;font-weight:600;letter-spacing:1.4px;text-transform:uppercase;margin-top:2px;background:var(--oro-grad);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}',
    '.wm-ret-it{display:block;width:100%;text-align:left;background:none;border:0;padding:13px 16px;font:400 13px Poppins,system-ui,sans-serif;color:#3a3122;cursor:pointer}',
    '.wm-ret-it:hover{background:#fbf6e9;color:#1f1a10}',
    '.wm-ret-sep{border-top:1px solid rgba(200,168,74,.22)}',
    /* la ficha de 11.10K (Retrato.tsx), para quien también es cliente de 11.10K */
    '.wm-ret.k .wm-ret-bot{width:36px;height:36px;padding:0;background:#EDF5F5;border:1px solid #e5e5e5;box-shadow:none}',
    '.wm-ret.k .wm-ret-bot:hover{border-color:#C5DCDC}',
    '.wm-ret.k .wm-ret-bot span{background:#EDF5F5;font-size:12.5px;color:#2F6262}',
    '.wm-ret.k .wm-ret-bot span b{background:none;-webkit-text-fill-color:#2F6262;color:#2F6262}',
    '.wm-ret.k .wm-ret-menu{top:44px;width:220px;border-radius:12px;border-color:#e5e5e5;box-shadow:0 10px 15px -3px rgba(0,0,0,.1),0 4px 6px -4px rgba(0,0,0,.1);font-family:Lato,system-ui,sans-serif}',
    '.wm-ret.k .wm-ret-cab{padding:12px 16px;border-color:#f5f5f5}',
    '.wm-ret.k .wm-ret-cab .n{font-size:13px;font-weight:700;color:#171717}',
    '.wm-ret.k .wm-ret-cab .p{font-size:11.5px;font-weight:400;letter-spacing:0;text-transform:none;margin-top:0;background:none;-webkit-text-fill-color:#737373;color:#737373}',
    '.wm-ret.k .wm-ret-it{padding:12px 16px;font-family:Lato,system-ui,sans-serif;color:#404040;text-decoration:none}',
    '.wm-ret.k .wm-ret-it:hover{background:#fafafa;color:#171717}',
    '.wm-ret.k .wm-ret-sep{border-color:#f5f5f5}',
    '.wm-aj{position:fixed;inset:0;z-index:200;display:none;place-items:center;background:rgba(30,24,10,.35);backdrop-filter:blur(4px);padding:18px}',
    '.wm-aj.abierto{display:grid}',
    '.wm-aj-caja{position:relative;width:100%;max-width:400px;max-height:calc(100vh - 36px);max-height:calc(100dvh - 36px);overflow:auto;background:#fff;border-radius:18px;padding:26px 24px 22px;box-shadow:0 30px 70px -20px rgba(40,30,5,.45);border:1px solid rgba(200,168,74,.3);font-family:Poppins,system-ui,sans-serif}',
    '.wm-aj-caja h2{font-size:20px;margin:0 0 4px}',
    '.wm-aj-caja .sub{font-size:12.5px;color:#7a6e58;margin:0 0 18px}',
    '.wm-aj-fila{display:flex;justify-content:space-between;gap:12px;padding:11px 0;border-top:1px solid rgba(200,168,74,.2);font-size:13px}',
    '.wm-aj-fila span:first-child{color:#8a7d63}',
    '.wm-aj-fila span:last-child{font-weight:500;color:#1f1a10;text-align:right;min-width:0}',
    '.wm-aj-fila .correo{overflow-wrap:anywhere}',
    '.wm-aj-acc .btn{padding:14px 18px;white-space:normal}',
    '.wm-aj-acc{display:grid;gap:10px;margin-top:18px}',
    '.wm-aj-acc a{text-align:center}',
    '.wm-aj-ayuda{font-size:12px;color:#8a7d63;text-align:center;margin:16px 0 0}',
    '.wm-aj-ayuda a{color:#9a7018}',
    '.wm-aj-x{position:absolute;top:6px;right:6px;width:44px;height:44px;display:grid;place-items:center;background:none;border:0;border-radius:50%;font-size:22px;line-height:1;color:#9a8b6a;cursor:pointer}',
    '.wm-aj-x:hover{background:#fbf6e9}',
    /* la ficha del alumno del Intensivo */
    '.wm-fi .wm-aj-caja{max-width:460px}',
    '.wm-fi-foto{display:flex;align-items:center;gap:16px;margin:4px 0 18px}',
    '.wm-fi-av{width:76px;height:76px;flex-shrink:0;border-radius:50%;padding:2px;background:var(--oro-grad);box-shadow:0 8px 20px -8px rgba(200,160,60,.6)}',
    '.wm-fi-av span{width:100%;height:100%;border-radius:50%;background:#fff;display:grid;place-items:center;overflow:hidden;font-weight:700;font-size:26px}',
    '.wm-fi-av span b{background:var(--oro-grad);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}',
    '.wm-fi-av img{width:100%;height:100%;object-fit:cover}',
    '.wm-fi-foto p{margin:0;font-size:12px;color:#8a7d63;line-height:1.45}',
    '.wm-fi-foto .btn{padding:9px 16px;font-size:12.5px;margin-top:8px}',
    '.wm-fi-sec{font-size:10px;font-weight:700;letter-spacing:.22em;text-transform:uppercase;color:#a8832f;margin:18px 0 8px}',
    '.wm-fi label{display:block;margin-top:12px}',
    '.wm-fi label>span{display:block;font-size:12.5px;font-weight:600;color:#1f1a10}',
    '.wm-fi label>small{display:block;font-size:11.5px;color:#8a7d63;margin-top:2px}',
    '.wm-fi input,.wm-fi select,.wm-fi textarea{width:100%;margin-top:6px;padding:11px 13px;border:1px solid rgba(200,168,74,.35);border-radius:10px;background:#fdfbf6;font:400 14px Poppins,system-ui,sans-serif;color:#1f1a10;outline:none;transition:border-color .2s,box-shadow .2s}',
    '.wm-fi textarea{min-height:78px;resize:vertical}',
    '.wm-fi input:focus,.wm-fi select:focus,.wm-fi textarea:focus{border-color:#c8a84a;box-shadow:0 0 0 3px rgba(200,168,74,.16)}',
    '.wm-fi-cumple{display:flex;gap:10px}.wm-fi-cumple input{width:90px}',
    '.wm-fi-pie{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-top:22px}',
    '.wm-fi-pie .btn{padding:13px 26px;font-size:14px}',
    '.wm-fi-est{font-size:12.5px;color:#8a7d63}.wm-fi-est.mal{color:#b0452f}',
    '@media (max-width:520px){.wm-fi-pie .btn{width:100%}.wm-fi-est{width:100%;text-align:center}}',
  ].join('\n')
  document.head.appendChild(css)

  var r = document.createElement('div')
  r.className = 'wm-ret' + (k ? ' k' : '')
  r.innerHTML =
    '<button type="button" class="wm-ret-bot" aria-haspopup="menu" aria-expanded="false" aria-label="' + esc(nombre) + '"><span>' +
      (foto ? '<img src="' + esc(foto) + '" alt="">' : '<b>' + esc(inicial) + '</b>') + '</span></button>' +
    '<div class="wm-ret-menu" role="menu">' +
      '<div class="wm-ret-cab"><p class="n">' + esc(nombre) + '</p>' + (D.email && !k ? '<p class="c">' + esc(D.email) + '</p>' : '') + '<p class="p">' + esc(plan) + '</p></div>' +
      (k
        ? ''
        : '<button type="button" class="wm-ret-it" data-ret="ficha" role="menuitem">Mi ficha</button>' +
          '<button type="button" class="wm-ret-it" data-ret="ajustes" role="menuitem">Ajustes</button>') +
      '<form method="post" action="/acceso/salir" class="wm-ret-sep"><button type="submit" class="wm-ret-it" role="menuitem">Cerrar sesión</button></form>' +
    '</div>'

  // Ajustes: lo que de verdad puede tocar, sin pantallas de 11.10K
  var aj = document.createElement('div')
  aj.className = 'wm-aj'
  aj.innerHTML =
    '<div class="wm-aj-caja" role="dialog" aria-modal="true" aria-label="Ajustes">' +
      '<button type="button" class="wm-aj-x" aria-label="Cerrar">×</button>' +
      '<h2>Ajustes</h2><p class="sub">Tu cuenta del Intensivo Salvaje.</p>' +
      '<div class="wm-aj-fila"><span>Nombre</span><span>' + esc(nombre) + '</span></div>' +
      '<div class="wm-aj-fila"><span>Correo</span><span class="correo">' + esc(D.email || '') + '</span></div>' +
      '<div class="wm-aj-fila"><span>Programa</span><span>' + esc(plan) + '</span></div>' +
      '<div class="wm-aj-acc">' +
        '<a class="btn btn-gold" href="/update-password">Cambiar mi contraseña</a>' +
        '<a class="btn btn-linea" href="/acceso">Ir a Acceso exclusivo</a>' +
      '</div>' +
      '<p class="wm-aj-ayuda">¿Algo más? Escribe a <a href="mailto:rubenm@emprendimientosalvaje.com">rubenm@emprendimientosalvaje.com</a></p>' +
    '</div>'
  document.body.appendChild(aj)

  var fi = null
  if (!k) fi = montarFicha()
  function montarFicha() {
    // lo que ya contó en el formulario de compradores, de punto de partida
    var compra = (WM.leer && WM.leer('is-compra-v1')) || {}
    if (!ficha.fecha) {
      // de 11.10K: sus datos de Los Salvajes de punto de partida
      var sv = D.fichaSalvaje || {}
      for (var c in sv) if (!ficha[c]) ficha[c] = sv[c]
      if (!ficha.nombre && (D.nombreReal || D.nombreCompleto)) ficha.nombre = D.nombreReal || D.nombreCompleto
      if (!ficha.instagram && compra.ig && !compra.sinIg) ficha.instagram = 'https://instagram.com/' + compra.ig
    }
    var MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre']
    var v = function (c) { return esc(ficha[c] || '') }
    var campo = function (c, t, ayuda, ej) {
      return '<label><span>' + t + '</span>' + (ayuda ? '<small>' + ayuda + '</small>' : '') +
        '<input data-c="' + c + '" value="' + v(c) + '" placeholder="' + esc(ej || '') + '" maxlength="300"></label>'
    }
    var texto = function (c, t, ayuda) {
      return '<label><span>' + t + '</span>' + (ayuda ? '<small>' + ayuda + '</small>' : '') +
        '<textarea data-c="' + c + '" maxlength="1500">' + v(c) + '</textarea></label>'
    }
    var el = document.createElement('div')
    el.className = 'wm-aj wm-fi'
    el.innerHTML =
      '<div class="wm-aj-caja" role="dialog" aria-modal="true" aria-label="Mi ficha">' +
        '<button type="button" class="wm-aj-x" aria-label="Cerrar">×</button>' +
        '<h2>Mi ficha</h2><p class="sub">Tu foto, tu nombre, tu frase y tus redes los verán los demás salvajes del Intensivo. Lo demás, solo tú y Rubén.</p>' +
        '<div class="wm-fi-foto"><div class="wm-fi-av"><span></span></div><div>' +
          '<p>Una foto tuya donde se te vea la cara.</p>' +
          '<button type="button" class="btn btn-linea" data-fi="foto">Subir foto</button>' +
          '<input type="file" accept="image/*" hidden></div></div>' +
        '<p class="wm-fi-sec">Quién eres</p>' +
        (D.email ? '<p class="wm-fi-correo"><span>Tu correo de acceso</span><b>' + esc(D.email) + '</b></p>' : '') +
        campo('nombre', 'Tu nombre', '', 'Nombre y apellido') +
        campo('ciudad', 'Dónde estás', 'Ciudad o país', 'Madrid, España') +
        campo('telefono', 'Teléfono', 'Para que Rubén pueda escribirte por WhatsApp', '+34 600 000 000') +
        '<label><span>Tu cumpleaños</span><small>Día y mes. El año no hace falta para felicitarte</small>' +
          '<div class="wm-fi-cumple"><input data-c="cumple_dia" type="number" min="1" max="31" placeholder="Día" value="' + v('cumple_dia') + '">' +
          '<select data-c="cumple_mes"><option value="">Mes</option>' +
          MESES.map(function (m, i) { return '<option value="' + (i + 1) + '"' + (String(ficha.cumple_mes) === String(i + 1) ? ' selected' : '') + '>' + m + '</option>' }).join('') +
          '</select></div></label>' +
        '<p class="wm-fi-sec">Dónde te encuentran</p>' +
        campo('instagram', 'Instagram', 'El enlace a tu perfil', 'https://instagram.com/tuusuario') +
        campo('youtube', 'YouTube', 'El enlace a tu canal, si tienes', 'https://youtube.com/@tucanal') +
        '<p class="wm-fi-sec">Tú</p>' +
        texto('frase_favorita', '¿Cuál es tu frase?', 'La que te levanta cuando no te apetece') +
        texto('aporta', '¿Qué te está aportando el Intensivo?', 'Escríbelo como se lo contarías a un amigo') +
        '<div class="wm-fi-pie"><button type="button" class="btn btn-gold" data-fi="guardar">Guardar mi ficha</button>' +
          '<span class="wm-fi-est" aria-live="polite"></span></div>' +
      '</div>'
    document.body.appendChild(el)

    var av = el.querySelector('.wm-fi-av span'), est = el.querySelector('.wm-fi-est')
    var fotoNueva = ficha.foto_url || ''
    function pintaAv(u, n) {
      av.innerHTML = u ? '<img src="' + esc(u) + '" alt="">' : '<b>' + esc(((n || nombre).trim()[0] || 'S').toUpperCase()) + '</b>'
    }
    pintaAv(D.foto || fotoNueva)
    function estado(t, mal) { est.textContent = t; est.classList.toggle('mal', !!mal) }

    // la foto: cuadrada y pequeña ANTES de subirla (también las HEIC del iPhone)
    var inp = el.querySelector('input[type=file]'), bFoto = el.querySelector('[data-fi="foto"]')
    bFoto.addEventListener('click', function () { inp.click() })
    inp.addEventListener('change', function () {
      var f = inp.files && inp.files[0]; inp.value = ''
      if (!f) return
      bFoto.disabled = true; bFoto.textContent = 'Subiendo…'; estado('')
      var img = new Image(), url = URL.createObjectURL(f)
      img.onerror = function () { URL.revokeObjectURL(url); bFoto.disabled = false; bFoto.textContent = 'Subir foto'; estado('No hemos podido abrir esa foto. Prueba con otra.', true) }
      img.onload = function () {
        URL.revokeObjectURL(url)
        var lado = Math.min(img.naturalWidth, img.naturalHeight), T = Math.min(640, lado)
        var c = document.createElement('canvas'); c.width = c.height = T
        c.getContext('2d').drawImage(img, (img.naturalWidth - lado) / 2, (img.naturalHeight - lado) / 2, lado, lado, 0, 0, T, T)
        c.toBlob(function (b) {
          if (!b) { bFoto.disabled = false; bFoto.textContent = 'Subir foto'; return estado('No hemos podido preparar la foto.', true) }
          var fd = new FormData(); fd.append('foto', b, 'ficha.' + (b.type === 'image/webp' ? 'webp' : 'jpg'))
          fetch('/api/intensivo/foto', { method: 'POST', body: fd, credentials: 'same-origin' })
            .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j } }) })
            .then(function (x) {
              if (!x.ok || !x.j.url) throw new Error(x.j.error || 'No se pudo subir la foto')
              fotoNueva = x.j.url; pintaAv(fotoNueva); estado('Foto lista. Pulsa «Guardar mi ficha».')
            })
            .catch(function (e) { estado(e.message || 'No se pudo subir la foto', true) })
            .then(function () { bFoto.disabled = false; bFoto.textContent = 'Cambiar foto' })
        }, 'image/webp', 0.86)
      }
      img.src = url
    })
    if (fotoNueva) bFoto.textContent = 'Cambiar foto'

    // guardar: primero en su cuenta (is-ficha-v1, se sube sola), después el nombre
    el.querySelector('[data-fi="guardar"]').addEventListener('click', function () {
      var n = {}
      el.querySelectorAll('[data-c]').forEach(function (x) { n[x.dataset.c] = String(x.value || '').trim() })
      n.foto_url = fotoNueva; n.fecha = Date.now()
      ficha = n
      WM.guardar(FK, n)
      estado('Guardada ✓')
      if (n.nombre) {
        nombre = n.nombre
        r.querySelector('.wm-ret-cab .n').textContent = n.nombre
        fetch('/api/intensivo/nombre', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nombre: n.nombre }), credentials: 'same-origin' }).catch(function () {})
      }
      var u = D.foto || n.foto_url
      r.querySelector('.wm-ret-bot span').innerHTML = u ? '<img src="' + esc(u) + '" alt="">' : '<b>' + esc((nombre.trim()[0] || 'S').toUpperCase()) + '</b>'
    })
    el.addEventListener('click', function (e) { if (e.target === el || e.target.classList.contains('wm-aj-x')) el.classList.remove('abierto') })
    return el
  }

  var bot = r.querySelector('.wm-ret-bot'), reloj = null
  function abrir() { clearTimeout(reloj); r.classList.add('abierto'); bot.setAttribute('aria-expanded', 'true') }
  function cerrar(ya) {
    clearTimeout(reloj)
    var fn = function () { r.classList.remove('abierto'); bot.setAttribute('aria-expanded', 'false') }
    if (ya) fn(); else reloj = setTimeout(fn, 180)   // el mismo respiro que en 11.10K
  }
  var puntero = matchMedia('(hover:hover) and (pointer:fine)')
  r.addEventListener('mouseenter', function () { if (puntero.matches) abrir() })
  r.addEventListener('mouseleave', function () { if (puntero.matches) cerrar() })
  bot.addEventListener('click', function (e) { e.stopPropagation(); r.classList.contains('abierto') ? cerrar(true) : abrir() })
  document.addEventListener('click', function (e) { if (!r.contains(e.target)) cerrar(true) })
  var bAj = r.querySelector('[data-ret="ajustes"]')
  if (bAj) bAj.addEventListener('click', function () { cerrar(true); aj.classList.add('abierto') })
  var bFi = r.querySelector('[data-ret="ficha"]')
  if (bFi && fi) bFi.addEventListener('click', function () { cerrar(true); estadoFi(); fi.classList.add('abierto') })
  function estadoFi() { var e = fi.querySelector('.wm-fi-est'); if (e) { e.textContent = ''; e.classList.remove('mal') } }
  aj.addEventListener('click', function (e) { if (e.target === aj || e.target.classList.contains('wm-aj-x')) aj.classList.remove('abierto') })
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { aj.classList.remove('abierto'); if (fi) fi.classList.remove('abierto'); cerrar(true) } })

  // escritorio: arriba a la derecha de la página; móvil: en la barra de arriba, junto al menú
  var movil = matchMedia('(max-width:860px)')
  function colocar() {
    var barra = main.querySelector('.top-movil'), menu = barra && barra.querySelector('#menu')
    if (movil.matches && barra) { r.classList.add('en-movil'); barra.insertBefore(r, menu) }
    else { r.classList.remove('en-movil'); main.insertBefore(r, main.firstChild) }
  }
  colocar()
  if (movil.addEventListener) movil.addEventListener('change', colocar)
})()
