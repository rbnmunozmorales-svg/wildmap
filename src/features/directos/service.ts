import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'
import type { Directo, Programa } from './tipos'

/** Los directos publicados, del más reciente al más antiguo. El primero
 *  de la lista es el que la pantalla abre al entrar. */
export const getDirectos = cache(async (programa: Programa): Promise<Directo[]> => {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('directos')
    .select('id, programa, titulo, fecha, youtube, resumen, publicado')
    .eq('programa', programa)
    // Solo los publicados. Un borrador se colaba arriba del todo y se
    // quedaba abierto, que es justo el sitio donde no tiene que estar.
    .eq('publicado', true)
    // La fecha manda, y cuando dos caen el mismo día decide cuál se
    // subió después. Sin este segundo criterio el orden entre dos
    // directos del mismo día lo elegía la base de datos a su gusto, y
    // cambiaba de una carga a otra.
    .order('fecha', { ascending: false })
    .order('created_at', { ascending: false })

  if (error) {
    console.error(`[directos] no se pudieron leer: ${error.message}`)
    return []
  }
  return (data as Directo[]) ?? []
})
