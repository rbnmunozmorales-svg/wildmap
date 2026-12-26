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
  // Aún sin ficha de 11.10K: si viene del Intensivo, su ficha de la academia
  // de punto de partida (Rubén, 26 dic 2026). Solo se ENSEÑA en el
  // formulario: no se publica a la familia hasta que la toque o la guarde,
  // porque allí la escribió para «solo tú y Rubén».
  if (!data && !error) {
    const delIntensivo = await fichaDelIntensivo(supabase, user.id)
    if (delIntensivo) return delIntensivo
  }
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
 * La ficha que escribió en la academia del Intensivo (is-ficha-v1), con los
 * mismos nombres de campo que la de 11.10K. «¿Qué te está aportando el
 * Intensivo?» no tiene sitio aquí y no se pasa. null si no hay o no se lee.
 */
async function fichaDelIntensivo(
  supabase: Awaited<ReturnType<typeof createClient>>,
  uid: string,
): Promise<MiFicha | null> {
  const { data, error } = await supabase
    .from('intensivo_estado')
    .select('valor')
    .eq('usuario_id', uid)
    .eq('clave', 'is-ficha-v1')
    .maybeSingle()
  if (error || !data?.valor) return null
  let f: Record<string, unknown>
  try {
    const v: unknown = JSON.parse(String(data.valor))
    if (!v || typeof v !== 'object') return null
    f = v as Record<string, unknown>
  } catch {
    return null
  }
  const t = (v: unknown) => (typeof v === 'string' || typeof v === 'number' ? String(v).trim() : '')
  const ficha: MiFicha = {
    ...FICHA_VACIA,
    nombre: t(f.nombre),
    foto_url: t(f.foto_url ?? f.foto),
    ciudad: t(f.ciudad),
    instagram: t(f.instagram),
    youtube: t(f.youtube),
    telefono: t(f.telefono),
    cumple_dia: t(f.cumple_dia),
    cumple_mes: t(f.cumple_mes),
    frase_favorita: t(f.frase_favorita ?? f.frase),
  }
  return Object.values(ficha).some(Boolean) ? ficha : null
}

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
