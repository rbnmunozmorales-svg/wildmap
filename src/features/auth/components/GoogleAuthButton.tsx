'use client'

import { useEffect, useState } from 'react'
import { GoogleSignInButton } from './GoogleSignInButton'
import { GoogleRedirectButton } from './GoogleRedirectButton'

/**
 * Botón ÚNICO de Google. Elige el flujo correcto según el navegador,
 * para que el usuario nunca vea dos opciones ni tenga que diagnosticar
 * un problema técnico en el momento de entrar.
 *
 *   · WebKit (Safari en Mac, y cualquier navegador en iPhone/iPad)
 *     → flujo REDIRECT. El popup de Google Identity Services se rompe
 *       con la Intelligent Tracking Prevention de Safari: sale en
 *       blanco y devuelve al login.
 *
 *   · Resto (Chrome, Firefox, Edge, Brave, Opera)
 *     → flujo POPUP con ID token. Es el bueno: en el consentimiento de
 *       Google el usuario ve solo nuestro dominio, nunca la dirección
 *       interna de Supabase.
 *
 * La detección corre en el cliente, después del montaje, para no romper
 * la hidratación de React (el servidor no sabe qué navegador es).
 */

function necesitaRedirect(): boolean {
  if (typeof navigator === 'undefined') return true

  const ua = navigator.userAgent

  // iPhone / iPad. Ojo: el iPad moderno se identifica como Mac, se
  // distingue por tener puntos táctiles.
  const esIOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

  // Safari de escritorio. Todos los demás navegadores meten su propio
  // identificador además de "Safari" en el user agent.
  const esSafari =
    /Safari/.test(ua) && !/Chrome|Chromium|CriOS|FxiOS|Edg|OPR|Brave/.test(ua)

  return esIOS || esSafari
}

interface Props {
  redirectTo?: string
}

export function GoogleAuthButton({ redirectTo }: Props) {
  const [modo, setModo] = useState<'cargando' | 'popup' | 'redirect'>('cargando')

  useEffect(() => {
    setModo(necesitaRedirect() ? 'redirect' : 'popup')
  }, [])

  // Hueco del mismo tamaño que el botón, para que no salte el layout.
  if (modo === 'cargando') {
    return (
      <div
        className="h-[46px] w-[320px] animate-pulse rounded-md bg-neutral-100"
        aria-hidden="true"
      />
    )
  }

  return modo === 'redirect' ? (
    <GoogleRedirectButton redirectTo={redirectTo} />
  ) : (
    <GoogleSignInButton redirectTo={redirectTo} />
  )
}
