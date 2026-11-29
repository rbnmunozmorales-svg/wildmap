'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { PIEZAS } from './plan'

async function mio() {
  const launch = await getActiveLaunchServer()
  if (!launch) return null
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null
  return { supabase, user, launch }
}

export async function marcarPublicado(pieza: string, publicado: boolean) {
  if (!PIEZAS.some((p) => p.id === pieza)) {
    return { ok: false, error: 'Esa pieza no existe' }
  }
  const ctx = await mio()
  if (!ctx) return { ok: false, error: 'Tu sesión ha caducado' }

  const { error } = await ctx.supabase.from('contenido_lanzamiento').upsert(
    {
      owner_id: ctx.user.id,
      launch_id: ctx.launch.id,
      pieza,
      publicado,
      publicado_at: publicado ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'launch_id,pieza' },
  )
  if (error) return { ok: false, error: error.message }
  revalidatePath('/mi-lanzamiento/contenido')
  return { ok: true }
}

/** Su tema, cuando quiere cambiar el que le proponemos. */
export async function guardarTema(pieza: string, tema: string) {
  if (!PIEZAS.some((p) => p.id === pieza)) {
    return { ok: false, error: 'Esa pieza no existe' }
  }
  const ctx = await mio()
  if (!ctx) return { ok: false, error: 'Tu sesión ha caducado' }

  const { error } = await ctx.supabase.from('contenido_lanzamiento').upsert(
    {
      owner_id: ctx.user.id,
      launch_id: ctx.launch.id,
      pieza,
      tema: tema.trim() || null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'launch_id,pieza' },
  )
  if (error) return { ok: false, error: error.message }
  revalidatePath('/mi-lanzamiento/contenido')
  return { ok: true }
}
