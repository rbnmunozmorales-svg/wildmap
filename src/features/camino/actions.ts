'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

/**
 * Marca una casilla del cierre de módulo.
 *
 * Se guarda casilla a casilla y no al pulsar un botón final, para que
 * nadie pierda lo marcado por cerrar la pestaña. El bloque se cierra
 * cuando las tres están puestas, y eso lo decide quien lee, no esto.
 */
export async function marcarCierre(
  launchId: string,
  bloque: number,
  campo: 'visto' | 'hecho' | 'hecho_2' | 'sin_dudas',
  valor: boolean,
): Promise<{ ok: boolean; error?: string }> {
  if (!Number.isInteger(bloque) || bloque < 1 || bloque > 11) {
    return { ok: false, error: 'Ese módulo no existe' }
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

  const { error } = await supabase.from('cierres_modulo').upsert(
    {
      owner_id: user.id,
      launch_id: launchId,
      bloque,
      [campo]: valor,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'launch_id,bloque' },
  )
  if (error) return { ok: false, error: error.message }

  revalidatePath('/camino')
  revalidatePath('/formacion', 'layout')
  return { ok: true }
}

/**
 * Manda una duda.
 *
 * Va a una tabla y aparece en el panel de Rubén. No se envía por correo
 * porque un correo se pierde entre otros cuarenta: en el panel está
 * hasta que lo resuelve, que es lo que hace que se resuelva.
 */
export async function mandarDuda(
  launchId: string,
  bloque: number,
  texto: string,
): Promise<{ ok: boolean; error?: string }> {
  const limpio = texto.trim()
  if (limpio.length < 10) {
    return { ok: false, error: 'Cuéntame un poco más, con una línea no puedo ayudarte' }
  }
  if (limpio.length > 2000) {
    return { ok: false, error: 'Resúmelo un poco, que sea más fácil de contestar' }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Tu sesión ha caducado' }

  const { error } = await supabase.from('dudas').insert({
    owner_id: user.id,
    launch_id: launchId,
    bloque,
    texto: limpio,
  })
  if (error) return { ok: false, error: error.message }

  revalidatePath('/camino')
  return { ok: true }
}
