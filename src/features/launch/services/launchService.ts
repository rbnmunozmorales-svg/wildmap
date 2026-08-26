import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'
import { getMyProfile } from '@/lib/supabase/profile'
import type { Launch, ProfileType } from '@/types/database'
import { getPlan, type PlanId } from '../config/planLimits'

/**
 * Devuelve el lanzamiento marcado como activo en profiles.active_launch_id.
 * Si no hay ninguno marcado, toma el más reciente (fallback para usuarios
 * antiguos sin active_launch_id aún, o para flujos recién creados).
 */
export const getActiveLaunchServer = cache(async (): Promise<Launch | null> => {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  // Reutiliza el perfil ya traido en esta peticion, no lo vuelve a pedir.
  const profile = await getMyProfile()

  if (profile?.active_launch_id) {
    const { data } = await supabase
      .from('launches')
      .select('*')
      .eq('id', profile.active_launch_id)
      .eq('owner_id', user.id)
      .maybeSingle()
    if (data) return data as Launch
  }

  // Fallback: último lanzamiento creado
  const { data } = await supabase
    .from('launches')
    .select('*')
    .eq('owner_id', user.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  return (data as Launch | null) ?? null
})

/** Lista todos los lanzamientos del usuario actual. */
export const listMyLaunches = cache(async (): Promise<Launch[]> => {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data } = await supabase
    .from('launches')
    .select('*')
    .eq('owner_id', user.id)
    .order('created_at', { ascending: false })

  return (data as Launch[] | null) ?? []
})

/**
 * Cuántos lanzamientos tiene el usuario y cuántos le permite su plan.
 * Un lanzamiento CERRADO no cuenta como "activo" en el sentido de cupo.
 */
export const getLaunchCapacity = cache(async (): Promise<{
  plan: ReturnType<typeof getPlan>
  used: number
  max: number
  canCreate: boolean
}> => {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return { plan: getPlan(null), used: 0, max: 0, canCreate: false }
  }

  const profile = await getMyProfile()

  const plan = getPlan(profile?.plan as PlanId | null)

  const { count } = await supabase
    .from('launches')
    .select('id', { count: 'exact', head: true })
    .eq('owner_id', user.id)
    .neq('status', 'CERRADO')

  const used = count ?? 0
  return {
    plan,
    used,
    max: plan.maxActiveLaunches,
    canCreate: used < plan.maxActiveLaunches,
  }
})

interface CreateLaunchInput {
  name: string
  profileType: ProfileType
}

export async function createDraftLaunch(
  input: CreateLaunchInput
): Promise<Launch> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('No autenticado')

  const { data, error } = await supabase
    .from('launches')
    .insert({
      owner_id: user.id,
      name: input.name,
      profile_type: input.profileType,
      status: 'DRAFT',
    })
    .select('*')
    .single()

  if (error) throw error
  return data as Launch
}
