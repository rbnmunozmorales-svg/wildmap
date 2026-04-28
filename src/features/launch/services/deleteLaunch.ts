'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

interface DeleteInput {
  launchId: string
  /** Si se indica, los leads de launchId se transfieren al otro launch antes de borrar. */
  transferLeadsTo?: string | null
}

/**
 * Elimina un lanzamiento del usuario. Cascade en DB borra oferta, avatar,
 * landing, onboarding_answers, brand_identity. Si existe tabla `leads`
 * y se indica transferLeadsTo, reasigna antes de borrar.
 *
 * Si el launch borrado era el activo, active_launch_id pasa a null y
 * el Sidebar tomará el último como fallback.
 */
export async function deleteLaunch(
  input: DeleteInput
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('No autenticado')

    // Validar que el launch pertenece al usuario
    const { data: launch } = await supabase
      .from('launches')
      .select('id, owner_id, name')
      .eq('id', input.launchId)
      .eq('owner_id', user.id)
      .maybeSingle()
    if (!launch) throw new Error('Lanzamiento no encontrado')

    // Transferir leads si aplica y si existe la tabla
    // (Fase 3 turno 2: cuando la tabla `leads` se cree, este bloque lo manejará)
    if (input.transferLeadsTo) {
      const { data: target } = await supabase
        .from('launches')
        .select('id')
        .eq('id', input.transferLeadsTo)
        .eq('owner_id', user.id)
        .maybeSingle()
      if (!target) throw new Error('Lanzamiento destino no encontrado')

      // Intento soft: si leads existe, mover. Si no existe, ignorar silenciosamente.
      const moved = await supabase
        .from('leads')
        .update({ launch_id: input.transferLeadsTo })
        .eq('launch_id', input.launchId)

      // moved.error puede ser PGRST205 (tabla no existe) — tratamos como OK
      if (moved.error && moved.error.code !== 'PGRST205') {
        throw new Error(`Error transfiriendo leads: ${moved.error.message}`)
      }
    }

    // Borrar launch (cascade elimina oferta, avatar, landing, onboarding_answers, brand_identity)
    const { error } = await supabase
      .from('launches')
      .delete()
      .eq('id', input.launchId)
      .eq('owner_id', user.id)
    if (error) throw error

    // Si era el launch activo, setear al más reciente
    const { data: profile } = await supabase
      .from('profiles')
      .select('active_launch_id')
      .eq('id', user.id)
      .single()

    if (profile?.active_launch_id === input.launchId) {
      const { data: newActive } = await supabase
        .from('launches')
        .select('id')
        .eq('owner_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      await supabase
        .from('profiles')
        .update({ active_launch_id: newActive?.id ?? null })
        .eq('id', user.id)
    }

    revalidatePath('/', 'layout')
    return { success: true }
  } catch (e) {
    return {
      success: false,
      error: e instanceof Error ? e.message : String(e),
    }
  }
}
