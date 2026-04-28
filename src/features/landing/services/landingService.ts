'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type { LaunchContext } from '@/features/ai/types'
import type { LanzadorAnswers, IkigaiAnswers } from '@/features/onboarding/types'
import {
  generateLandingCaptacion,
  regenerateSingleSection,
  type LandingCaptacion,
} from '@/features/landing/prompts/captacion'

type LandingSection = keyof LandingCaptacion

function formatError(e: unknown): string {
  if (e instanceof Error) return e.message
  if (typeof e === 'string') return e
  if (e && typeof e === 'object') {
    const obj = e as Record<string, unknown>
    if (typeof obj.message === 'string') {
      const hint = typeof obj.hint === 'string' ? ` (${obj.hint})` : ''
      const code = typeof obj.code === 'string' ? `[${obj.code}] ` : ''
      return `${code}${obj.message}${hint}`
    }
    try {
      return JSON.stringify(e)
    } catch {
      return '[error no serializable]'
    }
  }
  return String(e)
}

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
    event_format: launch.event_format ?? undefined,
    event_transformation: launch.event_transformation ?? undefined,
    event_takeaways: Array.isArray(launch.event_takeaways)
      ? (launch.event_takeaways as string[])
      : undefined,
    event_why_attend: launch.event_why_attend ?? undefined,
    event_modules: Array.isArray(launch.event_modules)
      ? (launch.event_modules as Array<{
          day: number
          title: string
          description: string
        }>)
      : undefined,
    tono: 'cercano_divertido',
    precio_final: launch.price_final ?? undefined,
    cart_open_days: launch.cart_open_days ?? undefined,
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
      precio_mensual: l.precio_mensual,
      precio_early_bird: l.precio_early_bird,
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

async function loadGlobalDirective(launchId: string): Promise<string | null> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('landings')
    .select('global_directives')
    .eq('launch_id', launchId)
    .maybeSingle()
  return (data?.global_directives as string | null) ?? null
}

/**
 * Genera las 11 secciones del landing en una sola llamada (generateObject)
 * y las persiste en la fila `landings` del launch.
 */
export async function generateLanding(
  launchId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const [ctx, directive] = await Promise.all([
      loadContextForLaunch(launchId),
      loadGlobalDirective(launchId),
    ])
    const landing = await generateLandingCaptacion(ctx, directive)

    const supabase = await createClient()
    const { error } = await supabase
      .from('landings')
      .upsert(
        {
          launch_id: launchId,
          hero: landing.hero,
          casos_exito: landing.casos_exito,
          cta_intermedio: landing.cta_intermedio,
          pregunta_transicion: landing.pregunta_transicion,
          problema: landing.problema,
          solucion: landing.solucion,
          que_aprenderas: landing.que_aprenderas,
          sobre_mi: landing.sobre_mi,
          garantia: landing.garantia,
          faq: landing.faq,
          cta_final: landing.cta_final,
        },
        { onConflict: 'launch_id' }
      )
    if (error) throw error

    revalidatePath('/landing')
    revalidatePath('/dashboard')
    return { success: true }
  } catch (e) {
    console.error('[generateLanding]', e)
    return {
      success: false,
      error: formatError(e),
    }
  }
}

/**
 * Regenera una sección específica (hero, problema, solucion, ...) sin tocar el resto.
 * Aplica directivas globales y opcionalmente una directiva específica de sección
 * (one-shot, no se persiste).
 */
export async function regenerateLandingSection(
  launchId: string,
  section: LandingSection,
  sectionDirective?: string | null
): Promise<{ success: boolean; error?: string }> {
  try {
    const [ctx, directive] = await Promise.all([
      loadContextForLaunch(launchId),
      loadGlobalDirective(launchId),
    ])
    const sectionValue = await regenerateSingleSection(
      section,
      ctx,
      directive,
      sectionDirective ?? null
    )

    const supabase = await createClient()
    const { error } = await supabase
      .from('landings')
      .update({ [section]: sectionValue })
      .eq('launch_id', launchId)
    if (error) throw error

    revalidatePath('/landing')
    return { success: true }
  } catch (e) {
    return { success: false, error: formatError(e) }
  }
}

/**
 * Aplica una directiva global ("Pídele a la IA: paleta más cálida, tono experto…").
 * Persiste el texto y regenera todas las secciones aplicándolo.
 */
export async function applyGlobalDirective(
  launchId: string,
  directive: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('No autenticado')

    const trimmed = directive.trim()
    const { error: saveErr } = await supabase
      .from('landings')
      .upsert(
        { launch_id: launchId, global_directives: trimmed || null },
        { onConflict: 'launch_id' }
      )
    if (saveErr) throw saveErr

    // Si hay directiva, regeneramos toda la landing aplicándola
    if (trimmed) {
      const result = await generateLanding(launchId)
      if (!result.success) throw new Error(result.error ?? 'Error al regenerar')
    }

    revalidatePath('/landing')
    return { success: true }
  } catch (e) {
    return { success: false, error: formatError(e) }
  }
}

/** Guarda una edición manual de una sección. */
export async function saveLandingSection(
  launchId: string,
  section: LandingSection,
  value: unknown
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('No autenticado')

    const { error } = await supabase
      .from('landings')
      .update({ [section]: value })
      .eq('launch_id', launchId)
    if (error) throw error

    revalidatePath('/landing')
    return { success: true }
  } catch (e) {
    return { success: false, error: formatError(e) }
  }
}

/**
 * Persiste el array completo de bloques (orden + visibilidad + custom blocks).
 * Recibe el array entero porque la UI lo gestiona en cliente y solo hace flush
 * al salir o tras cambios discretos.
 */
export async function saveBlocksLayout(
  launchId: string,
  blocks: unknown
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('No autenticado')

    if (!Array.isArray(blocks)) throw new Error('Layout inválido')

    const { error } = await supabase
      .from('landings')
      .update({ blocks })
      .eq('launch_id', launchId)
    if (error) throw error

    revalidatePath('/landing')
    revalidatePath('/landing/captacion')
    return { success: true }
  } catch (e) {
    return { success: false, error: formatError(e) }
  }
}
