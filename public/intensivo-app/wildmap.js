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
  var CLAVE = /^is-[a-z0-9-]{1,60}$/
  var setItem0 = Storage.prototype.setItem
  var pend = {}

  function leerPend() {
    try { var p = JSON.parse(LS.getItem(PEND) || '{}'); return p && typeof p === 'object' ? p : {} } catch (e) { return {} }
  }
  function guardarPend() { try { setItem0.call(LS, PEND, JSON.stringify(pend)) } catch (e) {} }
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
    // lo que aún no llegó al servidor es lo más nuevo: va encima
    Object.keys(pend).forEach(function (k) { setItem0.call(LS, k, pend[k]) })
  } catch (e) {}

  // ---------- 2 · cada guardado del simulador va a su cuenta ----------
  var reloj = null, enviando = false, espera = 1500
  // Las claves que el servidor rechazó dentro de un lote se mandan de una
  // en una, para que una sola mala no frene el guardado de todo lo demás.
  var solas = {}
  var LOTE = 20
  function programar(ms) { clearTimeout(reloj); reloj = setTimeout(enviar, ms) }
  function cuerpo() {
    var ks = Object.keys(pend), sola = ks.filter(function (k) { return solas[k] })[0]
    ks = sola ? [sola] : ks.filter(function (k) { return !solas[k] }).slice(0, LOTE)
    var cambios = ks.map(function (k) { return { clave: k, valor: pend[k] } })
    return { cambios: cambios, texto: JSON.stringify({ cambios: cambios }) }
  }
  function enviar(alSalir) {
    if (!D.uid || D.sinTabla) return
    var c = cuerpo(); if (!c.cambios.length) return
    if (alSalir) {
      // la pestaña se cierra: se intenta sin esperar respuesta; la cola sigue guardada por si acaso
      try {
        if (c.texto.length < 60000) fetch('/api/intensivo/estado', { method: 'POST', keepalive: true, credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: c.texto })
      } catch (e) {}
      return
    }
    if (enviando) { programar(800); return }
    enviando = true
    fetch('/api/intensivo/estado', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: c.texto })
      .then(function (r) {
        if (r.status === 400) {
          // el servidor dice que esto no vale: no es un corte, reintentar igual no sirve
          if (c.cambios.length > 1) c.cambios.forEach(function (x) { solas[x.clave] = true })
          else {
            // una sola clave rechazada: se queda en este navegador (no se pierde) y deja de frenar la cola
            var x = c.cambios[0]; console.warn('[wildmap] el servidor no acepta ' + x.clave)
            pend = leerPend(); if (pend[x.clave] === x.valor) delete pend[x.clave]
            delete solas[x.clave]; guardarPend()
          }
          espera = 1500; if (Object.keys(pend).length) programar(400)
          return
        }
        if (!r.ok) throw new Error('estado ' + r.status)
        return r.json().then(function () {
          // solo se quita de la cola lo que no ha cambiado mientras viajaba
          pend = leerPend()
          c.cambios.forEach(function (x) { if (pend[x.clave] === x.valor) delete pend[x.clave]; delete solas[x.clave] })
          guardarPend(); espera = 1500
          if (Object.keys(pend).length) programar(400)
        })
      })
      .catch(function () { espera = Math.min(espera * 2, 60000); programar(espera) })
      .then(function () { enviando = false })
  }
  Storage.prototype.setItem = function (k, v) {
    setItem0.call(this, k, v)
    if (this === LS && CLAVE.test(String(k))) {
      // con dos pestañas abiertas, cada una relee la cola antes de escribirla: no se pisan
      pend = leerPend(); pend[k] = String(v); guardarPend(); programar(700)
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
      if (D.programa !== 'intensivo' && !D.admin) return 'academia'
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
