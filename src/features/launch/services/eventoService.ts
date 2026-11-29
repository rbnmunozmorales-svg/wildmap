'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import type { EventFormat, EventModule } from '@/types/database'
import type { LaunchContext } from '@/features/ai/types'
import type { LanzadorAnswers, IkigaiAnswers } from '@/features/onboarding/types'
import {
  generateEventoDraft,
  type EventoDraft,
} from '../prompts/eventoDraft'

const FORMATS: [EventFormat, ...EventFormat[]] = [
  'taller_live',
  'masterclass',
  'reto',
  'webinar',
  'workshop',
  'sesion_live',
]

const moduleSchema = z.object({
  day: z.coerce.number().int().min(1).max(30),
  title: z.string().min(2, 'Título del módulo muy corto'),
  description: z.string().optional().default(''),
})

// Decisión de producto jun 2026: solo eventos online.
const MODALITIES = ['online'] as const

const eventoSchema = z.object({
  // Opcionales: el nombre y la promesa los escriben las cinco
  // respuestas, no este formulario. Si no llegan, no se tocan, y así
  // guardar la fecha no borra lo que él acaba de escribir arriba.
  event_name: z.string().min(2, 'Nombre del evento muy corto').optional(),
  event_promise: z
    .string()
    .min(10, 'La promesa necesita al menos 10 caracteres')
    .optional(),
  event_date: z.string().nullable().optional(),
  // Solo 1, 2 o 3 días — la metodología "El Método" cubre exactamente
  // esas duraciones. Más días romperían la estructura psicológica.
  event_duration_days: z.coerce
    .number()
    .int()
    .refine((n) => n === 1 || n === 2 || n === 3, {
      message: 'La duración debe ser 1, 2 o 3 días',
    }),
  /** @deprecated mantenido por compat — se acepta pero ya no se UI. */
  event_format: z.enum(FORMATS).nullable().optional(),
  /** @deprecated migrado a calentamiento_transformation. */
  event_transformation: z.string().optional(),
  // Sin `.default([])`: si el formulario no los manda, se conservan
  // los que hubiera. Un default vacío BORRA lo que ya estaba.
  event_takeaways: z.array(z.string().min(2)).optional(),
  /** @deprecated migrado a calentamiento_why_now. */
  event_why_attend: z.string().optional(),
  event_modules: z.array(moduleSchema).optional().default([]),
  // Logística — escritos por el onboarding compartido y editables aquí.
  event_time: z.string().nullable().optional(),
  event_modality: z.enum(MODALITIES).nullable().optional(),
  event_seats: z.coerce.number().int().positive().nullable().optional(),
  cart_open_days: z.coerce
    .number()
    .int()
    .min(1)
    .max(30)
    .nullable()
    .optional(),
  price_final: z.coerce.number().nonnegative().nullable().optional(),
  price_early_bird: z.coerce.number().nonnegative().nullable().optional(),
})

export type EventoInput = z.infer<typeof eventoSchema>

export async function saveEvento(
  launchId: string,
  input: EventoInput
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('No autenticado')

    const parsed = eventoSchema.parse(input)

    const cleanedTakeaways = (parsed.event_takeaways ?? [])
      .map((s) => s.trim())
      .filter(Boolean)

    const cleanedModules: EventModule[] = parsed.event_modules
      .filter((m) => m.title.trim().length > 0)
      .map((m) => ({
        day: m.day,
        title: m.title.trim(),
        description: m.description.trim(),
      }))

    // Update incremental: solo escribimos los campos que el form actual
    // gestiona. event_transformation/event_why_attend ya no se tocan
    // desde aquí (viven en calentamiento).
    const update: Record<string, unknown> = {
      event_date: parsed.event_date || null,
      event_duration_days: parsed.event_duration_days,
      event_modules: cleanedModules,
      event_time: parsed.event_time ?? null,
      event_modality: parsed.event_modality ?? null,
      updated_at: new Date().toISOString(),
    }
    for (const c of ['event_seats', 'cart_open_days', 'price_final'] as const) {
      if (parsed[c] !== undefined) update[c] = parsed[c]
    }
    if (parsed.event_takeaways !== undefined) {
      update.event_takeaways = cleanedTakeaways
    }
    if (parsed.price_early_bird !== undefined) {
      update.price_early_bird = parsed.price_early_bird
    }
    if (parsed.event_name !== undefined) update.event_name = parsed.event_name
    if (parsed.event_promise !== undefined) {
      update.event_promise = parsed.event_promise
    }

    const { error } = await supabase
      .from('launches')
      .update(update)
      .eq('id', launchId)
      .eq('owner_id', user.id)

    if (error) throw error

    revalidatePath('/mi-lanzamiento/evento')
    revalidatePath('/landing/captacion')
    revalidatePath('/landing')
    revalidatePath('/camino')
    return { success: true }
  } catch (e) {
    if (e && typeof e === 'object' && 'issues' in e) {
      const issues = (e as { issues: Array<{ message: string }> }).issues
      return { success: false, error: issues[0]?.message ?? 'Datos inválidos' }
    }
    return {
      success: false,
      error: e instanceof Error ? e.message : 'Error al guardar',
    }
  }
}

const draftInputSchema = z.object({
  event_name: z.string().min(2, 'Pon primero el nombre del evento'),
  event_format: z.enum(FORMATS).nullable().optional(),
  event_duration_days: z.coerce.number().int().min(1).max(14),
})

/**
 * Genera con IA el contenido del evento (promesa, transformación, takeaways,
 * por qué venir, módulos por día) basándose en el nombre + formato + duración
 * que el usuario tenga ya escritos + el avatar/ADN del lanzamiento.
 *
 * NO guarda nada en BD: devuelve el draft al cliente para que el usuario
 * revise y pulse "Guardar" si le gusta.
 */
export async function generateEventoDraftAction(
  launchId: string,
  partial: z.input<typeof draftInputSchema>
): Promise<{ success: boolean; draft?: EventoDraft; error?: string }> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('No autenticado')

    const parsed = draftInputSchema.parse(partial)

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

    const ctx: LaunchContext = {
      profile_type: launch.profile_type,
      nombre_proyecto: launch.name,
      tono: 'cercano_divertido',
    }

    if (onboarding?.profile_type === 'lanzador') {
      const l = onboarding.answers as Partial<LanzadorAnswers>
      ctx.para_quien = l.para_quien
      ctx.avatar_breve = l.para_quien
      ctx.proposito = l.proposito
      ctx.valores = l.valores
      ctx.enemigo_comun = l.enemigo_comun
      ctx.factor_x = l.factor_x
      ctx.tono = l.tono ?? ctx.tono
    } else if (onboarding?.profile_type === 'sonador') {
      const i = onboarding.answers as Partial<IkigaiAnswers>
      ctx.avatar_breve = i.mision_yo_pasado
      ctx.ikigai_summary = Object.values(i).filter(Boolean).join(' | ')
    }

    const draft = await generateEventoDraft(ctx, {
      event_name: parsed.event_name,
      event_format: parsed.event_format ?? null,
      event_duration_days: parsed.event_duration_days,
    })

    return { success: true, draft }
  } catch (e) {
    if (e && typeof e === 'object' && 'issues' in e) {
      const issues = (e as { issues: Array<{ message: string }> }).issues
      return { success: false, error: issues[0]?.message ?? 'Datos inválidos' }
    }
    return {
      success: false,
      error: e instanceof Error ? e.message : String(e),
    }
  }
}
