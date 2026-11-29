'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

/**
 * LA FECHA DEL SIGUIENTE EVENTO.
 *
 * Una sola fecha y un solo campo. Después de cerrar un lanzamiento, la
 * persona no necesita volver a pasar por el formulario entero del
 * evento: su nombre, su promesa y su oferta siguen siendo los mismos.
 * Lo único que cambia es el día.
 */
export async function ponerFechaEvento(
  launchId: string,
  fecha: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    return { ok: false, error: 'Esa fecha no vale' }
  }
  const hoy = new Date().toISOString().slice(0, 10)
  if (fecha < hoy) {
    return { ok: false, error: 'Esa fecha ya pasó. Pon una por delante.' }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Tu sesión ha caducado' }

  const { error } = await supabase
    .from('launches')
    .update({ event_date: fecha, updated_at: new Date().toISOString() })
    .eq('id', launchId)
    .eq('owner_id', user.id)
  if (error) return { ok: false, error: error.message }

  revalidatePath('/mi-lanzamiento/checklist')
  revalidatePath('/camino')
  return { ok: true }
}
