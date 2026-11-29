'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { TRAS_ENTRAR } from '@/lib/rutas'

/**
 * LA BIENVENIDA SE VE UNA VEZ.
 *
 * Al elegir la contraseña, y nunca más: ni al volver a entrar, ni al
 * cambiarla. Lo que decide que ya se ha visto es una fecha en su
 * perfil, no una cookie ni algo guardado en el navegador: una cookie
 * se borra, y quien cambia de ordenador volvería a empezar por el
 * vídeo de bienvenida en la semana siete.
 */
export async function yaHaVistoLaBienvenida(): Promise<boolean> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return true
  const { data } = await supabase
    .from('profiles')
    .select('bienvenida_vista_en')
    .eq('id', user.id)
    .maybeSingle()
  return Boolean(data?.bienvenida_vista_en)
}

/** Marca la bienvenida como vista y entra. */
export async function entrarAWildMap() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (user) {
    await supabase
      .from('profiles')
      .update({ bienvenida_vista_en: new Date().toISOString() })
      .eq('id', user.id)
  }
  revalidatePath('/', 'layout')
  redirect(TRAS_ENTRAR)
}
