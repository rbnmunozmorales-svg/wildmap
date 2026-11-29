'use server'

import { revalidatePath } from 'next/cache'
import { PROGRAMAS, type Programa } from './tipos'
import { createClient } from '@/lib/supabase/server'

/**
 * Saca el id del vídeo de cualquier forma de enlace de YouTube.
 *
 * Se acepta el enlace entero porque es lo que se copia de la barra del
 * navegador. Guardar el id y no la URL evita depender de con qué
 * formato se pegó ese día.
 */
function idDeYoutube(v: string): string | null {
  const s = v.trim()
  if (!s) return null
  if (/^[\w-]{11}$/.test(s)) return s
  const m = s.match(
    /(?:youtu\.be\/|v=|\/embed\/|\/live\/|\/shorts\/)([\w-]{11})/,
  )
  return m ? m[1] : null
}

export async function guardarDirecto(datos: {
  id?: string
  /** En qué sala se publica. Al editar uno que ya existe no se toca. */
  programa: Programa
  titulo: string
  fecha: string
  youtube: string
  resumen: string
}): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient()

  if (!datos.titulo.trim()) return { ok: false, error: 'Ponle un título' }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datos.fecha)) {
    return { ok: false, error: 'La fecha no es válida' }
  }
  const youtube = idDeYoutube(datos.youtube)
  if (datos.youtube.trim() && !youtube) {
    return { ok: false, error: 'Ese enlace de YouTube no lo reconozco' }
  }

  if (!(datos.programa in PROGRAMAS)) {
    return { ok: false, error: 'Ese programa no existe' }
  }

  const fila = {
    programa: datos.programa,
    titulo: datos.titulo.trim(),
    fecha: datos.fecha,
    youtube,
    resumen: datos.resumen.trim() || null,
    updated_at: new Date().toISOString(),
  }

  // Quién puede escribir lo decide la política de la base de datos.
  // Si no eres admin, esto falla ahí y no aquí, que es donde tiene que
  // fallar.
  const { error } = datos.id
    ? await supabase.from('directos').update(fila).eq('id', datos.id)
    : await supabase.from('directos').insert(fila)

  if (error) return { ok: false, error: error.message }
  // Las dos salas, porque editar uno puede moverlo de sitio.
  revalidatePath('/directos')
  revalidatePath('/directos/aura')
  return { ok: true }
}

export async function borrarDirecto(id: string): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient()
  const { error } = await supabase.from('directos').delete().eq('id', id)
  if (error) return { ok: false, error: error.message }
  revalidatePath('/directos')
  return { ok: true }
}
