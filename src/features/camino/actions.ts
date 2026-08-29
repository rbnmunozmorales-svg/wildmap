'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

/**
 * Marca o desmarca a mano un bloque del camino.
 *
 * Solo para los bloques que no tienen señal comprobable en los datos
 * (Mindset, Ventas, Llenar el evento…). Los que sí la tienen se cierran
 * solos y no pasan por aquí.
 *
 * El owner_id sale de la sesión, nunca del cliente. Y se comprueba que
 * el lanzamiento sea suyo antes de escribir: RLS ya lo protege, pero
 * dos cerraduras es lo correcto en un producto que se paga.
 */
export async function marcarBloque(
  launchId: string,
  bloque: number,
  hecho: boolean,
): Promise<{ ok: boolean; error?: string }> {
  if (!Number.isInteger(bloque) || bloque < 1 || bloque > 11) {
    return { ok: false, error: 'Ese bloque no existe' }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Tu sesión ha caducado' }

  const { data: propio } = await supabase
    .from('launches')
    .select('id')
    .eq('id', launchId)
    .eq('owner_id', user.id)
    .maybeSingle()
  if (!propio) return { ok: false, error: 'Ese lanzamiento no es tuyo' }

  const { error } = hecho
    ? await supabase
        .from('bloques_completados')
        .upsert(
          { owner_id: user.id, launch_id: launchId, bloque },
          { onConflict: 'launch_id,bloque' },
        )
    : await supabase
        .from('bloques_completados')
        .delete()
        .eq('launch_id', launchId)
        .eq('bloque', bloque)

  if (error) return { ok: false, error: error.message }

  revalidatePath('/camino')
  return { ok: true }
}
