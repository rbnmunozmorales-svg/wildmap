'use client'

import { useState, useTransition } from 'react'
import { registrarme } from '../acciones'
import { metal } from '../tipos'

/**
 * EL FORMULARIO. Dos campos y nada más.
 *
 * Cada campo de más es gente que no se apunta. El teléfono, el nicho y
 * la facturación se preguntan después, cuando ya está dentro del grupo
 * y ya te debe algo.
 */
export function Formulario({
  slug,
  acento,
  principal,
  fecha,
  hora,
}: {
  slug: string
  acento: string
  principal: string
  fecha: string | null
  hora: string | null
}) {
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [enviando, empezar] = useTransition()

  const enviar = (e: React.FormEvent) => {
    e.preventDefault()
    empezar(async () => {
      setError(null)
      const r = await registrarme(slug, nombre, email)
      if (r.ok) window.location.href = `/${slug}/gracias`
      else setError(r.error ?? 'No se ha podido registrar')
    })
  }

  const campo =
    'w-full rounded-xl border px-4 py-3.5 text-[15px] outline-none transition-colors'

  return (
    <div id="registro" className="mx-auto w-full max-w-[440px] scroll-mt-8">
      <p className="text-center text-[14px] font-bold" style={{ color: principal }}>
        👇 Deja aquí tus datos para reservar tu acceso gratuito 👇
      </p>

      <form
        onSubmit={enviar}
        className="mt-4 rounded-2xl border p-6 shadow-sm"
        style={{ borderColor: `${principal}22`, background: '#FFFFFF' }}
      >
        <input
          required
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          placeholder="Tu nombre"
          className={campo}
          style={{ borderColor: `${principal}2E`, color: '#14201F' }}
        />
        <input
          required
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Tu correo"
          className={`${campo} mt-3`}
          style={{ borderColor: `${principal}2E`, color: '#14201F' }}
        />

        <p className="mt-3 text-center text-[11.5px] leading-[1.5] opacity-60">
          Al dejar mi email acepto la{' '}
          <a
            href={`/${slug}/privacidad`}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2"
          >
            política de privacidad
          </a>
        </p>

        <button
          type="submit"
          disabled={enviando}
          className="mt-4 w-full rounded-xl px-6 py-4 text-[14.5px] font-bold uppercase tracking-[0.06em] text-white transition-transform hover:scale-[1.01] disabled:opacity-60"
          style={{
            ...metal(principal),
            boxShadow: `0 10px 26px -14px ${principal}`,
          }}
        >
          {enviando ? 'Reservando…' : 'Quiero acceder gratis al evento'}
        </button>

        {error && (
          <p className="mt-3 text-center text-[12.5px] text-red-700">{error}</p>
        )}
      </form>

      <p className="mt-4 text-center text-[13.5px] font-semibold">
        {[fecha, hora].filter(Boolean).join(' · ') || 'Fecha por confirmar'}
      </p>
      <p className="mt-1 text-center text-[12.5px] opacity-60">Evento 100 % gratuito</p>
    </div>
  )
}
