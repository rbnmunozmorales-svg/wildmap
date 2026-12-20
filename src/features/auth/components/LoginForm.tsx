'use client'

import { useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { login, resetPassword } from '@/actions/auth'
import { GoogleAuthButton } from './GoogleAuthButton'
import { AuthDivider } from './AuthDivider'
import { MENSAJE_SIN_ACCESO, WHATSAPP_RUBEN } from '@/features/acceso/mensajes'

/**
 * ENTRAR SIN ESPERAR A UN CORREO.
 *
 * Esta pantalla ponía arriba y en grande "Mándame el enlace para
 * entrar", y el botón de Google escondido debajo de una raya. El
 * resultado, medido el 24 nov 2026: 14 de 22 clientes tienen Gmail y
 * CERO habían entrado con Google nunca. Entraban pidiendo un correo,
 * esperándolo, buscándolo en spam, cada vez.
 *
 * Eso no es un login, es un trámite. Y era el motivo que ellos mismos
 * daban para no entrar.
 *
 * Ahora el orden es el de la vida real:
 *
 *   1 · Google. Un toque, sin escribir nada. Para los 14 de Gmail.
 *   2 · Correo y contraseña, con `autoComplete` bien puesto para que
 *       el navegador la guarde y la rellene sola. Esto es lo que hace
 *       cualquier web normal, y es lo que sirve a los 8 que no tienen
 *       Gmail.
 *   3 · El enlace por correo, abajo y pequeño. Sigue existiendo
 *       porque hay quien no tiene ni Google ni contraseña, pero deja
 *       de ser lo primero que se ve.
 *
 * Entrar con Google NO crea una cuenta nueva: Supabase la enlaza con
 * la que ya tiene si el correo coincide y está confirmado, y lo está
 * en 20 de los 22. Entran a su cuenta, con su progreso.
 */
export function LoginForm() {
  const searchParams = useSearchParams()
  const oauthError = searchParams.get('error')

  const [error, setError] = useState<string | null>(
    oauthError === 'auth_callback_failed'
      ? 'No se pudo entrar con Google. Prueba con tu correo.'
      : oauthError === 'sin_acceso'
        ? MENSAJE_SIN_ACCESO
        : null,
  )
  const [cargando, setCargando] = useState(false)
  const [enviado, setEnviado] = useState<string | null>(null)
  /** El enlace por correo, plegado. Ya no es el camino principal. */
  const [conEnlace, setConEnlace] = useState(false)

  /** EL CAMINO PRINCIPAL. Solo el correo. */
  async function pedirEnlace(formData: FormData) {
    setCargando(true)
    setError(null)
    const r = await resetPassword(formData)
    setCargando(false)
    if (r?.error) {
      setError(r.error)
      return
    }
    setEnviado(String(formData.get('email') ?? '').trim().toLowerCase())
  }

  async function entrarConClave(formData: FormData) {
    setCargando(true)
    setError(null)
    const r = await login(formData)
    if (r?.error) {
      setError(r.error)
      setCargando(false)
    }
  }

  // Enlace mandado. Aquí no hay nada más que hacer en esta pantalla.
  if (enviado) {
    return (
      <div className="space-y-5 text-center">
        <p className="text-[15px] font-bold text-neutral-900">
          Mira tu correo
        </p>
        <p className="text-[14px] leading-[1.7] text-neutral-500">
          Te acabamos de mandar un enlace a <b>{enviado}</b>. Ábrelo y
          estás dentro. Si no lo ves en un par de minutos, mira en spam.
        </p>
        <button
          type="button"
          onClick={() => {
            setEnviado(null)
            setError(null)
          }}
          className="text-[13px] font-semibold text-neutral-500 underline underline-offset-4 hover:text-neutral-900"
        >
          Usar otro correo
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {/* CIERRE DE ACCESO: entró con un correo que no es de ningún
          cliente. Arriba y claro, antes que cualquier botón. */}
      {(oauthError === 'sin_acceso' || error === MENSAJE_SIN_ACCESO) && (
        <div className="rounded-lg border border-[#e4b5ad] bg-[#fdf3f1] px-4 py-3 text-center text-[13.5px] leading-[1.6] text-[#8c2b1f]">
          <p>{MENSAJE_SIN_ACCESO}</p>
          <a
            href={WHATSAPP_RUBEN}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2.5 inline-block rounded-full border border-[#8c2b1f]/30 bg-white px-4 py-1.5 text-[13px] font-medium text-[#8c2b1f] hover:bg-[#fff7f5]"
          >
            ¿No sabes cuál es? Escríbeme por WhatsApp
          </a>
        </div>
      )}
      {/* 1 · GOOGLE, PRIMERO Y SOLO. Catorce de veintidós entran aquí
             con un toque y sin escribir nada. */}
      <GoogleAuthButton />
      <p className="text-center text-[12.5px] leading-[1.6] text-neutral-400">
        Si tu correo es de Gmail, esto es un toque y ya estás dentro.
      </p>

      <AuthDivider />

      {/* 2 · CORREO Y CONTRASEÑA, como cualquier web.
             El `autoComplete` es lo que hace que el navegador la
             guarde la primera vez y la rellene todas las demás. Sin
             eso, una contraseña es una cosa más que recordar. */}
      <form action={entrarConClave} className="space-y-3">
        <label htmlFor="email2" className="block text-[13px] font-semibold text-neutral-700">
          Tu correo
        </label>
        <input
          id="email2"
          name="email"
          type="email"
          required
          autoComplete="username"
          placeholder="el mismo con el que te dimos acceso"
          className="block w-full rounded-lg border border-neutral-300 px-3.5 py-3 text-[15px] placeholder:text-neutral-400 focus:border-salvaje focus:outline-none focus:ring-1 focus:ring-salvaje"
        />
        <label htmlFor="password" className="block text-[13px] font-semibold text-neutral-700">
          Tu contraseña
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="block w-full rounded-lg border border-neutral-300 px-3.5 py-3 text-[15px] focus:border-salvaje focus:outline-none focus:ring-1 focus:ring-salvaje"
        />
        <button
          type="submit"
          disabled={cargando}
          className="w-full rounded-lg bg-salvaje-deep px-4 py-3 text-[13px] font-bold uppercase tracking-[0.14em] text-white disabled:opacity-50"
        >
          {cargando ? 'Entrando…' : 'Entrar'}
        </button>
      </form>

      {error && error !== MENSAJE_SIN_ACCESO && (
        <p className="text-center text-[13px] text-[#8c2b1f]">{error}</p>
      )}

      {/* 3 · EL ENLACE POR CORREO, el plan C.
             Sigue aquí porque hay quien no tiene contraseña puesta,
             pero plegado: si se enseña abierto vuelve a ser el camino
             principal y volvemos a donde estábamos. */}
      {!conEnlace ? (
        <p className="border-t border-neutral-200 pt-5 text-center">
          <button
            type="button"
            onClick={() => setConEnlace(true)}
            className="text-[13px] text-neutral-500 underline underline-offset-4 hover:text-neutral-900"
          >
            No tengo contraseña, mándame un enlace
          </button>
        </p>
      ) : (
        <form action={pedirEnlace} className="space-y-3 border-t border-neutral-200 pt-5">
          <label htmlFor="email" className="block text-[13px] font-semibold text-neutral-700">
            Tu correo
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            autoFocus
            placeholder="el mismo con el que te dimos acceso"
            className="block w-full rounded-lg border border-neutral-300 px-3.5 py-3 text-[15px] placeholder:text-neutral-400 focus:border-salvaje focus:outline-none focus:ring-1 focus:ring-salvaje"
          />
          <button
            type="submit"
            disabled={cargando}
            className="w-full rounded-lg border border-neutral-300 px-4 py-3 text-[13px] font-bold uppercase tracking-[0.14em] text-neutral-700 disabled:opacity-50"
          >
            {cargando ? 'Mandando…' : 'Mándame el enlace'}
          </button>
          <p className="text-center text-[12.5px] leading-[1.6] text-neutral-400">
            Te llega un enlace, lo abres y estás dentro. Luego ponte una
            contraseña y no vuelves a esperar.
          </p>
        </form>
      )}
    </div>
  )
}
