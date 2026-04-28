/**
 * Normaliza la URL de Supabase.
 *
 * El panel de supabase.com a veces expone la URL con `/rest/v1/` al final
 * (esa es la URL del endpoint REST, no la base del proyecto). Si esa URL
 * se pega en `.env.local` los clientes `@supabase/ssr` construyen rutas
 * como `/rest/v1/rest/v1/auth/token` → 404 "Invalid path specified in request URL".
 *
 * Aquí quitamos cualquier path y slash final para dejar solo `https://<ref>.supabase.co`.
 */
export function getSupabaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (!raw) {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL no está configurada')
  }
  try {
    const u = new URL(raw)
    // Solo nos quedamos con origen (protocolo + host + puerto si hay).
    return u.origin
  } catch {
    // Si la env no es una URL válida, quitamos al menos trailing slashes/paths simples.
    return raw.replace(/\/+rest\/v1\/?$/i, '').replace(/\/+$/, '')
  }
}

export function getSupabaseAnonKey(): string {
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!key) {
    throw new Error('NEXT_PUBLIC_SUPABASE_ANON_KEY no está configurada')
  }
  return key
}
