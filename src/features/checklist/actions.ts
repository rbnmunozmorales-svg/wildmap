'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { TAREAS } from './plan'

/** Sesión válida y el lanzamiento es suyo. */
async function suyo(launchId: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { supabase, user: null }
  const { data } = await supabase
    .from('launches')
    .select('id')
    .eq('id', launchId)
    .eq('owner_id', user.id)
    .maybeSingle()
  return { supabase, user: data ? user : null }
}

/** Marca o desmarca una tarea del plan. */
export async function marcarTarea(
  launchId: string,
  tarea: string,
  hecha: boolean,
): Promise<{ ok: boolean; error?: string }> {
  if (!TAREAS.some((t) => t.id === tarea)) {
    return { ok: false, error: 'Esa tarea no existe' }
  }

  const { supabase, user } = await suyo(launchId)
  if (!user) return { ok: false, error: 'Tu sesión ha caducado' }

  const { error } = await supabase.from('tareas_lanzamiento').upsert(
    {
      owner_id: user.id,
      launch_id: launchId,
      tarea,
      hecha,
      hecha_at: hecha ? new Date().toISOString() : null,
    },
    { onConflict: 'launch_id,tarea' },
  )

  if (error) return { ok: false, error: error.message }
  revalidatePath('/mi-lanzamiento/checklist')
  return { ok: true }
}

/**
 * Mueve una tarea de día.
 *
 * Solo las que el método deja mover. El arranque de la captación no se
 * toca: son los 10 días antes del evento, y es lo único que sostiene
 * todo el calendario.
 */
export async function moverTarea(
  launchId: string,
  tarea: string,
  dias: number,
): Promise<{ ok: boolean; error?: string }> {
  const def = TAREAS.find((t) => t.id === tarea)
  if (!def) return { ok: false, error: 'Esa tarea no existe' }
  if (!def.propuesto) {
    return { ok: false, error: 'Esta fecha la marca el método y no se mueve' }
  }
  if (!Number.isInteger(dias) || dias < -120 || dias > 120) {
    return { ok: false, error: 'Ese día se sale del lanzamiento' }
  }

  const { supabase, user } = await suyo(launchId)
  if (!user) return { ok: false, error: 'Tu sesión ha caducado' }

  const { error } = await supabase.from('tareas_lanzamiento').upsert(
    {
      owner_id: user.id,
      launch_id: launchId,
      tarea,
      dias_ajustados: dias === def.dias ? null : dias,
    },
    { onConflict: 'launch_id,tarea' },
  )

  if (error) return { ok: false, error: error.message }
  revalidatePath('/mi-lanzamiento/checklist')
  return { ok: true }
}
