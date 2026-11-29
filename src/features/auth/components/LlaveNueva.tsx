'use client'

import { useState } from 'react'
import { resetPassword } from '@/actions/auth'

/**
 * CUANDO LA LLAVE YA NO SIRVE.
 *
 * Los enlaces del correo son de un solo uso y caducan. Se gastan más de
 * lo que parece: si el antivirus del correo o la vista previa de
 * WhatsApp abren el enlace antes que la persona, cuando ella pulsa ya
 * está usado.
 *
 * Hasta hoy, en ese caso salía el formulario de elegir contraseña como
 * si todo fuera bien, y al darle a Entrar aparecía "Auth session
 * missing!" en inglés. Una clienta se quedó fuera con esa pantalla
 * delante y sin nada que pulsar.
 *
 * Ahora se le dice lo que pasa y se le da la salida en el mismo sitio:
 * su correo y un botón. Sin pedirle nada a nadie y sin salir de aquí.
 */
export function LlaveNueva({ motivo }: { motivo: 'caducada' | 'rota' | 'sin-sesion' }) {
  const [enviado, setEnviado] = useState(false)
  const [yendo, setYendo] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const titulo =
    motivo === 'rota'
      ? 'Ese enlace está incompleto'
      : 'Ese enlace ya se ha usado'

  if (enviado) {
    return (
      <div className="mt-8 rounded-xl border border-neutral-200 bg-cream px-5 py-6 text-center">
        <p className="text-[14px] font-bold text-neutral-900">Mira tu correo</p>
        <p className="mt-2 text-[13px] leading-[1.7] text-neutral-500">
          Si esa dirección tiene cuenta, acabas de recibir una llave nueva.
          Ábrela desde el correo y entras.
        </p>
      </div>
    )
  }

  return (
    <div className="mt-8">
      <div className="rounded-xl border border-neutral-200 bg-cream px-5 py-5">
        <p className="text-[14px] font-bold text-neutral-900">{titulo}</p>
        <p className="mt-2 text-[13px] leading-[1.7] text-neutral-500">
          Los enlaces valen una sola vez. Escribe tu correo y te mando otro
          ahora mismo.
        </p>
      </div>

      <form
        className="mt-4"
        action={async (datos: FormData) => {
          setYendo(true)
          setError(null)
          const r = await resetPassword(datos)
          setYendo(false)
          if (r?.error) return setError(r.error)
          setEnviado(true)
        }}
      >
        <label htmlFor="email" className="block text-[13px] font-bold text-neutral-900">
          Tu correo
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          inputMode="email"
          placeholder="el mismo con el que te dimos acceso"
          className="mt-2 w-full rounded-lg border border-neutral-200 bg-off-white px-3.5 py-3 text-[14px] text-neutral-900 outline-none focus:border-salvaje focus:bg-cream"
        />

        {error && <p className="mt-2 text-[13px] text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={yendo}
          className="bg-salvaje-deep mt-4 w-full rounded-lg px-5 py-3 text-[14px] font-bold text-white disabled:opacity-50"
        >
          {yendo ? 'Enviando…' : 'Mándame una llave nueva'}
        </button>
      </form>
    </div>
  )
}
