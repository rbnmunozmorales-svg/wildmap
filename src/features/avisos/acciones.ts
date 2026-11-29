'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { soyAdmin } from '@/lib/supabase/admin'

/**
 * CONTESTAR UNA DUDA, CON LA RESPUESTA DENTRO.
 *
 * La respuesta se queda pegada a la duda y al módulo donde nació, y
 * el alumno la ve en su camino debajo de lo que preguntó. Antes solo
 * se podía marcar como contestada y la respuesta se daba por WhatsApp:
 * funcionaba, pero se perdía en el chat justo para cuando hacía falta,
 * que es la siguiente vez que está en ese módulo.
 */
export async function responderDuda(id: string, respuesta: string) {
  if (!(await soyAdmin())) return { ok: false, error: 'Solo un administrador' }
  const texto = respuesta.trim()
  if (!texto) return { ok: false, error: 'Escribe la respuesta' }
  if (texto.length > 4000) return { ok: false, error: 'Resúmelo un poco' }

  const supabase = await createClient()
  const { error } = await supabase
    .from('dudas')
    .update({
      respuesta: texto,
      respondida: true,
      respondida_en: new Date().toISOString(),
    })
    .eq('id', id)
  if (error) return { ok: false, error: error.message }
  revalidatePath('/', 'layout')
  return { ok: true }
}

/**
 * Darla por contestada SIN escribir nada.
 *
 * Se queda, porque a veces se responde en la mentoría en directo y no
 * hay nada que escribir. Solo quita el aviso.
 */
export async function marcarRespondida(id: string) {
  if (!(await soyAdmin())) return { ok: false, error: 'Solo un administrador' }
  const supabase = await createClient()
  const { error } = await supabase
    .from('dudas')
    .update({ respondida: true, respondida_en: new Date().toISOString() })
    .eq('id', id)
  if (error) return { ok: false, error: error.message }
  revalidatePath('/', 'layout')
  return { ok: true }
}
