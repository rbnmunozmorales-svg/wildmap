/* =========================================================
   EL PUENTE DE WILDMAP · se carga ANTES que el simulador.

   La academia es el simulador de Rubén tal cual. El simulador guarda
   todo en el navegador con claves `is-…`. Este puente hace tres cosas
   para que eso viva en la cuenta de cada persona:

   1. Al abrir, escribe en el navegador lo que ya tiene guardado en
      WildMap (lo que llega en window.__WM.estado).
   2. Cada vez que el simulador guarda una clave `is-…`, la apunta en
      una cola que vive TAMBIÉN en el navegador y la manda a WildMap.
      Si no hay conexión o el servidor falla, la cola se queda y se
      reintenta, también la próxima vez que entre: nunca se pierde.
   3. Da la fecha de hoy (hora de España) al reloj del simulador y el
      nombre de la persona a sus saludos.
   ========================================================= */
(function () {
  'use strict'
  var D = window.__WM || {}
  var LS = window.localStorage
  var UID = D.uid || 'anon'
  var PEND = 'wm-pend-' + UID
  // la hora (en este navegador) de cada cambio de la cola: el servidor no
  // deja que un cambio viejo pise uno más nuevo hecho en otro dispositivo
  var PEND_T = 'wm-pend-t-' + UID
  // lo que no se pudo guardar (el servidor no lo acepta, o llegó tarde y
  // ya había algo más nuevo): se aparta aquí, nunca se tira
  var APARTE = 'wm-rech-' + UID
  var CLAVE = /^is-[a-z0-9-]{1,60}$/
  var setItem0 = Storage.prototype.setItem
  var pend = {}, pendT = {}

  function leerJSON(k) {
    try { var p = JSON.parse(LS.getItem(k) || '{}'); return p && typeof p === 'object' ? p : {} } catch (e) { return {} }
  }
  function leerPend() { pendT = leerJSON(PEND_T); return leerJSON(PEND) }
  function guardarPend() {
    Object.keys(pendT).forEach(function (k) { if (!(k in pend)) delete pendT[k] })
    try { setItem0.call(LS, PEND, JSON.stringify(pend)); setItem0.call(LS, PEND_T, JSON.stringify(pendT)) } catch (e) {}
  }
  function apartar(k, valor, motivo) {
    try {
      var a = leerJSON(APARTE)
      a[k] = { valor: valor, hora: pendT[k] || Date.now(), motivo: motivo }
      setItem0.call(LS, APARTE, JSON.stringify(a))
    } catch (e) {}
    console.warn('[wildmap] ' + k + ' no se guardó en la cuenta (' + motivo + '); queda apartado en este navegador')
  }
  function clavesIs() {
    var ks = []
    try { for (var i = 0; i < LS.length; i++) { var k = LS.key(i); if (k && (k.indexOf('is-') === 0 || k.indexOf('bak-is-') === 0)) ks.push(k) } } catch (e) {}
    return ks
  }

  // ---------- 1 · lo guardado en su cuenta manda ----------
  try {
    pend = leerPend()
    if (LS.getItem('wm-uid') !== UID) {
      // otra persona usó este navegador: su progreso no se mezcla
      clavesIs().forEach(function (k) { LS.removeItem(k) })
      setItem0.call(LS, 'wm-uid', UID)
    }
    if (D.estado && typeof D.estado === 'object') {
      clavesIs().forEach(function (k) { if (k.indexOf('is-') === 0) LS.removeItem(k) })
      Object.keys(D.estado).forEach(function (k) { if (CLAVE.test(k)) setItem0.call(LS, k, D.estado[k]) })
    }
    // lo que aún no llegó al servidor va encima, salvo que la cuenta tenga
    // algo guardado después (otro dispositivo): entonces se aparta
    var horas = D.horas || {}
    Object.keys(pend).forEach(function (k) {
      if (pendT[k] && horas[k] && pendT[k] < horas[k]) { apartar(k, pend[k], 'vieja'); delete pend[k]; return }
      setItem0.call(LS, k, pend[k])
    })
    guardarPend()
  } catch (e) {}

  // ---------- 2 · cada guardado del simulador va a su cuenta ----------
  var reloj = null, enviando = false, espera = 1500
  // Las claves que el servidor rechazó dentro de un lote se mandan de una
  // en una, para que una sola mala no frene el guardado de todo lo demás.
  var solas = {}
  var LOTE = 20
  function programar(ms) { clearTimeout(reloj); reloj = setTimeout(enviar, ms) }
  function cambio(k) { var c = { clave: k, valor: pend[k] }; if (pendT[k]) c.hora = pendT[k]; return c }
  function texto(cambios) { return JSON.stringify({ cambios: cambios }) }
  function bytes(t) { try { return new Blob([t]).size } catch (e) { return t.length * 3 } }
  function cuerpo() {
    var ks = Object.keys(pend), sola = ks.filter(function (k) { return solas[k] })[0]
    ks = sola ? [sola] : ks.filter(function (k) { return !solas[k] }).slice(0, LOTE)
    var cambios = ks.map(cambio)
    return { cambios: cambios, texto: texto(cambios) }
  }
  // Al cerrar, keepalive solo admite ~64 KB (en bytes, y los acentos
  // ocupan más de uno): las respuestas del formulario primero, y lo que
  // quepa detrás. Lo que no quepa sigue en la cola para la próxima vez.
  function cuerpoAlSalir() {
    var ks = Object.keys(pend).sort(function (a, b) { return (b === 'is-compra-v1') - (a === 'is-compra-v1') })
    var cambios = []
    ks.forEach(function (k) {
      var prueba = cambios.concat([cambio(k)])
      if (bytes(texto(prueba)) < 60000) cambios = prueba
    })
    return { cambios: cambios, texto: texto(cambios) }
  }
  function enviar(alSalir) {
    if (!D.uid || D.sinTabla) return
    if (alSalir) {
      // la pestaña se cierra: se intenta sin esperar respuesta; la cola sigue guardada por si acaso
      var s = cuerpoAlSalir(); if (!s.cambios.length) return
      try {
        fetch('/api/intensivo/estado', { method: 'POST', keepalive: true, credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: s.texto })
      } catch (e) {}
      return
    }
    var c = cuerpo(); if (!c.cambios.length) return
    if (enviando) { programar(800); return }
    enviando = true
    fetch('/api/intensivo/estado', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: c.texto })
      .then(function (r) {
        if (r.status === 400) {
          // el servidor dice que esto no vale: no es un corte, reintentar igual no sirve
          if (c.cambios.length > 1) c.cambios.forEach(function (x) { solas[x.clave] = true })
          else {
            // una sola clave rechazada: se queda en este navegador (no se pierde) y deja de frenar la cola
            var x = c.cambios[0]
            pend = leerPend(); if (pend[x.clave] === x.valor) { apartar(x.clave, x.valor, 'rechazada'); delete pend[x.clave] }
            delete solas[x.clave]; guardarPend()
          }
          espera = 1500; if (Object.keys(pend).length) programar(400)
          return
        }
        if (!r.ok) throw new Error('estado ' + r.status)
        return r.json().then(function (j) {
          // solo se quita de la cola lo que no ha cambiado mientras viajaba
          var viejas = (j && j.viejas) || []
          pend = leerPend()
          c.cambios.forEach(function (x) {
            if (pend[x.clave] === x.valor) {
              if (viejas.indexOf(x.clave) >= 0) apartar(x.clave, x.valor, 'vieja')
              delete pend[x.clave]
            }
            delete solas[x.clave]
          })
          guardarPend(); espera = 1500
          if (Object.keys(pend).length) programar(400)
        })
      })
      .catch(function () { espera = Math.min(espera * 2, 60000); programar(espera) })
      .then(function () { enviando = false })
  }
  // El formulario recién terminado sale al momento, sin la espera de 700 ms:
  // así llega al servidor mientras dura el cierre animado (3 s) y en otro
  // dispositivo ya no se vuelve a pedir.
  function terminaFormulario(k, viejo, v) {
    var H = /"hecho":\s*true/
    return k === 'is-compra-v1' && H.test(String(v)) && !H.test(String(viejo || ''))
  }
  Storage.prototype.setItem = function (k, v) {
    var viejo = this === LS ? LS.getItem(k) : null
    setItem0.call(this, k, v)
    if (this === LS && CLAVE.test(String(k))) {
      // con dos pestañas abiertas, cada una relee la cola antes de escribirla: no se pisan
      pend = leerPend(); pend[k] = String(v); pendT[k] = Date.now(); guardarPend()
      programar(terminaFormulario(k, viejo, v) ? 0 : 700)
    }
  }
  addEventListener('pagehide', function () { enviar(true) })
  document.addEventListener('visibilitychange', function () { if (document.hidden) enviar(true) })
  addEventListener('online', function () { programar(300) })
  if (Object.keys(pend).length) programar(1200)

  // ---------- 3 · la fecha de hoy y el nombre ----------
  function ahoraEspana() {
    try {
      var p = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date())
      return p.replace(' ', 'T')
    } catch (e) { return new Date().toISOString().slice(0, 16) }
  }
  var fecha = document.getElementById('fecha')
  function ponFecha() { if (fecha) fecha.value = D.fecha || ahoraEspana() }
  ponFecha(); if (!D.fecha) setInterval(ponFecha, 30000)
  if (D.nombre) document.querySelectorAll('.nombre').forEach(function (n) { n.textContent = D.nombre })

  function leer(k) { try { return JSON.parse(LS.getItem(k) || 'null') } catch (e) { return null } }

  // ---------- 4 · dónde entra ----------
  window.WM = {
    datos: D,
    leer: leer,
    guardar: function (k, v) { try { LS.setItem(k, JSON.stringify(v)) } catch (e) {} },
    /** La bienvenida y el formulario se hacen una sola vez; después, directo a la academia. */
    pantallaInicial: function () {
      if (D.forzar) return D.forzar
      // Rubén (admin) entra siempre directo; la bienvenida y el formulario, con ?pantalla=
      // los de 11.10K / 11.100K entran directo, salvo si también compraron el Intensivo
      if (D.admin || (D.programa !== 'intensivo' && !D.compraIntensivo)) return 'academia'
      var compra = leer('is-compra-v1')
      if (compra && compra.hecho) return 'academia'
      var bien = leer('is-bienvenida')
      return bien && bien.visto ? 'antes' : 'bienvenida'
    },
    /** Las vistas que se abren solas; las de detalle las reabre wildmap-fin.js */
    vistaInicial: function () {
      var u = leer('is-ultima') || {}
      return ['camino', 'retos', 'directos', 'aura', 'wins', 'extras', 'bonus'].indexOf(u.v) >= 0 ? u.v : 'camino'
    },
  }
})()
