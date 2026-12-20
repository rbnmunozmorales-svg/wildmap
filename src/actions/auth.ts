'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { COOKIE_SELLO, DURACION_SELLO_S, leerSello, opcionesSello } from '@/features/acceso/sello'
import {
  comprobarAcceso,
  DURACION_PROVISIONAL_S,
  MENSAJE_SIN_ACCESO,
  valorSello,
} from '@/features/acceso/comprobar'
import { createClient } from '@/lib/supabase/server'
import { mandarLlave } from '@/features/admision/llave'
import { TRAS_ENTRAR } from '@/lib/rutas'

export async function login(formData: FormData) {
  const supabase = await createClient()

  const { data, error } = await supabase.auth.signInWithPassword({
    email: formData.get('email') as string,
    password: formData.get('password') as string,
  })

  if (error) {
    return { error: error.message }
  }

  // CIERRE DE ACCESO: se comprueba aquí mismo y se sella, en vez de dejar
  // que el portero lo haga en la redirección. La redirección de una acción
  // de servidor la sigue Next por dentro, sin guardar cookies, y el sello
  // no llegaba nunca: daba vueltas hasta rendirse.
  const v = await comprobarAcceso(supabase, data.user)
  if (!v.ok) {
    await supabase.auth.signOut({ scope: 'local' })
    return { error: MENSAJE_SIN_ACCESO }
  }
  const sello = await valorSello(data.user.id, v)
  if (sello) {
    (await cookies()).set(COOKIE_SELLO, sello, {
      ...opcionesSello,
      maxAge: v.provisional ? DURACION_PROVISIONAL_S : DURACION_SELLO_S,
    })
  }

  revalidatePath('/', 'layout')
  redirect(v.programa === 'intensivo' && !v.admin ? '/intensivo' : TRAS_ENTRAR)
}

export async function signup(_formData: FormData) {
  // REGISTRO CERRADO (5 sep 2026).
  //
  // Se deja la función, y no se borra, porque el formulario antiguo
  // podría seguir cacheado en algún navegador. Devuelve el mismo error
  // que vería cualquiera y no crea ninguna cuenta.
  return {
    error:
      'El acceso a WildMap es por admisión. Si ya eres cliente, entra con tu correo y tu contraseña.',
  }
}

export async function signout() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  revalidatePath('/', 'layout')
  redirect('/login')
}

/**
 * HE OLVIDADO MI CONTRASEÑA.
 *
 * NO usa el correo de Supabase. En este proyecto el envío de correos de
 * autenticación está enganchado a otro dominio que no es WildMap, así
 * que quien pedía su contraseña recibía un correo que no parecía de
 * Rubén, o no recibía nada. Ahora sale por el mismo camino que la
 * llave de admisión: generado aquí y enviado desde su dominio.
 *
 * Y SIEMPRE RESPONDE LO MISMO, exista la cuenta o no. Un formulario
 * abierto que contesta "ese correo no está" es una lista de clientes
 * servida a cualquiera que pruebe direcciones.
 */
export async function resetPassword(formData: FormData) {
  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return { error: 'Ese correo no tiene buena pinta' }
  }

  const llave = await mandarLlave('recovery', email, 'Salvaje', 'Tu acceso a WildMap')

  // La cuenta no existe: se calla y responde como si hubiera salido.
  if (!llave.ok && !llave.noExiste) {
    console.error(`[contraseña] no se pudo mandar la llave: ${llave.error}`)
  }

  return { success: true }
}

export async function updatePassword(formData: FormData) {
  const supabase = await createClient()
  const password = formData.get('password') as string

  const { data, error } = await supabase.auth.updateUser({ password })

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/', 'layout')
  // El Intensivo no tiene el umbral de 11.10K: su bienvenida está en su academia.
  const sello = await leerSello((await cookies()).get(COOKIE_SELLO)?.value, data.user?.id ?? null)
  if (sello?.p === 'intensivo' && !sello.a) redirect('/intensivo')
  // Al umbral, no a la casa. Quien ya lo vio pasa de largo solo.
  redirect('/bienvenida')
}

export async function updateProfile(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'No autenticado' }
  }

  const { error } = await supabase
    .from('profiles')
    .update({
      full_name: formData.get('full_name') as string,
      updated_at: new Date().toISOString(),
    })
    .eq('id', user.id)

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/', 'layout')
  return { success: true }
}
