import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'
import type { FichaSalvaje, Metrica, MiFicha } from '../tipos'
import { FICHA_VACIA } from '../tipos'

/**
 * Todas las fichas visibles, en el orden del ranking.
 *
 * El puesto se gana por tres cosas, y en este orden exacto:
 *
 *   1. Dinero facturado
 *   2. Lanzamientos realizados
 *   3. Porcentaje de avance
 *
 * Los tres criterios están en cascada: el segundo solo decide entre
 * quienes empatan en el primero, y el tercero entre quienes empatan
 * en los dos. Así el dinero manda, pero nadie se queda sin sitio por
 * no haber cobrado todavía.
 */
export const getFamilia = cache(async (): Promise<FichaSalvaje[]> => {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('familia_salvaje')
    .select('*')
    .order('facturado', { ascending: false, nullsFirst: false })
    .order('lanzamientos', { ascending: false })
    .order('porcentaje', { ascending: false, nullsFirst: false })

  if (error) {
    console.error(`[familia] no se pudo leer el listado: ${error.message}`)
    return []
  }
  return (data as FichaSalvaje[]) ?? []
})

/** Mi propia ficha, con los interruptores, que la vista no devuelve. */
export const getMiFicha = cache(async (): Promise<MiFicha> => {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return FICHA_VACIA

  const { data, error } = await supabase
    .from('fichas_salvajes')
    .select('*')
    .eq('id', user.id)
    .maybeSingle()

  if (error) console.error(`[familia] no se pudo leer mi ficha: ${error.message}`)

  const t = (v: unknown) => (v === null || v === undefined ? '' : String(v))
  return {
    nombre: t(data?.nombre),
    foto_url: t(data?.foto_url),
    ciudad: t(data?.ciudad),
    instagram: t(data?.instagram),
    youtube: t(data?.youtube),
    telefono: t(data?.telefono),
    cumple_dia: t(data?.cumple_dia),
    cumple_mes: t(data?.cumple_mes),
    frase_favorita: t(data?.frase_favorita),
    cambio: t(data?.cambio),
  }
})

/**
 * Mi curva, de la más antigua a la más reciente.
 *
 * En orden ascendente porque una gráfica se dibuja de izquierda a
 * derecha y darle la vuelta en el componente es una operación que no
 * hace falta hacer.
 */
export const getMisMetricas = cache(async (): Promise<Metrica[]> => {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return []

  const { data, error } = await supabase
    .from('metricas_salvajes')
    .select('fecha, seguidores_ig, suscriptores_yt')
    .eq('salvaje_id', user.id)
    .order('fecha', { ascending: true })

  if (error) {
    console.error(`[familia] no se pudieron leer mis números: ${error.message}`)
    return []
  }
  return (data as Metrica[]) ?? []
})
