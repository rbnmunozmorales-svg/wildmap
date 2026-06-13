'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

/**
 * Server actions para los campos de "Estrategia de calentamiento":
 *   - calentamiento_transformation
 *   - calentamiento_why_now
 *
 * Estos campos antes vivían en `/mi-lanzamiento/evento` como
 * `event_transformation` y `event_why_attend` pero conceptualmente
 * pertenecen al calentamiento (alimentan los mensajes pre-evento y los
 * emails de captación, no la identidad del evento en sí).
 */

const schema = z.object({
  calentamiento_transformation: z
    .string()
    .max(2000, 'Máximo 2000 caracteres')
    .optional()
    .nullable(),
  calentamiento_why_now: z
    .string()
    .max(2000, 'Máximo 2000 caracteres')
    .optional()
    .nullable(),
})

export type CalentamientoStrategyInput = z.infer<typeof schema>

export async function saveCalentamientoStrategy(
  launchId: string,
  input: CalentamientoStrategyInput
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) throw new Error('No autenticado')

    const parsed = schema.parse(input)

    const { error } = await supabase
      .from('launches')
      .update({
        calentamiento_transformation:
          parsed.calentamiento_transformation?.trim() || null,
        calentamiento_why_now: parsed.calentamiento_why_now?.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', launchId)
      .eq('owner_id', user.id)

    if (error) throw error

    revalidatePath('/mi-lanzamiento/calentamiento')
    revalidatePath('/mi-lanzamiento/captacion')
    revalidatePath('/landing/captacion')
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
