'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from './launchService'
import { setActiveLaunch } from './setActiveLaunch'

/**
 * ACCIONES DEL ASISTENTE DE "CREAR NUEVO LANZAMIENTO".
 *
 * Solo funciones async (fichero 'use server'): exportar un tipo o una
 * constante desde aquí rompe el build, ya pasó dos veces.
 *
 * Todas trabajan sobre el lanzamiento ACTIVO. El asistente crea un
 * borrador al empezar y lo deja activo, así que cada paso guarda en él.
 * NO toca ninguna fila de ningún cliente: crea filas nuevas de SU
 * lanzamiento y escribe en columnas que ya existen.
 */

/** Paso 0: crea el borrador y lo deja activo. Devuelve su id. */
export async function crearBorrador(
  nombre: string
): Promise<{ ok: boolean; launchId?: string; error?: string }> {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) throw new Error('No autenticado')

    const { data, error } = await supabase
      .from('launches')
      .insert({
        owner_id: user.id,
        name: nombre.trim() || 'Nuevo lanzamiento',
        profile_type: 'lanzador',
        status: 'DRAFT',
      })
      .select('id')
      .single()

    if (error) throw error
    const launchId = (data as { id: string }).id

    // Dejarlo activo para que los pasos siguientes guarden en él.
    await setActiveLaunch(launchId)
    return { ok: true, launchId }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

