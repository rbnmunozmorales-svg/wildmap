'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import type { LaunchContext } from '@/features/ai/types'
import type { LanzadorAnswers, IkigaiAnswers } from '@/features/onboarding/types'
import { generateLandingBlocks, regenerateBlock } from '../v2/aiPrompts'
import { generateObjectWithMetodologia } from '@/features/ai/services/callWithMetodologia'
import {
  pageSchema,
  type Page,
  type Element,
  type ElementType,
  type MethodBlockNode,
  uid,
  // schemas individuales
  headingDataSchema,
  paragraphDataSchema,
  imageDataSchema,
  buttonDataSchema,
  formDataSchema,
  videoDataSchema,
  quoteDataSchema,
  bulletsDataSchema,
  spacerDataSchema,
  dividerDataSchema,
  countdownDataSchema,
  htmlDataSchema,
  iconDataSchema,
} from './schema'
import { convertV2ToV3 } from './converter'
import type { Block as V2Block } from '../v2/schema'

type Kind = 'captacion' | 'venta'
const TABLE: Record<Kind, 'landings' | 'sales_landings'> = {
  captacion: 'landings',
  venta: 'sales_landings',
}

function formatError(e: unknown): string {
  if (e instanceof Error) return e.message
  if (typeof e === 'string') return e
  if (e && typeof e === 'object') {
    const o = e as Record<string, unknown>
    if (typeof o.message === 'string') return o.message as string
  }
  return String(e)
}

async function loadContext(launchId: string): Promise<LaunchContext> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('No autenticado')

  const { data: launch } = await supabase
    .from('launches').select('*').eq('id', launchId).eq('owner_id', user.id).single()
  if (!launch) throw new Error('Lanzamiento no encontrado')

  const { data: onboarding } = await supabase
    .from('onboarding_answers').select('profile_type, answers').eq('launch_id', launchId).maybeSingle()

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
      producto_tipo: l.tipo_producto, producto_nombre: l.product_name,
      resultado_prometido: l.resultado_prometido ?? '', para_quien: l.para_quien ?? '',
      que_incluye: l.que_incluye ?? '', tono: l.tono ?? base.tono,
      duracion_programa: l.duracion_programa, periodicidad: l.periodicidad,
      precio_mensual: l.precio_mensual, precio_early_bird: l.precio_early_bird,
      proposito: l.proposito, valores: l.valores, enemigo_comun: l.enemigo_comun,
      factor_x: l.factor_x, avatar_breve: l.para_quien ?? '',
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
    .from(TABLE[kind]).select('global_directives').eq('launch_id', launchId).maybeSingle()
  return (data?.global_directives as string | null) ?? null
}

// ─── Generación inicial: V2 → V3 vía converter ──────────────────────────────

export async function generateAllV3(
  launchId: string,
  kind: Kind
): Promise<{ success: boolean; page?: Page; error?: string }> {
  try {
    const [ctx, directive] = await Promise.all([loadContext(launchId), loadGlobalDirective(launchId, kind)])
    const v2Blocks: V2Block[] = await generateLandingBlocks(kind, ctx, directive)
    const page = convertV2ToV3(v2Blocks)

    const supabase = await createClient()
    const { error } = await supabase
      .from(TABLE[kind])
      .upsert({ launch_id: launchId, blocks_v3: page }, { onConflict: 'launch_id' })
    if (error) throw error

    revalidatePath(`/landing/${kind}-v3`)
    return { success: true, page }
  } catch (e) {
    return { success: false, error: formatError(e) }
  }
}

// ─── Regenerar un MethodBlockNode ───────────────────────────────────────────

export async function regenerateMethodNodeV3(
  launchId: string,
  kind: Kind,
  nodeId: string,
  sectionDirective?: string | null
): Promise<{ success: boolean; node?: MethodBlockNode; error?: string }> {
  try {
    const supabase = await createClient()
    const { data: row } = await supabase
      .from(TABLE[kind]).select('blocks_v3').eq('launch_id', launchId).maybeSingle()
    const parsed = pageSchema.safeParse(row?.blocks_v3)
    if (!parsed.success) throw new Error('Layout V3 inválido')

    const targetIdx = parsed.data.findIndex((n) => n.id === nodeId && n.type === 'method_block')
    if (targetIdx < 0) throw new Error('Bloque metodológico no encontrado')

    const target = parsed.data[targetIdx] as MethodBlockNode

    const [ctx, directive] = await Promise.all([loadContext(launchId), loadGlobalDirective(launchId, kind)])
    const refreshed = await regenerateBlock(target.block, ctx, directive, sectionDirective ?? null, kind)

    const newNode: MethodBlockNode = { ...target, block: { ...refreshed, id: target.block.id, hidden: target.block.hidden } }
    const next = [...parsed.data]
    next[targetIdx] = newNode

    const { error } = await supabase
      .from(TABLE[kind]).update({ blocks_v3: next }).eq('launch_id', launchId)
    if (error) throw error

    revalidatePath(`/landing/${kind}-v3`)
    return { success: true, node: newNode }
  } catch (e) {
    return { success: false, error: formatError(e) }
  }
}

// ─── Regenerar un Element suelto ────────────────────────────────────────────

