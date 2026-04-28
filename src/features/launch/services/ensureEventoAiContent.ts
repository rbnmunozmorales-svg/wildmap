'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { generateEventoDraft } from '../prompts/eventoDraft'
import type { LaunchContext } from '@/features/ai/types'
import type { LanzadorAnswers, IkigaiAnswers } from '@/features/onboarding/types'

export interface EnsureEventoResult {
  success: boolean
  /** True si la IA generó contenido en esta llamada (false si ya estaba). */
  generated: boolean
  /** Detalle por campo: cuáles eran vacíos y se rellenaron. */
  filled: string[]
  error?: string
}

/**
 * Asegura que los campos de contenido del evento están rellenos.
 *
 * - Si `launches.event_ai_generated == true` → no hace nada (idempotente).
 * - Si está en false:
 *     1. Lee launch + product + onboarding_answers.
 *     2. Para los campos vacíos (promesa, transformación, why_attend,
 *        takeaways, modules) llama a `generateEventoDraft`.
 *     3. Solo sobrescribe los que estaban vacíos en BD — no pisa lo que
 *        el usuario haya escrito.
 *     4. Marca `event_ai_generated: true` para no regenerar nunca más.
 *     5. Si `event_format` está vacío, lo infiere del tipo de producto +
 *        duración (heurística simple, no IA).
 *
 * Pensado para llamarse desde la pestaña /mi-lanzamiento/evento la primera
 * vez. La operación tarda 15-30s — el caller debe mostrar un loading.
 */
export async function ensureEventoAiContent(
  launchId: string
): Promise<EnsureEventoResult> {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return { success: false, generated: false, filled: [], error: 'No autenticado' }

    const { data: launch } = await supabase
      .from('launches')
      .select('*')
      .eq('id', launchId)
      .eq('owner_id', user.id)
      .single()
    if (!launch) {
      return { success: false, generated: false, filled: [], error: 'Lanzamiento no encontrado' }
    }

    // Idempotencia
    if (launch.event_ai_generated === true) {
      return { success: true, generated: false, filled: [] }
    }

    const [{ data: product }, { data: onboarding }] = await Promise.all([
      supabase.from('products').select('*').eq('launch_id', launchId).maybeSingle(),
      supabase
        .from('onboarding_answers')
        .select('profile_type, answers')
        .eq('launch_id', launchId)
        .maybeSingle(),
    ])

    // ─── Construir contexto para la IA ────────────────────────────────────
    const ctx: LaunchContext = {
      profile_type: launch.profile_type,
      nombre_proyecto: launch.name,
      tono: 'cercano_divertido',
    }

    if (onboarding?.profile_type === 'lanzador') {
      const l = (onboarding.answers as Partial<LanzadorAnswers>) ?? {}
      ctx.para_quien = l.para_quien
      ctx.avatar_breve = l.para_quien
      ctx.proposito = l.proposito
      ctx.valores = l.valores
      ctx.enemigo_comun = l.enemigo_comun
      ctx.factor_x = l.factor_x
      ctx.tono = l.tono ?? ctx.tono
    } else if (onboarding?.profile_type === 'sonador') {
      const i = (onboarding.answers as Partial<IkigaiAnswers>) ?? {}
      ctx.avatar_breve = i.mision_yo_pasado
      ctx.ikigai_summary = Object.values(i).filter(Boolean).join(' | ')
    }

    // Enriquecer con datos del producto si los hay (Soñador llega aquí
    // tras seleccionar propuesta, así que normalmente product existe).
    if (product) {
      ctx.para_quien = ctx.para_quien ?? (product.para_quien as string | undefined)
      ctx.avatar_breve = ctx.avatar_breve ?? (product.para_quien as string | undefined)
    }

    // ─── Inferir event_format si está vacío ───────────────────────────────
    const inferredFormat =
      launch.event_format ?? inferEventFormat(product?.tipo as string | undefined, launch.event_duration_days as number | null)

    // ─── Llamada a la IA (genera los 5 campos de contenido) ──────────────
    const eventName: string =
      (launch.event_name as string | null) ?? launch.name ?? 'Evento'
    const duration: number = (launch.event_duration_days as number | null) ?? 3
    const draft = await generateEventoDraft(ctx, {
      event_name: eventName,
      event_format: inferredFormat,
      event_duration_days: duration,
    })

    // ─── Aplicar SOLO a campos vacíos en BD ───────────────────────────────
    const updates: Record<string, unknown> = {}
    const filled: string[] = []

    if (!isFilledString(launch.event_promise) && draft.event_promise) {
      updates.event_promise = draft.event_promise
      filled.push('event_promise')
    }
    if (!isFilledString(launch.event_transformation) && draft.event_transformation) {
      updates.event_transformation = draft.event_transformation
      filled.push('event_transformation')
    }
    if (!isFilledString(launch.event_why_attend) && draft.event_why_attend) {
      updates.event_why_attend = draft.event_why_attend
      filled.push('event_why_attend')
    }
    if (
      !isFilledArray(launch.event_takeaways) &&
      Array.isArray(draft.event_takeaways) &&
      draft.event_takeaways.length > 0
    ) {
      updates.event_takeaways = draft.event_takeaways
      filled.push('event_takeaways')
    }
    if (
      !isFilledArray(launch.event_modules) &&
      Array.isArray(draft.event_modules) &&
      draft.event_modules.length > 0
    ) {
      updates.event_modules = draft.event_modules
      filled.push('event_modules')
    }
    if (!launch.event_format && inferredFormat) {
      updates.event_format = inferredFormat
      filled.push('event_format')
    }

    // Siempre marcamos el flag para no regenerar nunca más, incluso si la
    // IA solo rellenó 0/5 campos (porque ya estaban llenos por el usuario).
    updates.event_ai_generated = true
    updates.updated_at = new Date().toISOString()

    const { error } = await supabase
      .from('launches')
      .update(updates)
      .eq('id', launchId)
      .eq('owner_id', user.id)

    if (error) {
      console.error('[ensureEventoAiContent] update error', error.message)
      return { success: false, generated: false, filled: [], error: error.message }
    }

    revalidatePath('/mi-lanzamiento/evento')
    revalidatePath('/landing/captacion')
    return { success: true, generated: filled.length > 0, filled }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    console.error('[ensureEventoAiContent] excepción', msg)
    return { success: false, generated: false, filled: [], error: msg }
  }
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function isFilledString(v: unknown): boolean {
  return typeof v === 'string' && v.trim().length >= 5
}