/** Paso 1: cuándo es el evento. */
export async function guardarCuando(
  eventDate: string | null,
  eventTime: string | null
): Promise<{ ok: boolean; error?: string }> {
  try {
    const launch = await getActiveLaunchServer()
    if (!launch) return { ok: false, error: 'Sin lanzamiento activo' }
    const supabase = await createClient()
    const { error } = await supabase
      .from('launches')
      .update({ event_date: eventDate, event_time: eventTime })
      .eq('id', launch.id)
    if (error) throw error
    revalidatePath('/mi-lanzamiento/evento')
    return { ok: true }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

/**
 * Pasos 2 y 3: nombre, promesa y las tres claves.
 *
 * Guarda en presentaciones (de donde sale la presentación) y en el
 * propio lanzamiento (event_name/promise para la landing, y name para
 * que el selector de lanzamientos muestre un nombre con sentido).
 */
export async function guardarQue(e: {
  nombre_evento: string
  promesa: string
  clave_1: string
  clave_2: string
  clave_3: string
}): Promise<{ ok: boolean; error?: string }> {
  try {
    const launch = await getActiveLaunchServer()
    if (!launch) return { ok: false, error: 'Sin lanzamiento activo' }
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return { ok: false, error: 'Tu sesión ha caducado' }

    const nombre = e.nombre_evento.trim()
    const [{ error: e1 }, { error: e2 }] = await Promise.all([
      supabase.from('presentaciones').upsert(
        {
          owner_id: user.id,
          launch_id: launch.id,
          ...e,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'launch_id' }
      ),
      supabase
        .from('launches')
        .update({
          event_name: nombre,
          event_promise: e.promesa,
          ...(nombre ? { name: nombre } : {}),
        })
        .eq('id', launch.id),
    ])
    const error = e1 ?? e2
    if (error) throw error
    revalidatePath('/mi-lanzamiento/evento')
    revalidatePath('/presentacion')
    return { ok: true }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

/** Paso 4: lanzamientos del usuario que YA tienen una oferta, para importar. */
export async function ofertasImportables(): Promise<
  { launchId: string; nombre: string }[]
> {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return []
    const activo = await getActiveLaunchServer()

    const { data: mios } = await supabase
      .from('launches')
      .select('id, name, event_name')
      .eq('owner_id', user.id)
    if (!mios || mios.length === 0) return []

    const ids = (mios as { id: string }[]).map((l) => l.id)
    const { data: conOferta } = await supabase
      .from('ofertas')
      .select('launch_id')
      .in('launch_id', ids)
    const conOfertaIds = new Set(
      (conOferta ?? []).map((o) => (o as { launch_id: string }).launch_id)
    )

    return (mios as { id: string; name: string; event_name: string | null }[])
      .filter((l) => conOfertaIds.has(l.id) && l.id !== activo?.id)
      .map((l) => ({ launchId: l.id, nombre: l.event_name || l.name }))
  } catch {
    return []
  }
}

/** Paso 4 (opción A): copia una oferta existente al lanzamiento activo. */
export async function importarOferta(
  origenLaunchId: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const launch = await getActiveLaunchServer()
    if (!launch) return { ok: false, error: 'Sin lanzamiento activo' }
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return { ok: false, error: 'Tu sesión ha caducado' }

    // Que el origen sea suyo.
    const { data: origen } = await supabase
      .from('launches')
      .select('id')
      .eq('id', origenLaunchId)
      .eq('owner_id', user.id)
      .maybeSingle()
    if (!origen) return { ok: false, error: 'Esa oferta no es tuya' }

    const { data: src } = await supabase
      .from('ofertas')
      .select('*')
      .eq('launch_id', origenLaunchId)
      .maybeSingle()
    if (!src) return { ok: false, error: 'Ese lanzamiento no tiene oferta' }

    // Copia genérica: todo menos las columnas de identidad/fecha.
    const copia = { ...(src as Record<string, unknown>) }
    delete copia.id
    delete copia.created_at
    delete copia.updated_at
    copia.launch_id = launch.id
    copia.updated_at = new Date().toISOString()

    const { error } = await supabase
      .from('ofertas')
      .upsert(copia, { onConflict: 'launch_id' })
    if (error) throw error
    revalidatePath('/mi-lanzamiento/oferta')
    return { ok: true }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

/** Paso 4 (opción B): asegura una fila de oferta vacía para empezar de cero. */
export async function crearOfertaVacia(): Promise<{ ok: boolean; error?: string }> {
  try {
    const launch = await getActiveLaunchServer()
    if (!launch) return { ok: false, error: 'Sin lanzamiento activo' }
    const supabase = await createClient()
    const { data: existe } = await supabase
      .from('ofertas')
      .select('launch_id')
      .eq('launch_id', launch.id)
      .maybeSingle()
    if (existe) return { ok: true } // ya hay una, no la pisamos
    const { error } = await supabase
      .from('ofertas')
      .insert({ launch_id: launch.id })
    if (error) throw error
    revalidatePath('/mi-lanzamiento/oferta')
    return { ok: true }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

/**
 * Paso 5: guarda la proyección (calculadora).
 *
 * Si la tabla `proyecciones` aún no existe en producción (migración sin
 * aplicar), no rompe el asistente: devuelve ok con persistido=false para
 * que el flujo termine igual. El admin no pierde nada: los números se
 * recalculan solos al volver.
 */
export async function guardarProyeccion(p: {
  modo: 'facturacion' | 'inversion'
  ticket: number
  objetivo_facturacion: number | null
  inversion: number | null
  cpl: number
  pct_asistencia: number
  pct_retencion: number
  pct_agendadas: number
  pct_asistencia_llamada: number
  pct_cierre: number
}): Promise<{ ok: boolean; persistido?: boolean; error?: string }> {
  try {
    const launch = await getActiveLaunchServer()
    if (!launch) return { ok: false, error: 'Sin lanzamiento activo' }
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return { ok: false, error: 'Tu sesión ha caducado' }

    const { error } = await supabase.from('proyecciones').upsert(
      {
        owner_id: user.id,
        launch_id: launch.id,
        ...p,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'launch_id' }
    )

    if (error) {
      // Tabla todavía sin migrar en este entorno: no es un fallo del flujo.
      if (/proyecciones/i.test(error.message) && /exist|relation|schema/i.test(error.message)) {
        return { ok: true, persistido: false }
      }
      throw error
    }
    return { ok: true, persistido: true }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}
