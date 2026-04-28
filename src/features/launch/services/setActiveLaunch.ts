'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

/** Cambia el lanzamiento activo del usuario. */
export async function setActiveLaunch(
  launchId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('No autenticado')

    // Verificar que el launch pertenece al usuario
    const { data: launch } = await supabase
      .from('launches')
      .select('id')
      .eq('id', launchId)
      .eq('owner_id', user.id)
      .maybeSingle()

    if (!launch) throw new Error('Lanzamiento no encontrado')

    const { error } = await supabase
      .from('profiles')
      .update({ active_launch_id: launchId, updated_at: new Date().toISOString() })
      .eq('id', user.id)

    if (error) throw error

    revalidatePath('/', 'layout')
    return { success: true }
  } catch (e) {
    return {
      success: false,
      error: e instanceof Error ? e.message : String(e),
    }
  }
}

/** Comprueba cupo y redirige al flow de onboarding para un nuevo lanzamiento. */
export async function startNewLaunch(): Promise<void> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Redirige a la página de nuevo lanzamiento (salta ProfileSelector)
  redirect('/onboarding/nuevo')
}
