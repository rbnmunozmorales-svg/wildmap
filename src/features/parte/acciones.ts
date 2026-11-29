'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import type { Parte } from './calculos'

/**
 * EL PARTE DE TODOS LOS DÍAS.
 *
 * Los registros no se leen de aquí: se cuentan de `leads`, que es donde
 * caen solos al rellenar la página de captación. Pedirle a alguien un
 * número que ya tenemos es la forma más rápida de que abandone el parte
 * al tercer día.
 */
export async function leerPartes(): Promise<{
  partes: Parte[]
  registrosPorDia: Record<string, number>
  diasHastaEvento: number | null
}> {
  const vacio = { partes: [], registrosPorDia: {}, diasHastaEvento: null }
  const launch = await getActiveLaunchServer()
  if (!launch) return vacio

  const supabase = await createClient()
  const [{ data: partes }, { data: registros }] = await Promise.all([
    supabase
      .from('parte_diario')
      .select('fecha, gasto, visitas, grupo')
      .eq('launch_id', launch.id)
      .order('fecha', { ascending: true }),
    supabase.from('leads').select('created_at').eq('launch_id', launch.id),
  ])

  // Cada registro cuenta en el día en que entró.
  const porDia: Record<string, number> = {}
  for (const r of registros ?? []) {
    const f = String((r as { created_at: string }).created_at).slice(0, 10)
    porDia[f] = (porDia[f] ?? 0) + 1
  }

  const fecha = launch.event_date as string | null
  const diasHastaEvento = fecha
    ? Math.ceil(
        (new Date(fecha.slice(0, 10)).getTime() - new Date().setHours(0, 0, 0, 0)) /
          86_400_000,
      )
    : null

  return {
    partes: (partes ?? []) as Parte[],
    registrosPorDia: porDia,
    diasHastaEvento,
  }
}

/**
 * Guarda el parte de un día. Si ya existe el de esa fecha, lo pisa.
 *
 * Una fila por día y por lanzamiento: si alguien lo rellena dos veces
 * porque se equivocó en una cifra, vale la segunda. Lo contrario, dos
 * partes del mismo día, rompería todas las cuentas sin avisar.
 */
export async function guardarParte(
  fecha: string,
  valores: { gasto: number | null; visitas: number | null; grupo: number | null },
): Promise<{ ok: boolean; error?: string }> {
  try {
    const launch = await getActiveLaunchServer()
    if (!launch) return { ok: false, error: 'No hay lanzamiento activo' }
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return { ok: false, error: 'Sin sesión' }

    const { error } = await supabase.from('parte_diario').upsert(
      {
        owner_id: user.id,
        launch_id: launch.id,
        fecha,
        gasto: valores.gasto,
        visitas: valores.visitas,
        grupo: valores.grupo,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'launch_id,fecha' },
    )
    if (error) return { ok: false, error: error.message }

    revalidatePath('/mi-lanzamiento/parte')
    revalidatePath('/camino')
    return { ok: true }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Error al guardar' }
  }
}
