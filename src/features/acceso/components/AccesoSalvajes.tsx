'use client'

import { useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { pedirEnlaceAcceso } from '../acciones'
import { WHATSAPP_RUBEN } from '../mensajes'
import './acceso.css'

/**
 * «ACCESO EXCLUSIVO PARA SALVAJES».
 *
 * Copia fiel de acceso-salvajes.html del simulador. Es la pantalla a la
 * que lleva el botón de arriba a la derecha de emprendimientosalvaje.com.
 *   · Sin sesión: los dos programas; «Acceder» abre la entrada
 *     (Google primero, enlace al correo después).
 *   · Cliente del Intensivo: el Intensivo abierto, 11.10K con candado.
 *   · Cliente de 11.10K o 11.100K: los dos abiertos.
 *   · Recién comprado (sin sesión, viene de Whop): como el Intensivo,
 *     pero «Acceder» abre la entrada con el aviso del correo de la compra.
 */
export type EstadoAcceso = 'fuera' | 'compra' | 'intensivo' | '1110k'
type K = 'is' | 'k'

const A = '/intensivo-app/assets/'
const PROG: Record<K, { nombre: string; linea: string; logo: string; banner: string; ir: string }> = {
  is: {
    nombre: 'Intensivo Salvaje',
    linea: 'Crea una marca única que atrae compradores y una confianza extrema para sostenerla.',
    logo: A + 'logo-is.webp',
    // Las mismas imágenes que las formaciones de emprendimientosalvaje.com.
    banner: A + 'banner-intensivo.webp',
    ir: '/intensivo?desde=acceso',
  },
  k: {
    nombre: '11.10K',
    linea: 'Monetiza tu marca y crea un negocio rentable sin necesitar miles de seguidores ni sistemas complejos.',
    logo: A + 'logo-11-10k.webp',
    banner: A + 'banner-11-10k.webp?v=2',
    // entrada=acceso: si quien entra solo tiene el Intensivo, la puerta le
    // devuelve aquí con el aviso de 11.10K (no a la academia sin decir nada)
    ir: '/camino?entrada=acceso',
  },
}
const CANDADO = A + 'candado.webp'
/** La lista de espera de la web oficial: el #lista-espera abre su formulario. */
const LISTA_ESPERA = 'https://www.emprendimientosalvaje.com/#lista-espera'

function Flecha() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1a1200" strokeWidth="2" strokeLinecap="round">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}

function LogoGoogle() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  )
}

