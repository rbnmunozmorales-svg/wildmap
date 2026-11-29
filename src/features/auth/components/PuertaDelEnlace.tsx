'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { createClient } from '@/lib/supabase/client'
import { LlaveNueva } from './LlaveNueva'

/**
 * LA PUERTA DEL ENLACE DEL CORREO.
 *
 * El enlace de admisión no trae la sesión en la dirección, la trae
 * DETRÁS DE LA ALMOHADILLA:
 *
 *   /update-password#access_token=…&refresh_token=…&type=invite
 *
 * Y todo lo que va detrás de la almohadilla NUNCA llega al servidor.
 * Solo lo ve el navegador.
 *
 * Por eso, hasta hoy, esta pantalla se pintaba con la sesión que
 * hubiera en la cookie. Si el que abría el correo ya tenía otra
 * cuenta abierta, veía la suya, y al guardar la contraseña se la
 * cambiaba a SÍ MISMO. Y si no tenía ninguna, no se creaba sesión y
 * no podía entrar nadie.
 *
 * Esto lo arregla: lee los dos vales del enlace, los canjea por una
 * sesión de verdad (que sí escribe cookies), borra la almohadilla de
 * la barra del navegador y vuelve a pedir la pantalla al servidor,
 * ya con la persona correcta dentro.
 */
export function PuertaDelEnlace({
  children,
  sinSesion = false,
}: {
  children: ReactNode
  /** El servidor no ha visto a nadie. Sin vales en la dirección, no hay
   *  nada que canjear y el formulario no podría guardar nada. */
  sinSesion?: boolean
}) {
  // Empieza esperando si hay vales en la dirección: así no se enseña
  // ni un segundo el correo de la sesión anterior.
  const [entrando, setEntrando] = useState<boolean | null>(null)
  const [fallo, setFallo] = useState<string | null>(null)

  useEffect(() => {
    const hash = window.location.hash
    // EL ENLACE VIENE CON UN ERROR DENTRO.
    //
    // Supabase devuelve el fallo también detrás de la almohadilla,
    // "#error=access_denied&error_code=otp_expired". Antes se ignoraba,
    // se pintaba el formulario como si nada y al guardar salía "Auth
    // session missing!". Ahora se reconoce y se ofrece llave nueva.
    if (hash.includes('error=') || hash.includes('error_code=')) {
      setFallo('caducada')
      setEntrando(false)
      return
    }
    if (!hash.includes('access_token')) {
      setEntrando(false)
      return
    }
    setEntrando(true)

    const vales = new URLSearchParams(hash.slice(1))
    const access_token = vales.get('access_token')
    const refresh_token = vales.get('refresh_token')
    if (!access_token || !refresh_token) {
      setFallo('caducada')
      setEntrando(false)
      return
    }

    createClient()
      .auth.setSession({ access_token, refresh_token })
      .then(({ error }) => {
        if (error) {
          setFallo('caducada')
          setEntrando(false)
          return
        }
        // Recarga entera, no un refresco.
        //
        // `router.refresh()` sale corriendo antes de que la cookie
        // esté escrita, así que el servidor volvía a pintar sin
        // sesión y la pantalla no decía su nombre. Una navegación de
        // verdad garantiza que la cookie ya viaja en la petición.
        //
        // De paso se lleva la almohadilla, que contiene los tokens y
        // no debe quedarse en el historial del navegador.
        window.location.replace(window.location.pathname)
      })
  }, [])

  if (entrando === null || entrando) {
    return (
      <p className="mt-9 text-center text-[14px] text-neutral-500">
        Un momento, te estamos abriendo la puerta…
      </p>
    )
  }

  // Sin vales y sin sesión, el formulario no puede guardar nada: lo
  // único honesto es decirlo y dar la salida.
  if (fallo || sinSesion) return <LlaveNueva motivo={fallo ? 'caducada' : 'sin-sesion'} />

  return <>{children}</>
}
