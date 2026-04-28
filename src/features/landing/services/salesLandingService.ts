'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type { LaunchContext } from '@/features/ai/types'
import type { LanzadorAnswers, IkigaiAnswers } from '@/features/onboarding/types'
import {
  generateLandingVenta,
  regenerateVentaSection,
  type LandingVenta,
  type VentaSection,
} from '@/features/landing/prompts/venta'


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
      proposito: l.proposito,
      valores: l.valores,
      enemigo_comun: l.enemigo_comun,
      factor_x: l.factor_x,
      avatar_breve: l.para_quien ?? '',
    }
  }

  const i = onboarding.answers as Partial<IkigaiAnswers>
  return {
    ...base,
    avatar_breve: i.mision_yo_pasado ?? '',
    resultado_prometido: i.mercado_resultado_30_90 ?? '',
    ikigai_summary: Object.values(i).filter(Boolean).join(' | '),
  }
}

async function loadGlobalDirective(launchId: string): Promise<string | null> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('sales_landings')
    .select('global_directives')
    .eq('launch_id', launchId)
    .maybeSingle()
  return (data?.global_directives as string | null) ?? null
}

/**
 * Genera las 11 secciones de la landing de venta y las persiste en la fila
 * `sales_landings` del launch.
 */
export async function generateSalesLanding(
  launchId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const [ctx, directive] = await Promise.all([
      loadContextForLaunch(launchId),
      loadGlobalDirective(launchId),
    ])
    const landing = await generateLandingVenta(ctx, directive)

    const supabase = await createClient()
    const { error } = await supabase
      .from('sales_landings')
      .upsert(
        {
          launch_id: launchId,
          hero_venta: landing.hero_venta,
          transformacion: landing.transformacion,
          incluye: landing.incluye,
          modulos_programa: landing.modulos_programa,
          bonus: landing.bonus,
          testimonios_venta: landing.testimonios_venta,
          sobre_mi_venta: landing.sobre_mi_venta,
          pricing: landing.pricing,
          garantia_venta: landing.garantia_venta,
          faq_venta: landing.faq_venta,
          cta_final_venta: landing.cta_final_venta,
        },
        { onConflict: 'launch_id' }
      )
    if (error) throw error

    revalidatePath('/landing/venta')
    revalidatePath('/dashboard')
    return { success: true }
  } catch (e) {
    console.error('[generateSalesLanding]', e)
    return { success: false, error: formatError(e) }
  }
}

/**
 * Regenera una sección específica del landing de venta. Acepta directiva
 * one-shot que tiene prioridad sobre la global.
 */
export async function regenerateSalesSection(
  launchId: string,
  section: VentaSection,
  sectionDirective?: string | null
): Promise<{ success: boolean; error?: string }> {
  try {
    const [ctx, directive] = await Promise.all([
      loadContextForLaunch(launchId),
      loadGlobalDirective(launchId),
    ])
    const sectionValue = await regenerateVentaSection(
      section,
      ctx,
      directive,
      sectionDirective ?? null
    )

    const supabase = await createClient()
    const { error } = await supabase
      .from('sales_landings')
      .update({ [section]: sectionValue })
      .eq('launch_id', launchId)
    if (error) throw error

    revalidatePath('/landing/venta')
    return { success: true }
  } catch (e) {
    return { success: false, error: formatError(e) }
  }
}

export async function applySalesGlobalDirective(
  launchId: string,
  directive: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('No autenticado')

    const trimmed = directive.trim()
    const { error: saveErr } = await supabase
      .from('sales_landings')
      .upsert(
        { launch_id: launchId, global_directives: trimmed || null },
        { onConflict: 'launch_id' }
      )
    if (saveErr) throw saveErr

    if (trimmed) {
      const result = await generateSalesLanding(launchId)
      if (!result.success) throw new Error(result.error ?? 'Error al regenerar')
    }

    revalidatePath('/landing/venta')
    return { success: true }
  } catch (e) {
    return { success: false, error: formatError(e) }
  }
}

