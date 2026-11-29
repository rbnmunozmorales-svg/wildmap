'use server'

import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { PIEZAS, fechaDe, type PiezaViva } from './plan'

export async function miContenido(): Promise<{
  evento: string | null
  nombre: string
  piezas: PiezaViva[]
} | null> {
  const launch = await getActiveLaunchServer()
  if (!launch) return null
  const supabase = await createClient()

  const { data } = await supabase
    .from('contenido_lanzamiento')
    .select('pieza, publicado, tema')
    .eq('launch_id', launch.id)

  const estado = new Map(
    ((data ?? []) as { pieza: string; publicado: boolean; tema: string | null }[]).map(
      (r) => [r.pieza, r],
    ),
  )

  // Normalizada a día, que es lo único que importa aquí.
  const evento = launch.event_date ? String(launch.event_date).slice(0, 10) : null

  return {
    evento,
    nombre: launch.event_name || launch.name || 'tu evento',
    piezas: PIEZAS.map((p) => {
      const e = estado.get(p.id)
      return {
        ...p,
        publicado: e?.publicado ?? false,
        suyo: e?.tema ?? null,
        fecha: evento ? fechaDe(evento, p).toISOString().slice(0, 10) : null,
      }
    }),
  }
}
