'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { limpiarDominio } from './tipos'

/**
 * EL DOMINIO PROPIO DE CADA SALVAJE.
 *
 * Se guarda en su perfil y no en el lanzamiento: un dominio se compra
 * una vez y sirve para todos los eventos que haga después.
 *
 * Aquí solo se guarda. Que su página se sirva desde ese dominio es
 * otro trabajo, y hasta que esté hecho la pantalla lo dice con esas
 * palabras en vez de dejarle creer que ya funciona.
 */
export async function miDominio(): Promise<string> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return ''
  const { data } = await supabase
    .from('profiles')
    .select('dominio')
    .eq('id', user.id)
    .maybeSingle()
  return data?.dominio ?? ''
}

export async function guardarDominio(bruto: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Sin sesión' }

  const limpio = limpiarDominio(bruto)
  if (limpio && !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(limpio)) {
    return { ok: false, error: 'Escríbelo tal cual lo compraste, por ejemplo tunombre.com' }
  }

  const { error } = await supabase
    .from('profiles')
    .update({ dominio: limpio || null })
    .eq('id', user.id)
  if (error) return { ok: false, error: error.message }

  revalidatePath('/marca/dominio')
  return { ok: true, dominio: limpio }
}