export async function saveSalesSection(
  launchId: string,
  section: VentaSection,
  value: unknown
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('No autenticado')

    const { error } = await supabase
      .from('sales_landings')
      .update({ [section]: value })
      .eq('launch_id', launchId)
    if (error) throw error

    revalidatePath('/landing/venta')
    return { success: true }
  } catch (e) {
    return { success: false, error: formatError(e) }
  }
}

export async function saveSalesBlocksLayout(
  launchId: string,
  blocks: unknown
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('No autenticado')

    if (!Array.isArray(blocks)) throw new Error('Layout inválido')

    const { error } = await supabase
      .from('sales_landings')
      .update({ blocks })
      .eq('launch_id', launchId)
    if (error) throw error

    revalidatePath('/landing/venta')
    return { success: true }
  } catch (e) {
    return { success: false, error: formatError(e) }
  }
}

// ─── Publish / Unpublish ────────────────────────────────────────────────────

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
}

async function findUniqueSalesSlug(
  supabase: Awaited<ReturnType<typeof createClient>>,
  base: string,
  excludeLaunchId?: string
): Promise<string> {
  let candidate = base
  let counter = 1
  while (true) {
    const { data } = await supabase
      .from('sales_landings')
      .select('id, launch_id')
      .eq('slug', candidate)
    const taken =
      data && data.length > 0 && !data.every((d) => d.launch_id === excludeLaunchId)
    if (!taken) return candidate
    counter++
    candidate = `${base}-${counter}`
  }
}

export async function publishSalesLanding(
  launchId: string,
  desiredSlug?: string
): Promise<{ success: boolean; slug?: string; error?: string }> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('No autenticado')

    const { data: launch } = await supabase
      .from('launches')
      .select('id, name, event_name')
      .eq('id', launchId)
      .eq('owner_id', user.id)
      .maybeSingle()
    if (!launch) throw new Error('Lanzamiento no encontrado')

    const { data: landing } = await supabase
      .from('sales_landings')
      .select('id, slug, hero_venta, blocks_v2, blocks_v3')
      .eq('launch_id', launchId)
      .maybeSingle()
    if (!landing) {
      throw new Error(
        'La landing de venta aún no se ha generado. Pulsa "Generar venta con IA" primero.'
      )
    }
    const hasBlocksV3 = Array.isArray(landing.blocks_v3) && landing.blocks_v3.length > 0
    const hasBlocksV2 = Array.isArray(landing.blocks_v2) && landing.blocks_v2.length > 0
    const hero = landing.hero_venta as Record<string, unknown> | null
    const hasV1Hero = hero && Object.keys(hero).length > 0
    if (!hasBlocksV3 && !hasBlocksV2 && !hasV1Hero) {
      throw new Error('La landing de venta está vacía. Genera o añade bloques antes de publicar.')
    }

    const baseInput =
      desiredSlug ?? `venta-${launch.name ?? launch.event_name ?? 'programa'}`
    const baseSlug = slugify(baseInput)
    if (!baseSlug) throw new Error('Slug inválido — usa letras y números.')

    const slug = await findUniqueSalesSlug(supabase, baseSlug, launchId)

    const { error } = await supabase
      .from('sales_landings')
      .update({
        slug,
        status: 'PUBLISHED',
        published_at: new Date().toISOString(),
      })
      .eq('launch_id', launchId)
    if (error) throw error

    revalidatePath('/landing/venta')
    revalidatePath('/landing/venta-v3')
    revalidatePath(`/venta/${slug}`)
    revalidatePath(`/venta-v3/${slug}`)
    return { success: true, slug }
  } catch (e) {
    return { success: false, error: formatError(e) }
  }
}

export async function unpublishSalesLanding(
  launchId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('No autenticado')

    const { data: launch } = await supabase
      .from('launches')
      .select('id')
      .eq('id', launchId)
      .eq('owner_id', user.id)
      .maybeSingle()
    if (!launch) throw new Error('Lanzamiento no encontrado')

    const { error } = await supabase
      .from('sales_landings')
      .update({ status: 'DRAFT' })
      .eq('launch_id', launchId)
    if (error) throw error

    revalidatePath('/landing/venta')
    return { success: true }
  } catch (e) {
    return { success: false, error: formatError(e) }
  }
}

