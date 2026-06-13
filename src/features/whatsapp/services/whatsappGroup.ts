'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

/**
 * Configuración del grupo de WhatsApp del lanzamiento.
 *
 * La usuaria conecta su grupo/comunidad UNA vez al inicio del
 * calentamiento. Luego, cada mensaje del calendario tiene un botón
 * "Enviar al grupo" que abre WhatsApp Web pre-rellenado y la usuaria
 * sólo pega + envía.
 *
 * Notas técnicas de WhatsApp:
 *   - WhatsApp NO permite deeplink directo a un grupo concreto desde
 *     una URL (limitación de la app). Solo permite invitar a unirse
 *     vía chat.whatsapp.com/INVITE_CODE.
 *   - `wa.me/?text=...` abre la app/web con un selector de chat y el
 *     texto pre-rellenado en el campo de input. La usuaria elige el
 *     chat y le da a enviar.
 *   - Por eso guardamos un LABEL amigable del grupo ("Mi comunidad
 *     Diosas") y opcionalmente la URL de invitación al grupo (sirve
 *     como referencia visual para que la usuaria sepa dónde lo va a
 *     pegar; no abre el chat directamente).
 */

const groupSchema = z.object({
  whatsapp_group_label: z
    .string()
    .max(120, 'Máximo 120 caracteres')
    .optional()
    .nullable(),
  whatsapp_group_url: z
    .string()
    .url('URL no válida')
    .max(500)
    .optional()
    .nullable(),
})

export type WhatsAppGroupInput = z.infer<typeof groupSchema>

export interface WhatsAppGroupConfig {
  whatsapp_group_label: string | null
  whatsapp_group_url: string | null
}

export async function getWhatsAppGroupConfig(
  launchId: string
): Promise<WhatsAppGroupConfig> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('launches')
    .select('whatsapp_group_label, whatsapp_group_url')
    .eq('id', launchId)
    .maybeSingle()
  return {
    whatsapp_group_label: data?.whatsapp_group_label ?? null,
    whatsapp_group_url: data?.whatsapp_group_url ?? null,
  }
}

export async function saveWhatsAppGroupConfig(
  launchId: string,
  input: WhatsAppGroupInput
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) throw new Error('No autenticado')

    const parsed = groupSchema.parse(input)

    const { error } = await supabase
      .from('launches')
      .update({
        whatsapp_group_label:
          parsed.whatsapp_group_label?.trim() || null,
        whatsapp_group_url: parsed.whatsapp_group_url?.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', launchId)
      .eq('owner_id', user.id)
    if (error) throw error

    revalidatePath('/mi-lanzamiento/calentamiento')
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
