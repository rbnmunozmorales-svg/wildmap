import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'

/**
 * Resultados de lanzamientos.
 *
 * Todos los ratios los calcula la base de datos a partir de los datos
 * crudos, nunca se escriben a mano. Si un campo viene a null significa
 * "no lo sabemos", y en pantalla sale como "—". Nunca se rellena un
 * hueco con una estimacion.
 */
export interface ResultadoLanzamiento {
  id: string
  nombre: string
  fecha_evento: string | null
  fecha_cierre: string | null
  estado: 'planificado' | 'en_curso' | 'cerrado'
  inversion_ads: number | null
  leads: number | null
  asistentes: number | null
  llamadas: number | null
  ventas: number | null
  facturacion: number | null
  objetivo_ventas: number | null
  objetivo_facturacion: number | null
  cpl: number | null
  roas: number | null
  coste_por_venta: number | null
  ratio_lead_llamada: number | null
  ratio_llamada_venta: number | null
  notas: string | null
}

export const getResultados = cache(async (): Promise<ResultadoLanzamiento[]> => {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data } = await supabase
    .from('launch_results')
    .select('*')
    .eq('owner_id', user.id)
    .order('fecha_evento', { ascending: true, nullsFirst: true })

  return (data as ResultadoLanzamiento[] | null) ?? []
})

/** Totales de los lanzamientos ya cerrados. Los en curso no cuentan. */
export function resumir(resultados: ResultadoLanzamiento[]) {
  const cerrados = resultados.filter((r) => r.estado === 'cerrado')

  const suma = (campo: keyof ResultadoLanzamiento) =>
    cerrados.reduce((t, r) => t + (Number(r[campo]) || 0), 0)

  const invertido = suma('inversion_ads')
  const facturado = suma('facturacion')

  return {
    lanzamientos: cerrados.length,
    invertido,
    facturado,
    ventas: suma('ventas'),
    leads: suma('leads'),
    // Solo si hay inversion conocida. Si no, null, no un cero enganoso.
    roas: invertido > 0 ? facturado / invertido : null,
  }
}