function isFilledArray(v: unknown): boolean {
  if (!Array.isArray(v) || v.length === 0) return false
  // Para takeaways: array de strings no vacíos
  if (v.every((x) => typeof x === 'string')) {
    return v.some((s) => (s as string).trim().length > 0)
  }
  // Para modules: array de objetos con title no vacío
  if (v.every((x) => x && typeof x === 'object')) {
    return v.some((m) => {
      const obj = m as Record<string, unknown>
      return typeof obj.title === 'string' && obj.title.trim().length > 0
    })
  }
  return false
}

/**
 * Heurística para inferir `event_format` cuando el onboarding no lo capturó.
 * Mapea tipo de producto (de products.tipo) + duración → uno de los 6
 * formatos válidos de la BD.
 */
function inferEventFormat(
  productTipo: string | undefined,
  durationDays: number | null
): 'taller_live' | 'masterclass' | 'reto' | 'webinar' | 'workshop' | 'sesion_live' {
  const days = durationDays ?? 3
  if (productTipo === 'masterclass_taller') {
    return days <= 1 ? 'masterclass' : 'taller_live'
  }
  if (productTipo === 'programa_resultados') return 'reto'
  if (productTipo === 'descargable' || productTipo === 'membresia_suscripcion') {
    return days <= 1 ? 'webinar' : 'taller_live'
  }
  if (productTipo === 'mentoria_consultoria') {
    return days <= 1 ? 'sesion_live' : 'workshop'
  }
  if (productTipo === 'comunidad_privada') return 'sesion_live'
  // formacion_curso o desconocido
  return days <= 1 ? 'masterclass' : 'taller_live'
}
