'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import type { Diapositiva, Presentacion } from './tipos'

/**
 * La presentación del lanzamiento activo, o null si aún no hay.
 *
 * Devuelve además si se ha quedado vieja. Las láminas se escriben una
 * vez y se guardan: si después se toca la oferta, siguen diciendo lo
 * de antes y nada en pantalla lo avisaba. Rubén cambió los precios, no
 * vio ningún cambio y dio por hecho que estaba roto. No lo estaba,
 * pero daba igual: si hay que adivinarlo, está roto.
 */
export async function leerPresentacion(): Promise<Presentacion | null> {
  const launch = await getActiveLaunchServer()
  if (!launch) return null
  const supabase = await createClient()
  const [{ data, error }, { data: oferta }] = await Promise.all([
    supabase
      .from('presentaciones')
      .select('id, nombre_evento, promesa, clave_1, clave_2, clave_3, diapositivas, token, publica, generada_en')
      .eq('launch_id', launch.id)
      .maybeSingle(),
    supabase
      .from('ofertas')
      .select('updated_at')
      .eq('launch_id', launch.id)
      .maybeSingle(),
  ])
  if (error) {
    console.error(`[presentacion] no se pudo leer: ${error.message}`)
    return null
  }
  if (!data) return null

  const generada = (data as Presentacion).generada_en
  const tocada = oferta?.updated_at as string | undefined
  return {
    ...(data as Presentacion),
    vieja: Boolean(generada && tocada && new Date(tocada) > new Date(generada)),
  }
}

/**
 * Publicar o dejar de publicar el enlace.
 *
 * Publicar no cambia el token: quien ya tenga el enlace lo conserva.
 * Y mientras está sin publicar, ese enlace no devuelve nada.
 */
export async function publicar(publica: boolean) {
  const launch = await getActiveLaunchServer()
  if (!launch) return { ok: false, error: 'Sin lanzamiento activo' }
  const supabase = await createClient()
  const { error } = await supabase
    .from('presentaciones')
    .update({ publica, updated_at: new Date().toISOString() })
    .eq('launch_id', launch.id)
  if (error) return { ok: false, error: error.message }
  revalidatePath('/presentacion')
  return { ok: true }
}

/** Guardar las láminas después de editar una imagen o un texto. */
export async function guardarDiapositivas(diapositivas: Diapositiva[]) {
  const launch = await getActiveLaunchServer()
  if (!launch) return { ok: false, error: 'Sin lanzamiento activo' }
  const supabase = await createClient()
  const { error } = await supabase
    .from('presentaciones')
    .update({ diapositivas, updated_at: new Date().toISOString() })
    .eq('launch_id', launch.id)
  if (error) return { ok: false, error: error.message }
  revalidatePath('/presentacion')
  return { ok: true }
}

/**
 * Las cinco respuestas del evento.
 *
 * El nombre y la promesa se guardan TAMBIÉN en el lanzamiento, que es
 * de donde los leen la landing de captación y el checklist. Si vivieran
 * solo aquí, el evento se llamaría de una forma en la presentación y de
 * otra en la página de registro.
 */
export async function guardarEntradas(e: {
  nombre_evento: string
  promesa: string
  clave_1: string
  clave_2: string
  clave_3: string
}) {
  const launch = await getActiveLaunchServer()
  if (!launch) return { ok: false, error: 'Sin lanzamiento activo' }
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Tu sesión ha caducado' }

  const [{ error: e1 }, { error: e2 }] = await Promise.all([
    supabase.from('presentaciones').upsert(
      {
        owner_id: user.id,
        launch_id: launch.id,
        ...e,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'launch_id' },
    ),
    supabase
      .from('launches')
      .update({ event_name: e.nombre_evento, event_promise: e.promesa })
      .eq('id', launch.id),
  ])

  const error = e1 ?? e2
  if (error) return { ok: false, error: error.message }
  revalidatePath('/mi-lanzamiento/evento')
  revalidatePath('/presentacion')
  return { ok: true }
}
