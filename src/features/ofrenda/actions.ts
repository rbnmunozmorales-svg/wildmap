'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { LETRAS, type Guion } from './metodo'

const MAX_PREGUNTAS = 15
const MAX_LARGO = 500

/**
 * Guarda el guion entero.
 *
 * Se guarda de una vez y no pregunta a pregunta porque ahora las
 * preguntas las escribe la persona y su número cambia: añadir, borrar y
 * reordenar solo tiene sentido sobre el conjunto.
 *
 * El owner_id sale de la sesión, nunca del cliente, y se comprueba que
 * el lanzamiento sea suyo antes de escribir. RLS ya lo protege, pero
 * dos cerraduras es lo correcto en un producto que se paga.
 */
export async function guardarGuion(
  launchId: string,
  guion: Guion,
): Promise<{ ok: boolean; error?: string }> {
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

  // Se limpia lo que llega: solo las letras del método, sin vacíos y
  // con un tope. Lo que entra en la base de datos se decide aquí, no en
  // el navegador.
  const limpio: Guion = {}
  for (const letra of LETRAS) {
    const preguntas = (guion[letra] ?? [])
      .filter((p) => typeof p === 'string')
      .map((p) => p.trim())
      .filter(Boolean)
      .slice(0, MAX_PREGUNTAS)
    if (preguntas.some((p) => p.length > MAX_LARGO)) {
      return { ok: false, error: 'Hay una pregunta demasiado larga' }
    }
    if (preguntas.length) limpio[letra] = preguntas
  }

  const { error } = await supabase.from('guiones_ofrenda').upsert(
    {
      owner_id: user.id,
      launch_id: launchId,
      notas: limpio,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'launch_id' },
  )

  if (error) return { ok: false, error: error.message }

  revalidatePath('/ventas/ofrenda')
  return { ok: true }
}