export function AccesoSalvajes({
  estado,
  nombre,
  email,
  correoInicial = '',
  nota = '',
  fuente,
  sinCompraInicial = false,
  bloqueoOnceDiezK = false,
}: {
  estado: EstadoAcceso
  nombre: string
  email: string
  /** Su correo, si lo sabemos por el pago de Whop. */
  correoInicial?: string
  /** Un aviso en lugar de la frase de siempre (compra a medio llegar, botón ya usado…). */
  nota?: string
  fuente: string
  /** Volvió de Google con una cuenta que no es de ningún cliente: lista de espera abierta. */
  sinCompraInicial?: boolean
  /** Solo tiene el Intensivo y pulsó 11.10K: se le explica cómo se entra. */
  bloqueoOnceDiezK?: boolean
}) {
  const dentro = estado !== 'fuera' && estado !== 'compra'
  const compra = estado === 'compra'
  const [elegida, setElegida] = useState<K | null>(null)
  const [saliendo, setSaliendo] = useState(false)
  const [umbral, setUmbral] = useState(false)
  const [entrar, setEntrar] = useState<K | null>(sinCompraInicial ? 'is' : bloqueoOnceDiezK ? 'k' : null)
  const [velo, setVelo] = useState(sinCompraInicial || bloqueoOnceDiezK)
  const [b11, setB11] = useState(bloqueoOnceDiezK)
  const [enviado, setEnviado] = useState(false)
  /** El correo no es de ningún cliente: se le ofrece la lista de espera. */
  const [sinCompra, setSinCompra] = useState(sinCompraInicial)
  const [correo, setCorreo] = useState(correoInicial)
  const [correoMal, setCorreoMal] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const yendo = useRef(false)

  // Recuerda una hora que viene de comprar: si entra antes de que Whop
  // nos avise, la puerta le espera («preparando tu acceso») en vez de echarle.
  useEffect(() => {
    if (compra) document.cookie = 'wm-compra=1; max-age=3600; path=/; samesite=lax'
  }, [compra])

  // Volver con «atrás» del navegador: la página se recompone.
  useEffect(() => {
    const f = (e: PageTransitionEvent) => {
      if (e.persisted) {
        yendo.current = false
        setSaliendo(false)
        setUmbral(false)
        setElegida(null)
        setOcupado(false)
        setVelo(false)
      }
    }
    addEventListener('pageshow', f)
    return () => removeEventListener('pageshow', f)
  }, [])
  useEffect(() => {
    const f = (e: KeyboardEvent) => e.key === 'Escape' && setVelo(false)
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [])

  /** Entrar con calma: la tarjeta elegida se queda, lo demás se retira, el sello aparece y entonces se abre. */
  function entrarEn(k: K, conVelo = false) {
    if (yendo.current) return
    yendo.current = true
    const ir = () => location.assign(PROG[k].ir)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return ir()
    setEntrar(k)
    setElegida(k)
    setSaliendo(true)
    setTimeout(() => {
      setUmbral(true)
      if (conVelo) setVelo(false)
    }, conVelo ? 150 : 650)
    setTimeout(ir, conVelo ? 2050 : 2550)
  }

  function acceder(k: K) {
    if (dentro) return entrarEn(k)
    setEntrar(k)
    setEnviado(false)
    setCorreoMal(false)
    setVelo(true)
  }

  async function conGoogle(k: K) {
    setOcupado(true)
    setAviso(null)
    let fallo = false
    try {
      const { error } = await createClient().auth.signInWithOAuth({
        provider: 'google',
        options: {
          // desde=acceso: si ese Google no es de ningún cliente, vuelve aquí a la
          // lista de espera, no a la pantalla de entrada de 11.10K
          redirectTo: `${location.origin}/callback?next=${encodeURIComponent(PROG[k].ir)}&desde=acceso`,
          scopes: 'openid email profile',
        },
      })
      fallo = !!error
    } catch {
      fallo = true
    }
    // Antes, si Google no abría, el botón volvía sin decir nada.
    if (fallo) {
      setOcupado(false)
      setAviso('No se ha podido abrir Google. Prueba otra vez o entra con tu correo.')
    }
  }

  async function enviar(k: K) {
    const c = correo.trim()
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c)) return setCorreoMal(true)
    setOcupado(true)
    setAviso(null)
    let r: { ok: boolean; error?: string; sinCompra?: boolean }
    try {
      r = await pedirEnlaceAcceso(c, k)
    } catch {
      r = { ok: false, error: 'No ha salido. Prueba otra vez.' }
    }
    setOcupado(false)
    if (!r.ok) return setAviso(r.error ?? 'No ha salido. Prueba otra vez.')
    if (r.sinCompra) return setSinCompra(true)
    setEnviado(true)
  }

  async function cambiar() {
    // solo en este dispositivo: antes cerraba también la sesión del móvil
    // y de cualquier otro sitio donde hubiera entrado
    await createClient().auth.signOut({ scope: 'local' })
    location.replace('/acceso')
  }

  const tarjeta = (k: K, abierto: boolean) => {
    const P = PROG[k]
    return (
      <article
        key={k}
        className={`prog ${k}${abierto ? '' : ' cerrado'}${elegida === k ? ' elegida' : ''}`}
        data-k={k}
      >
        {!abierto && (
          <span className="candado">
            <img src={CANDADO} alt="" />
            <span className="t">Bloqueado</span>
          </span>
        )}
        <div className="vis">
          <img src={P.banner} alt={P.nombre} width={1200} height={400} />
        </div>
        <div className="cuerpo">
          <h2>{P.nombre}</h2>
          <p>{P.linea}</p>
          <div className="acc">
            {abierto ? (
              <button className="btn btn-gold" onClick={() => acceder(k)}>
                Acceder <Flecha />
              </button>
            ) : (
              <div className="bloq">
                <img src={CANDADO} alt="" />
                Colecciona tus 5 estrellas en el Intensivo y solicita tu plaza desde la academia.
              </div>
            )}
          </div>
        </div>
      </article>
    )
  }

  const P = entrar ? PROG[entrar] : null

  return (
    <div className={`as ${fuente}${saliendo ? ' sale' : ''}`}>
      <main className="pag">
        <header className="cab">
          <span className="eti">Emprendimiento Salvaje</span>
          <h1>Acceso exclusivo para salvajes</h1>
          <p>
            {nota
              ? nota
              : compra
              ? 'Gracias por tu compra. Ya puedes entrar en el Intensivo Salvaje.'
              : dentro && nombre
                ? `Hola, ${nombre}. Elige a dónde quieres entrar.`
                : 'Elige a dónde quieres entrar.'}
          </p>
        </header>

        <section className="progs">
          {tarjeta('is', true)}
          {tarjeta('k', estado !== 'intensivo' && !compra)}
        </section>

        <footer className="pie">
          {dentro ? (
            <>
              Has entrado como <b>{email}</b>
              <span className="sep" />
              <button onClick={cambiar}>Entrar con otra cuenta</button>
            </>
          ) : (
            <>
              ¿Todavía no eres cliente?
              <br />
              <a href="https://calendly.com/emprendimientosalvaje/auditoria-de-negocio" target="_blank" rel="noopener">
                Reserva tu llamada de claridad
              </a>
            </>
          )}
        </footer>
      </main>

      <div className={`umbral${umbral ? ' on' : ''}`} aria-hidden="true">
        {/* 11.10K: solo el logo dorado, sin la placa verde (Rubén, 29 dic 2026) */}
        {P && <img alt="" src={entrar === 'k' ? A + 'logo-11-10k-oro.webp' : P.logo} className={entrar ?? ''} />}
      </div>

      <div className={`velo${velo ? ' abierto' : ''}`} onClick={(e) => e.target === e.currentTarget && setVelo(false)}>
        <div className={`entrar${enviado ? ' ok' : ''}${sinCompra ? ' nocli' : ''}${b11 ? ' b11' : ''}`} role="dialog" aria-modal="true" aria-labelledby="en-tit">
          <button className="x" onClick={() => setVelo(false)} aria-label="Cerrar">
            <svg width="14" viewBox="0 0 24 24">
              <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
          {P && entrar && (
            <>
              <img className={`logo ${entrar}`} src={P.logo} alt="" />
              <div className="form">
                <h3 id="en-tit">Entra en {P.nombre}</h3>
                <p className="sub">
                  {compra ? <b>Usa el correo con el que hiciste tu compra.</b> : 'Usa el mismo correo con el que hiciste tu compra.'}
                </p>
                <button className="g" onClick={() => conGoogle(entrar)} disabled={ocupado}>
                  <LogoGoogle />
                  Continuar con Google
                </button>
                <div className="o">o</div>
                <input
                  className="campo"
                  type="email"
                  placeholder="Tu correo"
                  autoComplete="email"
                  value={correo}
                  style={correoMal ? { borderColor: '#c0503a' } : undefined}
                  onChange={(e) => {
                    setCorreo(e.target.value)
                    setCorreoMal(false)
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && enviar(entrar)}
                />
                <button className="btn btn-gold" onClick={() => enviar(entrar)} disabled={ocupado}>
                  Enviarme el enlace de acceso
                </button>
                {aviso && (
                  <p className="nota" style={{ color: '#c0503a' }}>
                    {aviso}
                  </p>
                )}
                <p className="nota">
                  Te llega un enlace a tu correo. Lo pulsas y entras, sin contraseña.
                  <br />
                  Después la sesión se queda abierta en este dispositivo.
                </p>
              </div>
              <div className="sincompra">
                <h3>{correo.trim() ? 'Este correo aún no es de un salvaje' : 'Esta cuenta aún no es de un salvaje'}</h3>
                <p className="sub">
                  {correo.trim() ? (
                    <>
                      No encontramos ninguna compra con <b>{correo.trim()}</b>. Si ya pagaste, prueba con el correo
                      de tu compra.
                    </>
                  ) : (
                    'No encontramos ninguna compra con esa cuenta de Google. Si ya pagaste, entra con el correo de tu compra.'
                  )}
                </p>
                <p className="sub">
                  ¿Quieres entrar? Apúntate a la lista de espera y te escribo yo por WhatsApp.
                </p>
                <a className="btn btn-gold" href={LISTA_ESPERA}>
                  Apuntarme a la lista de espera
                </a>
                <button className="otro" onClick={() => setSinCompra(false)}>
                  Probar con otro correo
                </button>
              </div>
              <div className="solo-is">
                <h3>11.10K se abre desde el Intensivo</h3>
                <p className="sub">
                  Tu acceso es al <b>Intensivo Salvaje</b>. Para entrar en 11.10K, colecciona tus 5 estrellas en la
                  academia y solicita tu plaza desde allí. Rubén revisa cada solicitud y elige quién entra.
                </p>
                <button
                  className="btn btn-gold"
                  onClick={() => {
                    setB11(false)
                    entrarEn('is', true)
                  }}
                >
                  Ir al Intensivo Salvaje <Flecha />
                </button>
              </div>
              <div className="enviado">
                <div className="sobre">
                  <svg width="24" viewBox="0 0 24 24" fill="none" stroke="#a8832f" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <path d="M3 7l9 6 9-6" />
                  </svg>
                </div>
                <h3>Revisa tu correo</h3>
                <p className="sub">
                  Te hemos enviado tu enlace de acceso. Si no lo ves en un minuto, mira en promociones o en spam.
                </p>
                {compra && (
                  <p className="sub">Te llegará todo en tu correo de Bienvenida al Intensivo Salvaje.</p>
                )}
                <p className="sub">
                  ¿No llega? Pídelo con el correo con el que hiciste tu compra o{' '}
                  <a href={WHATSAPP_RUBEN} target="_blank" rel="noopener noreferrer">
                    escríbeme por WhatsApp
                  </a>
                  .
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
