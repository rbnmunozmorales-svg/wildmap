'use server'

import { createClient } from '@/lib/supabase/server'

/**
 * El registro de un visitante.
 *
 * No escribe en la tabla de contactos: llama a la función de la base
 * de datos, que decide sola a qué lanzamiento pertenece según la
 * dirección de la página. Nadie puede meter contactos en la lista de
 * otro aunque conozca su identificador.
 */
export async function registrarme(slug: string, nombre: string, email: string) {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('registrar_en_evento', {
    p_slug: slug,
    p_nombre: nombre,
    p_email: email,
  })
  if (error) {
    console.error(`[captacion] no se pudo registrar: ${error.message}`)
    return { ok: false, error: 'No se ha podido registrar. Inténtalo otra vez.' }
  }
  if (data !== true) return { ok: false, error: 'Revisa tu nombre y tu correo' }
  return { ok: true }
}
