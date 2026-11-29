import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'

export interface Salvaje {
  id: string
  nombre: string
  email: string
  admitido: string
  /** null mientras no ha entrado ni una vez. */
  primeraEntrada: string | null
  ultimaEntrada: string | null
}

/**
 * QUIÉN ESTÁ DENTRO.
 *
 * Se lee de `auth.users` con la clave de servicio, no de `profiles`:
 * lo que interesa aquí es si la persona ha llegado a entrar, y eso solo
 * lo sabe la tabla de sesiones de la autenticación.
 *
 * Esta función NO se expone a nadie más: la pantalla que la usa está
 * detrás de `soyAdmin`, y la clave de servicio jamás sale del servidor.
 */
export const listarSalvajes = cache(async (): Promise<Salvaje[]> => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !clave) return []

  const r = await fetch(`${url.replace(/\/rest\/v1\/?$/, '')}/auth/v1/admin/users?per_page=200`, {
    headers: { apikey: clave, Authorization: `Bearer ${clave}` },
    cache: 'no-store',
  })
  if (!r.ok) {
    console.error(`[admision] no se pudo leer la lista: ${r.status}`)
    return []
  }
  const datos = (await r.json()) as {
    users?: {
      id: string
      email?: string
      created_at: string
      last_sign_in_at: string | null
      confirmed_at: string | null
      user_metadata?: { full_name?: string }
    }[]
  }

  return (datos.users ?? [])
    .map((u) => ({
      id: u.id,
      nombre: u.user_metadata?.full_name ?? '',
      email: u.email ?? '',
      admitido: u.created_at,
      primeraEntrada: u.confirmed_at,
      ultimaEntrada: u.last_sign_in_at,
    }))
    .sort((a, b) => (a.admitido < b.admitido ? 1 : -1))
})

/** El lanzamiento activo de cada uno, para saber si ya arrancó. */
export const contarProgreso = cache(async (): Promise<Map<string, number>> => {
  const supabase = await createClient()
  const { data } = await supabase
    .from('fichas_salvajes')
    .select('id, modulo_actual')
  const m = new Map<string, number>()
  for (const f of data ?? []) m.set(f.id as string, (f.modulo_actual as number) ?? 0)
  return m
})
