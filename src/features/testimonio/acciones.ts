'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { PREGUNTAS } from './preguntas'

/** Lo que ha escrito, o nada si todavía no ha empezado. */
export async function miTestimonio(): Promise<Record<string, string>> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return {}
  const { data } = await supabase
    .from('profiles')
    .select('testimonio')
    .eq('id', user.id)
    .maybeSingle()
  return (data?.testimonio as Record<string, string> | null) ?? {}
}

/**
 * Guarda una respuesta.
 *
 * Campo a campo, según sale de cada caja. Escribir un testimonio son
 * veinte minutos de recordar cosas, y nadie los repite si se pierden.
 */
export async function guardarTestimonio(clave: string, texto: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Sin sesión' }
  if (!PREGUNTAS.some((p) => p.id === clave)) {
    return { ok: false, error: 'Esa pregunta no existe' }
  }

  const previo = await miTestimonio()
  const { error } = await supabase
    .from('profiles')
    .update({ testimonio: { ...previo, [clave]: texto.slice(0, 4000) } })
    .eq('id', user.id)
  if (error) return { ok: false, error: error.message }
  revalidatePath('/testimonio')
  return { ok: true }
}
