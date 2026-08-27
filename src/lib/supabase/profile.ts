import { cache } from 'react'
import { cookies } from 'next/headers'
import { createClient } from './server'
import type { Launch } from '@/types/database'

/**
 * El perfil del usuario y su lanzamiento activo, UNA SOLA VEZ POR
 * PETICION y en UN SOLO VIAJE a la base de datos.
 *
 * ---------------------------------------------------------------
 *  POR QUE ESTA ASI
 * ---------------------------------------------------------------
 * Con la base de datos en Europa y el navegador en Lombok, cada viaje
 * cuesta ~1 segundo. Pintar una pantalla encadenaba cinco:
 *
 *   1. auth.getUser()            validar la sesion
 *   2. select profiles           el perfil
 *   3. select launches           el lanzamiento activo
 *   4. select ofertas            desde el servicio
 *   5. select ofertas otra vez   desde la pantalla
 *
 * Aqui se atacan los tres primeros:
 *
 *  · El id del usuario se lee de la cookie SIN red, asi que la
 *    consulta del perfil puede salir EN PARALELO con la validacion
 *    de sesion en vez de esperarla. Dos viajes pasan a ser uno.
 *  · El lanzamiento activo viene EMBEBIDO en la misma consulta del
 *    perfil, aprovechando la clave foranea. Otro viaje menos.
 *
 * La seguridad no se relaja: `auth.getUser()` se sigue esperando
 * antes de devolver nada, y las politicas RLS filtran por auth.uid()
 * en la propia base de datos. El id sacado de la cookie solo sirve
 * para lanzar la consulta antes, nunca para autorizar.
 */

export interface PerfilUsuario {
  id: string
  email: string | null
  full_name: string | null
  active_launch_id: string | null
  onboarded_at: string | null
  plan: string | null
}

const COLUMNAS =
  'id, email, full_name, active_launch_id, onboarded_at, plan'

/** Id del usuario leido de la cookie. Sin red. Null si no se puede. */
async function idDesdeLaCookie(): Promise<string | null> {
  try {
    const store = await cookies()
    const trozos = store
      .getAll()
      .filter((c) => c.name.startsWith('sb-') && c.name.includes('-auth-token'))
      .sort((a, b) => a.name.localeCompare(b.name))

    if (trozos.length === 0) return null

    let bruto = trozos.map((c) => c.value).join('')
    if (bruto.startsWith('base64-')) {
      bruto = Buffer.from(bruto.slice(7), 'base64').toString('utf8')
    }

    const token: string | undefined = JSON.parse(bruto)?.access_token
    if (!token) return null

    const carga = JSON.parse(
      Buffer.from(token.split('.')[1], 'base64').toString('utf8'),
    )
    return typeof carga?.sub === 'string' ? carga.sub : null
  } catch {
    return null
  }
}

interface PerfilConLanzamiento {
  perfil: PerfilUsuario | null
  lanzamientoActivo: Launch | null
}

const cargar = cache(async (): Promise<PerfilConLanzamiento> => {
  const supabase = await createClient()
  const idProbable = await idDesdeLaCookie()

  const consulta = idProbable
    ? supabase
        .from('profiles')
        .select(`${COLUMNAS}, activo:launches!profiles_active_launch_id_fkey(*)`)
        .eq('id', idProbable)
        .maybeSingle()
    : null

  // La validacion de sesion y la consulta del perfil viajan a la vez.
  const [{ data: { user } }, resultado] = await Promise.all([
    supabase.auth.getUser(),
    consulta ?? Promise.resolve({ data: null }),
  ])

  if (!user) return { perfil: null, lanzamientoActivo: null }

  // Si la cookie no dio id, o dio uno que no coincide con el usuario
  // validado, se hace la consulta buena. Camino raro, casi nunca ocurre.
  let fila = resultado?.data as (PerfilUsuario & { activo?: Launch | null }) | null
  if (!fila || fila.id !== user.id) {
    const { data } = await supabase
      .from('profiles')
      .select(`${COLUMNAS}, activo:launches!profiles_active_launch_id_fkey(*)`)
      .eq('id', user.id)
      .maybeSingle()
    fila = data as typeof fila
  }

  if (!fila) return { perfil: null, lanzamientoActivo: null }

  const { activo, ...perfil } = fila
  return {
    perfil: perfil as PerfilUsuario,
    lanzamientoActivo: (activo as Launch | null) ?? null,
  }
})

export const getMyProfile = cache(async (): Promise<PerfilUsuario | null> => {
  return (await cargar()).perfil
})

/** El lanzamiento activo, sin coste extra: viene en la misma consulta. */
export const getMyActiveLaunch = cache(async (): Promise<Launch | null> => {
  return (await cargar()).lanzamientoActivo
})
