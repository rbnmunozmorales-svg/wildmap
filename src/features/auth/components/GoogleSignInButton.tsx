'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Script from 'next/script'
import { createClient } from '@/lib/supabase/client'
import { TRAS_ENTRAR } from '@/lib/rutas'
import { MENSAJE_SIN_ACCESO } from '@/features/acceso/mensajes'

/**
 * Google Sign-In con flujo "ID Token" (Google Identity Services + Supabase
 * `signInWithIdToken`).
 *
 * VENTAJA SOBRE OAuth redirect: el popup de consentimiento de Google
 * muestra SOLO `wildmap.es`, nunca el dominio interno de Supabase
 * (`<proyecto>.supabase.co`). El intercambio de token ocurre vía JS,
 * sin redirect.
 *
 * Flujo:
 *  1. GIS carga `https://accounts.google.com/gsi/client` (Script).
 *  2. `google.accounts.id.initialize` registra nuestro callback.
 *  3. `renderButton` pinta el botón oficial de Google en el div.
 *  4. Al click, Google abre popup → usuario consiente → JS recibe ID token.
 *  5. Pasamos el token a `supabase.auth.signInWithIdToken` → sesión creada.
 *  6. `router.push(redirectTo)` lleva al dashboard.
 *
 * No se usa `signInWithOAuth` ni el callback `/auth/callback` — el flujo
 * antiguo redirigía a `<proyecto>.supabase.co/auth/v1/callback` y ese era
 * exactamente el dominio que aparecía en el popup de Google.
 */

interface GoogleSignInButtonProps {
  redirectTo?: string
}

export function GoogleSignInButton({
  redirectTo = TRAS_ENTRAR,
}: GoogleSignInButtonProps) {
  const router = useRouter()
  const buttonRef = useRef<HTMLDivElement>(null)
  const [scriptReady, setScriptReady] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!scriptReady) return
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID
    if (!clientId) {
      setError(
        'Falta NEXT_PUBLIC_GOOGLE_CLIENT_ID en las variables de entorno.'
      )
      return
    }
    if (typeof window === 'undefined') return
    const gis = window.google?.accounts?.id
    if (!gis) return

    const supabase = createClient()

    gis.initialize({
      client_id: clientId,
      ux_mode: 'popup',
      auto_select: false,
      // FedCM = la API moderna que Chrome usa para los popups de identidad.
      // Sin esto, Chrome muestra warnings de "third-party cookies".
      use_fedcm_for_prompt: true,
      callback: async (response: { credential?: string }) => {
        if (!response.credential) {
          setError('Google no devolvió token. Intenta de nuevo.')
          return
        }
        setLoading(true)
        setError(null)
        const { error: authError } = await supabase.auth.signInWithIdToken({
          provider: 'google',
          token: response.credential,
        })
        if (authError) {
          // Altas cerradas: Google de alguien sin cuenta. Mismo aviso que la puerta.
          const cerrado = authError.code === 'signup_disabled' || /signups not allowed/i.test(authError.message)
          setError(cerrado ? MENSAJE_SIN_ACCESO : authError.message)
          setLoading(false)
          return
        }
        // Sesión creada. router.refresh para que los Server Components
        // (AppShell, etc.) re-renderen con el user logged-in antes de
        // navegar — evita un flash de la página de login.
        router.refresh()
        router.push(redirectTo)
      },
    })

    if (buttonRef.current) {
      // Limpiar contenido previo (en navegación cliente entre /login y
      // /signup el efecto se re-ejecuta y GIS añade un botón duplicado).
      buttonRef.current.innerHTML = ''
      gis.renderButton(buttonRef.current, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'rectangular',
        logo_alignment: 'left',
        width: 320,
      })
    }
  }, [scriptReady, redirectTo, router])

  return (
    <>
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onReady={() => setScriptReady(true)}
      />
      <div className="flex flex-col items-center gap-2">
        <div
          ref={buttonRef}
          className="min-h-[44px] w-[320px]"
          aria-label="Continuar con Google"
        />
        {loading && (
          <p className="text-[12px] text-neutral-500">Iniciando sesión…</p>
        )}
        {error && <p className="text-[12px] text-red-600">{error}</p>}
      </div>
    </>
  )
}

// Tipos mínimos para `window.google.accounts.id` (la lib GIS de Google).
// Solo declaramos lo que usamos — el resto queda como `any` interno.
declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string
            callback: (response: { credential?: string }) => void
            ux_mode?: 'popup' | 'redirect'
            auto_select?: boolean
            use_fedcm_for_prompt?: boolean
          }) => void
          renderButton: (
            parent: HTMLElement,
            options: {
              type?: 'standard' | 'icon'
              theme?: 'outline' | 'filled_blue' | 'filled_black'
              size?: 'large' | 'medium' | 'small'
              text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin'
              shape?: 'rectangular' | 'pill' | 'circle' | 'square'
              logo_alignment?: 'left' | 'center'
              width?: number
            }
          ) => void
          prompt: () => void
        }
      }
    }
  }
}
