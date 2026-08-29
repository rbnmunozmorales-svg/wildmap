'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type { DatosResultado } from './tipos'

const ESTADOS = ['planificado', 'en_curso', 'cerrado']

/**
 * Vacío es null, y null significa "no lo sabemos".
 *
 * Nunca se convierte un hueco en cero: un cero es un dato, y diría que
 * el lanzamiento no vendió nada cuando lo que pasa es que aún no se ha
 * contado. Ese error contamina todas las medias del panel.
 */
const numero = (v: string): number | null => {
  const limpio = v.trim().replace(',', '.')
  if (limpio === '') return null
  const n = Number(limpio)
  return Number.isFinite(n) ? n : null
}

const entero = (v: string): number | null => {
  const n = numero(v)
  return n === null ? null : Math.round(n)
}

const fecha = (v: string): string | null => (v.trim() === '' ? null : v)

export async function guardarResultado(
  launchId: string,
  datos: DatosResultado,
): Promise<{ ok: boolean; error?: string }> {
  if (!datos.nombre.trim()) {
    return { ok: false, error: 'Ponle nombre a tu lanzamiento' }
  }
  if (!ESTADOS.includes(datos.estado)) {
    return { ok: false, error: 'Ese estado no existe' }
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

  const fila = {
    owner_id: user.id,
    launch_id: launchId,
    nombre: datos.nombre.trim(),
    fecha_evento: fecha(datos.fecha_evento),
    fecha_cierre: fecha(datos.fecha_cierre),
    estado: datos.estado,
    inversion_ads: numero(datos.inversion_ads),
    leads: entero(datos.leads),
    asistentes: entero(datos.asistentes),
    llamadas: entero(datos.llamadas),
    ventas: entero(datos.ventas),
    facturacion: numero(datos.facturacion),
    objetivo_ventas: entero(datos.objetivo_ventas),
    objetivo_facturacion: numero(datos.objetivo_facturacion),
    notas: datos.notas.trim() || null,
  }

  // Puede existir ya una fila de este lanzamiento, o ninguna. No hay
  // restriccion unica sobre launch_id (los historicos van sin enlace),
  // asi que se busca antes en vez de confiar en un upsert.
  const { data: existente } = await supabase
    .from('launch_results')
    .select('id')
    .eq('launch_id', launchId)
    .eq('owner_id', user.id)
    .maybeSingle()

  const { error } = existente
    ? await supabase.from('launch_results').update(fila).eq('id', existente.id)
    : await supabase.from('launch_results').insert(fila)

  if (error) return { ok: false, error: error.message }

  revalidatePath('/post-lanzamiento')
  revalidatePath('/resultados')
  revalidatePath('/dashboard')
  return { ok: true }
}
