'use client'

import { useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { signup } from '@/actions/auth'
import { GoogleAuthButton } from './GoogleAuthButton'
import { AuthDivider } from './AuthDivider'

export function SignupForm() {
  const searchParams = useSearchParams()
  // Tras registrarse, el usuario va a `next` si viene en la URL, y si
  // no, al camino.
  const next = searchParams.get('next') ?? '/camino'

  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(formData: FormData) {
    setLoading(true)
    setError(null)
    if (next) formData.set('next', next)

    const result = await signup(formData)

    if (result?.error) {
      setError(result.error)
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <GoogleAuthButton redirectTo={next} />

      <AuthDivider />

      <form action={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-neutral-700">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            className="mt-1 block w-full rounded-md border border-neutral-300 px-3 py-2 shadow-sm focus:border-salvaje focus:outline-none focus:ring-1 focus:ring-salvaje"
          />
        </div>

        <div>
          <label htmlFor="password" className="block text-sm font-medium text-neutral-700">
            Contraseña
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={6}
            className="mt-1 block w-full rounded-md border border-neutral-300 px-3 py-2 shadow-sm focus:border-salvaje focus:outline-none focus:ring-1 focus:ring-salvaje"
          />
          <p className="mt-1 text-xs text-neutral-500">Mínimo 6 caracteres</p>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-md bg-salvaje-deep px-4 py-2 font-display font-bold text-white disabled:opacity-50"
        >
          {loading ? 'Creando cuenta...' : 'Crear cuenta'}
        </button>
      </form>
    </div>
  )
}
