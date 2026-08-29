'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { generarBrandbook, getFundamentos } from './services/marcaService'
import type { Brandbook, EleccionesMarca } from './esquema'
import type { RespuestasMarca } from './formulario'

/** Comprueba la sesión y que el lanzamiento sea de quien lo pide. */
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

/**
 * Genera el brand book y lo guarda junto con las respuestas.
 *
 * Las ELECCIONES del alumno no se tocan. Si ya había elegido su Factor
 * X y su paleta, siguen ahí después de regenerar: lo que cambia son
 * las opciones, nunca la decisión tomada.
 */
export async function crearBrandbook(
  launchId: string,
  respuestas: RespuestasMarca,
): Promise<{ ok: boolean; brandbook?: Brandbook; error?: string }> {
  const { supabase, user } = await suyo(launchId)
  if (!user) return { ok: false, error: 'Tu sesión ha caducado' }

  if (!respuestas.nombre.trim() || !respuestas.dedicacion.trim()) {
    return { ok: false, error: 'Necesito al menos tu nombre y a qué te dedicas' }
  }

  let brandbook: Brandbook
  try {
    brandbook = await generarBrandbook(respuestas, await getFundamentos(launchId))
  } catch (e) {
    const detalle = e instanceof Error ? e.message : String(e)
    console.error(`[marca] la generación falló: ${detalle}`)
    // En produccion el cliente ve un mensaje humano. En desarrollo se
    // ve la causa: el log del servidor no siempre esta a mano y sin
    // esto se depura a ciegas.
    return {
      ok: false,
      error:
        process.env.NODE_ENV === 'production'
          ? 'No se ha podido generar. Inténtalo otra vez en un minuto.'
          : `Fallo real: ${detalle.slice(0, 400)}`,
    }
  }

  const { data: fila } = await supabase
    .from('brand_identity')
    .select('id')
    .eq('launch_id', launchId)
    .maybeSingle()

  const { error } = fila
    ? await supabase
        .from('brand_identity')
        .update({ respuestas, brandbook, updated_at: new Date().toISOString() })
        .eq('id', fila.id)
    : await supabase
        .from('brand_identity')
        .insert({ launch_id: launchId, respuestas, brandbook })

  if (error) return { ok: false, error: error.message }

  revalidatePath('/marca')
  revalidatePath('/camino')
  return { ok: true, brandbook }
}

/** Guarda lo que el alumno ha decidido. Esto es su marca. */
export async function guardarElecciones(
  launchId: string,
  elecciones: EleccionesMarca,
): Promise<{ ok: boolean; error?: string }> {
  const { supabase, user } = await suyo(launchId)
  if (!user) return { ok: false, error: 'Tu sesión ha caducado' }

  const { data: fila } = await supabase
    .from('brand_identity')
    .select('id')
    .eq('launch_id', launchId)
    .maybeSingle()

  const { error } = fila
    ? await supabase
        .from('brand_identity')
        .update({ elecciones, updated_at: new Date().toISOString() })
        .eq('id', fila.id)
    : await supabase
        .from('brand_identity')
        .insert({ launch_id: launchId, elecciones })

  if (error) return { ok: false, error: error.message }

  revalidatePath('/marca')
  revalidatePath('/camino')
  return { ok: true }
}
