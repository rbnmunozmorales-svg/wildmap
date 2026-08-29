'use server'

import { createClient } from '@/lib/supabase/server'

/**
 * Guarda las notas del alumno sobre una pregunta del guion.
 *
 * Se guarda pregunta a pregunta y no el formulario entero, para que
 * nadie pierda media hora de trabajo por cerrar la pestaña.
 *
 * El owner_id sale de la sesión, nunca del cliente, y se comprueba que
 * el lanzamiento sea suyo antes de escribir. RLS ya lo protege, pero
 * dos cerraduras es lo correcto en un producto que se paga.
 */
export async function guardarNota(
  launchId: string,
  clave: string,
  texto: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!/^[OFRENDA][1-3]$/.test(clave)) {
    return { ok: false, error: 'Esa pregunta no existe' }
  }
  if (texto.length > 4000) {
    return { ok: false, error: 'Esa nota es demasiado larga' }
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

  // Se lee y se reescribe el jsonb entero. Son 21 claves de texto: no
  // compensa la complejidad de un jsonb_set con concurrencia, y aquí
  // solo escribe una persona.
  const { data: fila } = await supabase
    .from('guiones_ofrenda')
    .select('notas')
    .eq('launch_id', launchId)
    .maybeSingle()

  const notas = { ...((fila?.notas as Record<string, string>) ?? {}) }
  if (texto.trim()) notas[clave] = texto
  else delete notas[clave]

  const { error } = await supabase.from('guiones_ofrenda').upsert(
    {
      owner_id: user.id,
      launch_id: launchId,
      notas,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'launch_id' },
  )

  if (error) return { ok: false, error: error.message }
  return { ok: true }
}
