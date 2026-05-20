import { Polar } from '@polar-sh/sdk'

/**
 * Cliente Polar singleton. Solo se usa en el servidor — el access token
 * NUNCA debe llegar al navegador. Está envuelto en `getPolar()` para
 * fallar rápido si falta la env var.
 */

let cached: Polar | null = null

export function getPolar(): Polar {
  if (cached) return cached

  const accessToken = process.env.POLAR_ACCESS_TOKEN
  if (!accessToken) {
    throw new Error(
      'POLAR_ACCESS_TOKEN no está configurada. Añádela en las env vars del proyecto.'
    )
  }

  // server: 'production' por defecto. Si en algún momento queremos
  // probar contra sandbox, basta con cambiar a 'sandbox' vía env.
  const server =
    process.env.POLAR_SERVER === 'sandbox' ? 'sandbox' : 'production'

  cached = new Polar({
    accessToken,
    server,
  })
  return cached
}
