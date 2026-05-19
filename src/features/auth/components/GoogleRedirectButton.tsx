'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

/**
 * Botón alternativo de Google Sign-In con flujo OAuth tradicional
 * (REDIRECT, no popup).
 *
 * Pensado como fallback para Safari, que rompe el flujo popup +
 * Google Identity Services por su Intelligent Tracking Prevention.
 * El popup de Google sale en blanco y vuelve al login.
 *
 * Diferencia con GoogleSignInButton (FedCM popup):
 *   - Aquí NO usamos GIS ni FedCM
 *   - Llamamos a supabase.auth.signInWithOAuth({ provider: 'google' })
 *   - Supabase redirige a accounts.google.com → user consiente →
 *     Google redirige a /auth/v1/callback en Supabase → Supabase
 *     redirige a nuestro callback /callback con el code →
 *     intercambiamos por sesión.
 *   - Funciona en TODOS los navegadores (Safari, Chrome, Firefox, Brave).
 *
 * El callback handler ya existe en src/app/(auth)/callback/route.ts.
 */

interface Props {
  redirectTo?: string
}

export function GoogleRedirectButton({ redirectTo = '/dashboard' }: Props) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleClick() {
    setLoading(true)
    setError(null)
    const supabase = createClient()
    // Construimos el redirect URL apuntando a nuestro callback
    const origin =
      typeof window !== 'undefined' ? window.location.origin : ''
    const { error: authError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${origin}/callback?next=${encodeURIComponent(redirectTo)}`,
        // Solicitar scopes mínimos
        scopes: 'openid email profile',
      },
    })
    if (authError) {
      setError(authError.message)
      setLoading(false)
    }
    // Si todo va bien, supabase redirige a Google → el browser navega.
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        onClick={handleClick}
        disabled={loading}
        className="flex w-[320px] items-center justify-center gap-2.5 rounded-md border border-neutral-300 bg-white px-4 py-2.5 text-[14px] font-medium text-neutral-700 transition-all hover:border-neutral-400 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-60"
        style={{ fontFamily: "'Inter', system-ui, sans-serif" }}
      >
        <GoogleLogo />
        {loading ? 'Redirigiendo a Google…' : 'Continuar con Google (redirección)'}
      </button>
      <p
        className="text-[11px] text-neutral-500"
        style={{ fontFamily: "'Inter', system-ui, sans-serif" }}
      >
        Usa este botón si el de arriba no funciona en tu navegador
      </p>
      {error && (
        <p className="text-[12px] text-red-600">{error}</p>
      )}
    </div>
  )
}

function GoogleLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden>
      <path
        fill="#4285F4"
        d="M17.64 9.205c0-.639-.057-1.252-.164-1.841H9v3.481h4.844a4.14 4.14 0 01-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 009 18z"
      />
      <path
        fill="#FBBC05"
        d="M3.964 10.71A5.41 5.41 0 013.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 000 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 00.957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"
      />
    </svg>
  )
}
