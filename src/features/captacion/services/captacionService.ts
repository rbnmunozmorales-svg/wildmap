'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import {
  generateContenidoOrganico,
  type ReelEstructura,
} from './generateContenidoOrganico'
import { generateMetaAds, type MetaAd } from './generateMetaAds'
import {
  generateCalendarioContenido,
  type DiaCalendario,
} from './generateCalendarioContenido'

/**
 * Capa de persistencia + generación de la sección Captación.
 *
 * Persistimos en `launches.selected_proposal.captacion` (JSONB que ya
 * existe — evita migración). Otros consumers de selected_proposal
 * (propuestas Soñador) ignoran esta clave.
 *
 * Shape persistido:
 *   selected_proposal.captacion = {
 *     reels: ReelEstructura[],
 *     ads: MetaAd[],
 *     dias: DiaCalendario[],
 *     generated_at: ISO,
 *   }
 */

export interface CaptacionContent {
  reels: ReelEstructura[]
  ads: MetaAd[]
  dias: DiaCalendario[]
  generated_at: string
}

interface ContextInput {
  avatar: string
  resultadoPrometido: string
  nombreEvento: string
  nicho?: string
}

/**
 * Carga el contenido de captacion del lanzamiento. Si no existe lo
 * genera con los 3 servicios en paralelo y lo persiste. Devuelve el
 * contenido siempre — vacío solo si la generación falla por completo.
 */
export async function loadOrGenerateCaptacion(
  launchId: string,
  ctx: ContextInput
): Promise<{ content: CaptacionContent; error?: string }> {
  const supabase = await createClient()

  // 1. Intentamos leer captacion ya persistida
  const { data: launch } = await supabase
    .from('launches')
    .select('selected_proposal')
    .eq('id', launchId)
    .maybeSingle()

  const sp = launch?.selected_proposal as { captacion?: CaptacionContent } | null
  if (sp?.captacion) {
    return { content: sp.captacion }
  }

  // 2. Generamos en paralelo los 3 bloques
  const [orgRes, adsRes, calRes] = await Promise.all([
    generateContenidoOrganico({
      avatar: ctx.avatar,
      resultadoPrometido: ctx.resultadoPrometido,
      nombreEvento: ctx.nombreEvento,
      nicho: ctx.nicho,
    }),
    generateMetaAds({
      avatar: ctx.avatar,
      resultadoPrometido: ctx.resultadoPrometido,
      nombreEvento: ctx.nombreEvento,
    }),
    generateCalendarioContenido({
      avatar: ctx.avatar,
      resultadoPrometido: ctx.resultadoPrometido,
      nombreEvento: ctx.nombreEvento,
      nicho: ctx.nicho,
    }),
  ])

  const content: CaptacionContent = {
    reels: orgRes.reels,
    ads: adsRes.ads,
    dias: calRes.dias,
    generated_at: new Date().toISOString(),
  }

  // 3. Persistimos preservando el resto de selected_proposal
  const merged = { ...(sp ?? {}), captacion: content }
  await supabase
    .from('launches')
    .update({ selected_proposal: merged })
    .eq('id', launchId)

  const errors = [orgRes.error, adsRes.error, calRes.error].filter(Boolean)
  return {
    content,
    error: errors.length > 0 ? errors.join(' · ') : undefined,
  }
}

/**
 * Regenera SOLO el bloque indicado y persiste la actualización en
 * launches.selected_proposal.captacion. Devuelve el contenido completo
 * actualizado para que el cliente refresque su estado.
 */
export async function regenerateCaptacionBlock(
  launchId: string,
  block: 'organico' | 'ads' | 'calendario',
  ctx: ContextInput
): Promise<{ content: CaptacionContent | null; error?: string }> {
  const supabase = await createClient()

  const { data: launch } = await supabase
    .from('launches')
    .select('selected_proposal')
    .eq('id', launchId)
    .maybeSingle()

  const sp = (launch?.selected_proposal ?? {}) as {
    captacion?: CaptacionContent
  }
  const current: CaptacionContent = sp.captacion ?? {
    reels: [],
    ads: [],
    dias: [],
    generated_at: new Date().toISOString(),
  }

  let next: CaptacionContent = { ...current }
  let error: string | undefined

  if (block === 'organico') {
    const res = await generateContenidoOrganico({
      avatar: ctx.avatar,
      resultadoPrometido: ctx.resultadoPrometido,
      nombreEvento: ctx.nombreEvento,
      nicho: ctx.nicho,
    })
    if (res.error) error = res.error
    if (res.reels.length > 0) next.reels = res.reels
  } else if (block === 'ads') {
    const res = await generateMetaAds({
      avatar: ctx.avatar,
      resultadoPrometido: ctx.resultadoPrometido,
      nombreEvento: ctx.nombreEvento,
    })
    if (res.error) error = res.error
    if (res.ads.length > 0) next.ads = res.ads
  } else if (block === 'calendario') {
    const res = await generateCalendarioContenido({
      avatar: ctx.avatar,
      resultadoPrometido: ctx.resultadoPrometido,
      nombreEvento: ctx.nombreEvento,
      nicho: ctx.nicho,
    })
    if (res.error) error = res.error
    if (res.dias.length > 0) next.dias = res.dias
  }

  next.generated_at = new Date().toISOString()

  const merged = { ...sp, captacion: next }
  await supabase
    .from('launches')
    .update({ selected_proposal: merged })
    .eq('id', launchId)

  revalidatePath('/mi-lanzamiento/captacion')
  return { content: next, error }
}
