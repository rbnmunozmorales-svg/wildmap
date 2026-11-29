'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

/**
 * CERRAR EL LANZAMIENTO Y ABRIR EL SIGUIENTE.
 *
 * Un salvaje tiene un camino, no varios. Su segundo lanzamiento no
 * empieza creando otra cuenta de resultados desde cero: empieza
 * cerrando el anterior.
 *
 * SE CONSERVA todo lo que le costó once semanas construir: su avatar,
 * su oferta, su marca, su presentación, su ficha y su histórico.
 *
 * SE REINICIA solo lo que es de este ciclo: la fecha del evento, el
 * plan de acción, y desde cuándo se cuentan sus leads.
 *
 * No se borra ni un dato del ciclo que termina. Sus leads siguen ahí y
 * sus números quedan en resultados, que es de donde sale el histórico
 * del panel.
 */
export async function cerrarCiclo(
  launchId: string,
): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Tu sesión ha caducado' }

  const { data: lanzamiento } = await supabase
    .from('launches')
    .select('id, name, event_name, event_date, ciclos_cerrados')
    .eq('id', launchId)
    .eq('owner_id', user.id)
    .maybeSingle()
  if (!lanzamiento) return { ok: false, error: 'Ese lanzamiento no es tuyo' }

  // 1. El ciclo queda apuntado en resultados. Si ya metió los números
  //    desde post-lanzamiento, esa fila existe y solo se marca cerrada.
  //    Si no, se crea con lo que se sabe y los huecos a rayita: cerrar
  //    no puede depender de un dato que no tiene a mano.
  const { data: fila } = await supabase
    .from('launch_results')
    .select('id')
    .eq('launch_id', launchId)
    .maybeSingle()

  const nombre =
    (lanzamiento.event_name as string | null)?.trim() ||
    `${lanzamiento.name} · ciclo ${(lanzamiento.ciclos_cerrados ?? 0) + 1}`

  const guardado = fila
    ? await supabase
        .from('launch_results')
        .update({ estado: 'cerrado', updated_at: new Date().toISOString() })
        .eq('id', fila.id)
    : await supabase.from('launch_results').insert({
        owner_id: user.id,
        launch_id: launchId,
        nombre,
        fecha_evento: lanzamiento.event_date,
        fecha_cierre: new Date().toISOString().slice(0, 10),
        estado: 'cerrado',
      })

  if (guardado.error) {
    return { ok: false, error: `No se pudo guardar el ciclo: ${guardado.error.message}` }
  }

  // 2. El plan de acción se vacía: es de ese evento, no de la persona.
  //    Los módulos del camino NO se tocan, que son su progreso en el
  //    programa y eso no se repite.
  await supabase.from('tareas_lanzamiento').delete().eq('launch_id', launchId)

  // 3. Y el lanzamiento queda listo para la siguiente fecha.
  const { error } = await supabase
    .from('launches')
    .update({
      event_date: null,
      ciclo_inicio: new Date().toISOString(),
      ciclos_cerrados: (lanzamiento.ciclos_cerrados ?? 0) + 1,
      updated_at: new Date().toISOString(),
    })
    .eq('id', launchId)
  if (error) return { ok: false, error: error.message }

  revalidatePath('/camino')
  revalidatePath('/resultados')
  revalidatePath('/mi-lanzamiento/evento')
  return { ok: true }
}
