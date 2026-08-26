import { cache } from 'react'
import { createClient } from './server'

/**
 * El perfil del usuario, UNA SOLA VEZ POR PETICION.
 *
 * Antes cada trozo del codigo se traia las columnas que necesitaba por
 * su cuenta. Pintar `/dashboard` acababa consultando `profiles` cuatro
 * veces: en AppShell, en la propia pantalla, dentro de
 * `getActiveLaunchServer` y dentro de `getLaunchCapacity`.
 *
 * Con la base de datos en Europa y el navegador en Lombok, cada
 * consulta cuesta ~1 segundo. Cuatro consultas identicas eran tres
 * segundos tirados.
 *
 * Aqui se piden TODAS las columnas que alguien necesita, de una vez, y
 * se memoiza durante la peticion. Si haces falta una columna nueva,
 * anadela a este select en vez de crear otra consulta.
 */
export interface PerfilUsuario {
  id: string
  email: string | null
  full_name: string | null
  active_launch_id: string | null
  onboarded_at: string | null
  plan: string | null
}

export const getMyProfile = cache(async (): Promise<PerfilUsuario | null> => {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data } = await supabase
    .from('profiles')
    .select('id, email, full_name, active_launch_id, onboarded_at, plan')
    .eq('id', user.id)
    .maybeSingle()

  return (data as PerfilUsuario | null) ?? null
})
