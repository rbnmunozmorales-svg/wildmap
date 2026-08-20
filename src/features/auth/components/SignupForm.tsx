'use client'

import { useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { signup } from '@/actions/auth'
import { GoogleSignInButton } from './GoogleSignInButton'
import { AuthDivider } from './AuthDivider'

export function SignupForm() {
  const searchParams = useSearchParams()
  // Si el usuario viene del pricing del landing, `plan=starter|professional`
  // y `next=/api/checkout?plan=...` — los propagamos al action y al
  // botón de Google para que, tras autenticar, el usuario aterrice en
  // el checkout de Polar sin pasos extra.
  const plan = searchParams.get('plan') ?? ''
  const next =
    searchParams.get('next') ??
    (plan ? `/api/checkout?plan=${plan}` : '/dashboard')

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
      <GoogleSignInButton redirectTo={next} />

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

        {plan && (
          <p className="text-xs text-neutral-600">
            Plan elegido: <strong className="text-salvaje">{plan === 'starter' ? 'Starter (97€/mes)' : 'Professional (147€/mes)'}</strong> · 30 días gratis
          </p>
        )}

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-md bg-salvaje px-4 py-2 font-display font-bold text-white hover:bg-salvaje-deep disabled:opacity-50 transition-colors"
        >
          {loading ? 'Creando cuenta...' : 'Crear cuenta'}
        </button>
      </form>
    </div>
  )
}
