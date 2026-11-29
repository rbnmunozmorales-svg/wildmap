'use client'

import { useState } from 'react'
import { updatePassword } from '@/actions/auth'

export function UpdatePasswordForm() {
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [ver, setVer] = useState(false)

  async function handleSubmit(formData: FormData) {
    setLoading(true)
    setError(null)
    const result = await updatePassword(formData)
    if (result?.error) {
      setError(result.error)
      setLoading(false)
    }
  }

  return (
    <form action={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="password" className="block text-[12.5px] font-bold text-neutral-900">
          Tu contraseña
        </label>
        {/* Con un ojo para verla. Escribir a ciegas una contraseña que
            acabas de inventar es de donde salen la mitad de los "no
            puedo entrar" del día siguiente. */}
        <div className="relative mt-2">
          <input
            id="password"
            name="password"
            type={ver ? 'text' : 'password'}
            required
            minLength={6}
            autoFocus
            className="block w-full rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 pr-16 text-[14px] text-neutral-900 outline-none transition-colors focus:border-salvaje focus:bg-cream"
          />
          <button
            type="button"
            onClick={() => setVer(!ver)}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-[11px] font-semibold text-neutral-500 transition-colors hover:text-neutral-900"
          >
            {ver ? 'Ocultar' : 'Ver'}
          </button>
        </div>
        <p className="mt-1.5 text-[11.5px] text-neutral-400">Mínimo 6 caracteres</p>
      </div>

      {error && <p className="text-[12.5px] text-status-red">{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="bg-salvaje-deep w-full rounded-lg px-4 py-3 text-[13.5px] font-bold text-white disabled:opacity-50"
      >
        {loading ? 'Entrando…' : 'Entrar'}
      </button>
    </form>
  )
}