const ELEMENT_DATA_SCHEMAS: Partial<Record<ElementType, z.ZodTypeAny>> = {
  heading: headingDataSchema,
  paragraph: paragraphDataSchema,
  image: imageDataSchema,
  button: buttonDataSchema,
  form: formDataSchema,
  video: videoDataSchema,
  quote: quoteDataSchema,
  bullets: bulletsDataSchema,
  spacer: spacerDataSchema,
  divider: dividerDataSchema,
  countdown: countdownDataSchema,
  html: htmlDataSchema,
  icon: iconDataSchema,
}

const SYSTEM_ELEMENT = `Eres un copywriter que regenera un elemento de una landing page de Emprendimiento Salvaje.
- Mantén el TIPO de elemento exacto (no cambies el shape del data).
- Aplica la directiva del usuario al copy si la hay.
- 1ª persona del creador, español neutro hispanohablante.
- Para elementos sin texto (spacer, divider, image URL vacía…), responde con un objeto vacío o el shape mínimo.`

function buildEventBlock(c: LaunchContext): string {
  const lines: string[] = [`Marca: ${c.nombre_proyecto}`, `Tono: ${c.tono ?? 'cercano_divertido'}`]
  if (c.event_name) lines.push(`Evento: ${c.event_name}`)
  if (c.event_promise) lines.push(`Promesa evento: ${c.event_promise}`)
  if (c.producto_nombre) lines.push(`Producto: ${c.producto_nombre}`)
  if (c.resultado_prometido) lines.push(`Resultado: ${c.resultado_prometido}`)
  if (c.para_quien) lines.push(`Para: ${c.para_quien}`)
  if (c.proposito) lines.push(`Propósito: ${c.proposito}`)
  return lines.join('\n')
}

export async function regenerateElementV3(
  launchId: string,
  kind: Kind,
  elementId: string,
  directive: string
): Promise<{ success: boolean; element?: Element; error?: string }> {
  try {
    const supabase = await createClient()
    const { data: row } = await supabase
      .from(TABLE[kind]).select('blocks_v3').eq('launch_id', launchId).maybeSingle()
    const parsed = pageSchema.safeParse(row?.blocks_v3)
    if (!parsed.success) throw new Error('Layout V3 inválido')

    const located = locateElement(parsed.data, elementId)
    if (!located) throw new Error('Elemento no encontrado')

    const schema = ELEMENT_DATA_SCHEMAS[located.element.type]
    if (!schema) throw new Error(`No hay schema IA para ${located.element.type}`)

    const ctx = await loadContext(launchId)
    const userPrompt = `Regenera el data del elemento "${located.element.type}" siguiendo la directiva del usuario.

═══ CONTEXTO ═══
${buildEventBlock(ctx)}

═══ DATA ACTUAL ═══
${JSON.stringify(located.element.data, null, 2)}

═══ DIRECTIVA DEL USUARIO ═══
"${directive.trim()}"

⚡ Aplica esta directiva de forma EVIDENTE en el output. Mantén el shape del data exacto. Devuelve SOLO el data.`

    const newData = await generateObjectWithMetodologia({
      pdfs: [],
      systemRole: SYSTEM_ELEMENT,
      userPrompt,
      schema: schema as never,
    })

    const newEl: Element = { ...located.element, data: newData as never } as Element

    // Actualiza la página
    const next = parsed.data.map((n) => {
      if (n.type !== 'section') return n
      return {
        ...n,
        rows: n.rows.map((r) => ({
          ...r,
          columns: r.columns.map((c) => ({
            ...c,
            elements: c.elements.map((e) => (e.id === elementId ? newEl : e)),
          })),
        })),
      }
    })

    const { error } = await supabase
      .from(TABLE[kind]).update({ blocks_v3: next }).eq('launch_id', launchId)
    if (error) throw error

    revalidatePath(`/landing/${kind}-v3`)
    return { success: true, element: newEl }
  } catch (e) {
    return { success: false, error: formatError(e) }
  }
}

function locateElement(page: Page, id: string): { element: Element } | null {
  for (const n of page) {
    if (n.type !== 'section') continue
    for (const r of n.rows) {
      for (const c of r.columns) {
        const el = c.elements.find((e) => e.id === id)
        if (el) return { element: el }
      }
    }
  }
  return null
}

// ─── Directiva global persistente ───────────────────────────────────────────

export async function applyGlobalDirectiveV3(
  launchId: string,
  kind: Kind,
  directive: string
): Promise<{ success: boolean; page?: Page; error?: string }> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('No autenticado')

    const trimmed = directive.trim()
    const { error: saveErr } = await supabase
      .from(TABLE[kind])
      .upsert({ launch_id: launchId, global_directives: trimmed || null }, { onConflict: 'launch_id' })
    if (saveErr) throw saveErr

    if (trimmed) {
      const result = await generateAllV3(launchId, kind)
      if (!result.success) throw new Error(result.error ?? 'Error al regenerar')
      return result
    }
    return { success: true }
  } catch (e) {
    return { success: false, error: formatError(e) }
  }
}

// Helper que el cliente puede llamar para crear un nodo método nuevo desde la IA
export async function newMethodFromTypeV3(_launchId: string, _kind: Kind): Promise<{ success: boolean }> {
  // Placeholder por si en el futuro la IA propone añadir un método específico al árbol
  return { success: true }
}

export { uid }
