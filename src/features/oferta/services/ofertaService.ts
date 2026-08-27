import { cache } from 'react'
'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type { LaunchContext } from '@/features/ai/types'
import type { LanzadorAnswers, IkigaiAnswers } from '@/features/onboarding/types'
import {
  generateHeadline,
  generateProblema,
  generateSolucion,
  generateIncluye,
  generateEscasezUrgenciaGarantia,
  generateNombreEvento,
  generateCta,
} from '@/features/oferta/prompts'

export type OfertaBlock =
  | 'headline'
  | 'problema'
  | 'solucion'
  | 'incluye'
  | 'escasez_urgencia_garantia'
  | 'nombre_evento'
  | 'cta'

async function loadContextForLaunch(launchId: string): Promise<LaunchContext> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('No autenticado')

  const { data: launch } = await supabase
    .from('launches')
    .select('*')
    .eq('id', launchId)
    .eq('owner_id', user.id)
    .single()
  if (!launch) throw new Error('Lanzamiento no encontrado')

  const { data: onboarding } = await supabase
    .from('onboarding_answers')
    .select('profile_type, answers')
    .eq('launch_id', launchId)
    .maybeSingle()

  const base: LaunchContext = {
    profile_type: launch.profile_type,
    nombre_proyecto: launch.name,
    event_name: launch.event_name ?? undefined,
    event_promise: launch.event_promise ?? undefined,
    event_duration_days: launch.event_duration_days ?? undefined,
    event_date: launch.event_date ?? undefined,
    precio_final: launch.price_final ?? undefined,
    cart_open_days: launch.cart_open_days ?? undefined,
    tono: 'cercano_divertido',
  }

  if (!onboarding) return base

  if (onboarding.profile_type === 'lanzador') {
    const l = onboarding.answers as Partial<LanzadorAnswers>
    return {
      ...base,
      producto_tipo: l.tipo_producto,
      producto_nombre: l.product_name,
      resultado_prometido: l.resultado_prometido ?? '',
      para_quien: l.para_quien ?? '',
      que_incluye: l.que_incluye ?? '',
      tono: l.tono ?? base.tono,
      duracion_programa: l.duracion_programa,
      periodicidad: l.periodicidad,
      num_sesiones: l.num_sesiones,
      modalidad: l.modalidad,
      num_plazas: l.num_plazas,
      precio_mensual: l.precio_mensual,
      color_primario: l.color_primario,
      color_secundario: l.color_secundario,
      tipografia: l.tipografia,
      proposito: l.proposito,
      valores: l.valores,
      enemigo_comun: l.enemigo_comun,
      factor_x: l.factor_x,
      nicho: l.para_quien ?? '',
      avatar_breve: l.para_quien ?? '',
    }
  }

  const i = onboarding.answers as Partial<IkigaiAnswers>
  return {
    ...base,
    nicho: i.habilidad_piden_ayuda ?? '',
    avatar_breve: i.mision_yo_pasado ?? '',
    resultado_prometido: i.mercado_resultado_30_90 ?? '',
    ikigai_summary: Object.values(i).filter(Boolean).join(' | '),
  }
}

/**
 * Carga la oferta del lanzamiento. Si algún bloque está vacío
 * (headline / problema / solucion / incluye / escasez_urgencia_garantia
 * / nombre_evento / cta), lo genera con IA EN PARALELO y persiste.
 *
 * Esta función se llama desde page.tsx → en la primera visita el
 * usuario espera ~15-30s mientras se generan todos los bloques.
 * En visitas siguientes lee de DB y es instantáneo.
 *
 * Mismo patrón que loadOrGenerateCaptacion en captacionService.ts.
 *
 * Si la IA falla para algún bloque (OpenRouter/Anthropic sin
 * créditos, timeout, etc.), ese bloque queda vacío — el resto se
 * persiste igualmente y el usuario puede pulsar Regenerar luego.
 */
