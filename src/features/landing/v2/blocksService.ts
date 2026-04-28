'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type { LaunchContext } from '@/features/ai/types'
import type { LanzadorAnswers, IkigaiAnswers } from '@/features/onboarding/types'
import { blocksArraySchema, type Block, type BlockType } from './schema'
import { generateLandingBlocks, regenerateBlock } from './aiPrompts'
import { newBlock } from './blockRegistry'

type Kind = 'captacion' | 'venta'
type TableName = 'landings' | 'sales_landings'

const TABLE: Record<Kind, TableName> = {
  captacion: 'landings',
  venta: 'sales_landings',
}

function formatError(e: unknown): string {
  if (e instanceof Error) return e.message
  if (typeof e === 'string') return e
  if (e && typeof e === 'object') {
    const obj = e as Record<string, unknown>
    if (typeof obj.message === 'string') return obj.message as string
    try { return JSON.stringify(e) } catch { return '[error no serializable]' }
  }
  return String(e)
}

async function loadContext(launchId: string): Promise<LaunchContext> {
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
    event_takeaways: Array.isArray(launch.event_takeaways) ? launch.event_takeaways : undefined,
    event_why_attend: launch.event_why_attend ?? undefined,
    event_modules: Array.isArray(launch.event_modules) ? launch.event_modules : undefined,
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

async function loadGlobalDirective(launchId: string, kind: Kind): Promise<string | null> {
  const supabase = await createClient()
  const { data } = await supabase
    .from(TABLE[kind])
    .select('global_directives')
    .eq('launch_id', launchId)
    .maybeSingle()
  return (data?.global_directives as string | null) ?? null
}

export async function saveBlocks(
  launchId: string,
  kind: Kind,
  blocks: Block[]
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('No autenticado')

    const validated = blocksArraySchema.parse(blocks)

    const { error } = await supabase
      .from(TABLE[kind])
      .update({ blocks_v2: validated })
      .eq('launch_id', launchId)
    if (error) throw error

    revalidatePath(`/landing/${kind}`)
    return { success: true }
  } catch (e) {
    return { success: false, error: formatError(e) }
  }
}

export async function generateAllBlocks(
  launchId: string,
  kind: Kind
): Promise<{ success: boolean; blocks?: Block[]; error?: string }> {
  try {
    const [ctx, directive] = await Promise.all([
      loadContext(launchId),
      loadGlobalDirective(launchId, kind),
    ])
    const blocks = await generateLandingBlocks(kind, ctx, directive)

    const supabase = await createClient()
    const { error } = await supabase
      .from(TABLE[kind])
      .upsert({ launch_id: launchId, blocks_v2: blocks }, { onConflict: 'launch_id' })
    if (error) throw error

    revalidatePath(`/landing/${kind}`)
    return { success: true, blocks }
  } catch (e) {
    return { success: false, error: formatError(e) }
  }
}

export async function regenerateOneBlock(
  launchId: string,
  kind: Kind,
  blockId: string,
  sectionDirective?: string | null
): Promise<{ success: boolean; block?: Block; error?: string }> {
  try {
    const supabase = await createClient()
    const { data: row } = await supabase
      .from(TABLE[kind])
      .select('blocks_v2')
      .eq('launch_id', launchId)
      .maybeSingle()

    const blocks = (row?.blocks_v2 as Block[] | null) ?? []
    const idx = blocks.findIndex((b) => b.id === blockId)
    if (idx < 0) throw new Error('Bloque no encontrado')

    const [ctx, directive] = await Promise.all([
      loadContext(launchId),
      loadGlobalDirective(launchId, kind),
    ])

    const refreshed = await regenerateBlock(blocks[idx], ctx, directive, sectionDirective ?? null, kind)
    const next = [...blocks]
    next[idx] = { ...refreshed, id: blockId, hidden: blocks[idx].hidden }

    const { error } = await supabase
      .from(TABLE[kind])
      .update({ blocks_v2: next })
      .eq('launch_id', launchId)
    if (error) throw error

    revalidatePath(`/landing/${kind}`)
    return { success: true, block: next[idx] }
  } catch (e) {
    return { success: false, error: formatError(e) }
  }
}

export async function addBlockManually(
  launchId: string,
  kind: Kind,
  type: BlockType,
  afterId?: string | null
): Promise<{ success: boolean; blocks?: Block[]; error?: string }> {
  try {
    const supabase = await createClient()
    const { data: row } = await supabase
      .from(TABLE[kind])
      .select('blocks_v2')
      .eq('launch_id', launchId)
      .maybeSingle()

    const blocks = (row?.blocks_v2 as Block[] | null) ?? []
    const block = newBlock(type)
    const next = [...blocks]

    const insertAt = afterId ? next.findIndex((b) => b.id === afterId) + 1 : next.length
    next.splice(insertAt > 0 ? insertAt : next.length, 0, block)

    const { error } = await supabase
      .from(TABLE[kind])
      .upsert({ launch_id: launchId, blocks_v2: next }, { onConflict: 'launch_id' })
    if (error) throw error

    revalidatePath(`/landing/${kind}`)
    return { success: true, blocks: next }
  } catch (e) {
    return { success: false, error: formatError(e) }
  }
}

export async function applyGlobalDirective(
  launchId: string,
  kind: Kind,
  directive: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('No autenticado')

    const trimmed = directive.trim()
    const { error: saveErr } = await supabase
      .from(TABLE[kind])
      .upsert(
        { launch_id: launchId, global_directives: trimmed || null },
        { onConflict: 'launch_id' }
      )
    if (saveErr) throw saveErr

    if (trimmed) {
      const result = await generateAllBlocks(launchId, kind)
      if (!result.success) throw new Error(result.error ?? 'Error al regenerar')
    }

    revalidatePath(`/landing/${kind}`)
    return { success: true }
  } catch (e) {
    return { success: false, error: formatError(e) }
  }
}