export const loadOrGenerateOferta = cache(async (
  launchId: string
): Promise<{ success: boolean; error?: string }> => {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) throw new Error('No autenticado')

    // Asegura que existe una fila en `ofertas` para este launch
    const { data: existing } = await supabase
      .from('ofertas')
      .select('*')
      .eq('launch_id', launchId)
      .maybeSingle()

    if (!existing) {
      await supabase.from('ofertas').insert({ launch_id: launchId })
    }

    // ¿Qué bloques faltan?
    type ExistingRow = {
      headline?: string | null
      problema?: string | null
      solucion?: string | null
      incluye?: unknown
      escasez_urgencia_garantia?: string | null
      nombre_evento?: string | null
      cta?: string | null
    }
    const row = (existing ?? {}) as ExistingRow
    const isEmpty = (v: unknown) =>
      v === null || v === undefined || (typeof v === 'string' && v.trim() === '')
    const incluyeEmpty =
      !row.incluye || (Array.isArray(row.incluye) && row.incluye.length === 0)

    const todo: OfertaBlock[] = []
    if (isEmpty(row.headline)) todo.push('headline')
    if (isEmpty(row.problema)) todo.push('problema')
    if (isEmpty(row.solucion)) todo.push('solucion')
    if (incluyeEmpty) todo.push('incluye')
    if (isEmpty(row.escasez_urgencia_garantia))
      todo.push('escasez_urgencia_garantia')
    if (isEmpty(row.nombre_evento)) todo.push('nombre_evento')
    if (isEmpty(row.cta)) todo.push('cta')

    // Nada que generar — todo ya está
    if (todo.length === 0) return { success: true }

    // Generamos los bloques pendientes en paralelo. Cada uno con su
    // try/catch para que un fallo de un bloque no rompa los demás.
    const ctx = await loadContextForLaunch(launchId)

    const results = await Promise.all(
      todo.map(async (block): Promise<Record<string, unknown> | null> => {
        try {
          switch (block) {
            case 'headline':
              return { headline: await generateHeadline(ctx) }
            case 'problema':
              return { problema: await generateProblema(ctx) }
            case 'solucion':
              return { solucion: await generateSolucion(ctx) }
            case 'incluye':
              return { incluye: await generateIncluye(ctx) }
            case 'escasez_urgencia_garantia':
              return {
                escasez_urgencia_garantia:
                  await generateEscasezUrgenciaGarantia(ctx),
              }
            case 'nombre_evento': {
              const ne = await generateNombreEvento(ctx)
              return { nombre_evento: ne.principal }
            }
            case 'cta': {
              const cta = await generateCta(ctx)
              return {
                cta: `${cta.texto_boton}\n\n${cta.microcopy_debajo}`,
              }
            }
          }
        } catch (e) {
          console.error(`[loadOrGenerateOferta] bloque ${block} falló`, e)
          return null
        }
        return null
      })
    )

    // Mergemos los resultados que sí tuvieron éxito en UN solo update
    const update = results
      .filter((r): r is Record<string, unknown> => r !== null)
      .reduce((acc, r) => ({ ...acc, ...r }), {})

    if (Object.keys(update).length > 0) {
      const { error } = await supabase
        .from('ofertas')
        .update(update)
        .eq('launch_id', launchId)
      if (error) throw error
    }

    revalidatePath('/mi-lanzamiento/oferta')
    return { success: true }
  } catch (e) {
    return {
      success: false,
      error: e instanceof Error ? e.message : 'Error desconocido',
    }
  }
})

export async function regenerateOfertaBlock(
  launchId: string,
  block: OfertaBlock
): Promise<{ success: boolean; error?: string }> {
  try {
    const ctx = await loadContextForLaunch(launchId)
    const supabase = await createClient()

    let update: Record<string, unknown> = {}

    switch (block) {
      case 'headline':
        update = { headline: await generateHeadline(ctx) }
        break
      case 'problema':
        update = { problema: await generateProblema(ctx) }
        break
      case 'solucion':
        update = { solucion: await generateSolucion(ctx) }
        break
      case 'incluye':
        update = { incluye: await generateIncluye(ctx) }
        break
      case 'escasez_urgencia_garantia':
        update = { escasez_urgencia_garantia: await generateEscasezUrgenciaGarantia(ctx) }
        break
      case 'nombre_evento': {
        const ne = await generateNombreEvento(ctx)
        update = { nombre_evento: ne.principal }
        break
      }
      case 'cta': {
        const cta = await generateCta(ctx)
        update = { cta: `${cta.texto_boton}\n\n${cta.microcopy_debajo}` }
        break
      }
    }

    const { error } = await supabase
      .from('ofertas')
      .update(update)
      .eq('launch_id', launchId)
    if (error) throw error

    revalidatePath('/mi-lanzamiento/oferta')
    return { success: true }
  } catch (e) {
    return {
      success: false,
      error: e instanceof Error ? e.message : 'Error desconocido',
    }
  }
}

export async function saveOfertaBlock(
  launchId: string,
  block: OfertaBlock,
  value: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('No autenticado')

    const { error } = await supabase
      .from('ofertas')
      .update({ [block]: value })
      .eq('launch_id', launchId)
    if (error) throw error

    revalidatePath('/mi-lanzamiento/oferta')
    return { success: true }
  } catch (e) {
    return {
      success: false,
      error: e instanceof Error ? e.message : 'Error desconocido',
    }
  }
}
