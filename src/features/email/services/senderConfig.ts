'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import type { EmailSenderConfig } from '../types'

// ─── Lectura ────────────────────────────────────────────────────────────────

/** Devuelve la config del remitente para el launch activo del usuario. */
export async function getEmailSenderConfig(): Promise<EmailSenderConfig | null> {
  const launch = await getActiveLaunchServer()
  if (!launch) return null
  return getEmailSenderConfigByLaunch(launch.id)
}

/** Lectura directa por launch_id (usada también por emailSender). */
export async function getEmailSenderConfigByLaunch(
  launchId: string
): Promise<EmailSenderConfig | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('email_sender_configs')
    .select('*')
    .eq('launch_id', launchId)
    .maybeSingle()
  if (error || !data) return null
  return data as EmailSenderConfig
}

// ─── Escritura ───────────────────────────────────────────────────────────────

const upsertSchema = z.object({
  sender_name: z.string().min(1, 'El nombre es obligatorio'),
  sender_email: z.string().email('Email inválido'),
  reply_to: z.string().email('Reply-to inválido').optional().or(z.literal('')),
  provider: z.enum(['platform', 'resend']),
  resend_api_key: z.string().optional(),
})

export async function upsertEmailSenderConfig(
  input: z.infer<typeof upsertSchema>
): Promise<{ success: boolean; error?: string }> {
  try {
    const parsed = upsertSchema.parse(input)
    const launch = await getActiveLaunchServer()
    if (!launch) return { success: false, error: 'Sin lanzamiento activo' }

    const supabase = await createClient()
    const row = {
      launch_id: launch.id,
      sender_name: parsed.sender_name,
      sender_email: parsed.sender_email,
      reply_to: parsed.reply_to || null,
      provider: parsed.provider,
      resend_api_key: parsed.provider === 'resend' ? (parsed.resend_api_key ?? null) : null,
      // Si cambian algún campo, reseteamos el verified para que vuelvan a probar
      verified: false,
      verified_at: null,
    }

    const { error } = await supabase
      .from('email_sender_configs')
      .upsert(row, { onConflict: 'launch_id' })
    if (error) throw error

    revalidatePath('/email/configuracion')
    return { success: true }
  } catch (e) {
    if (e instanceof z.ZodError) {
      return { success: false, error: e.issues[0]?.message ?? 'Datos inválidos' }
    }
    return { success: false, error: e instanceof Error ? e.message : 'Error al guardar' }
  }
}

// ─── Test email ──────────────────────────────────────────────────────────────

const testEmailSchema = z.object({
  to: z.string().email('Email de destino inválido'),
})

export async function sendTestEmail(
  input: z.infer<typeof testEmailSchema>
): Promise<{ success: boolean; error?: string }> {
  try {
    const { to } = testEmailSchema.parse(input)
    const launch = await getActiveLaunchServer()
    if (!launch) return { success: false, error: 'Sin lanzamiento activo' }

    const config = await getEmailSenderConfigByLaunch(launch.id)

    const apiKey =
      config?.provider === 'resend' && config.resend_api_key
        ? config.resend_api_key
        : process.env.RESEND_API_KEY
    if (!apiKey) return { success: false, error: 'RESEND_API_KEY no configurada' }

    const fromName = config?.sender_name ?? process.env.RESEND_FROM_NAME ?? 'Emprendimiento Salvaje'
    const fromEmail = config?.sender_email ?? process.env.RESEND_FROM_EMAIL ?? 'rubenm@emprendimientosalvaje.com'

    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: `${fromName} <${fromEmail}>`,
        to,
        reply_to: config?.reply_to ?? undefined,
        subject: `✅ Prueba de envío — ${fromName}`,
        html: `<p>Este es un email de prueba enviado desde <strong>${launch.name ?? 'tu lanzamiento'}</strong>.</p>
<p>Si ves este mensaje, la configuración de remitente está correcta.</p>
<p style="color:#999;font-size:12px;margin-top:24px;">Remitente: ${fromName} &lt;${fromEmail}&gt;</p>`,
      }),
    })

    const json = (await resp.json().catch(() => ({}))) as { id?: string; message?: string }
    if (!resp.ok) {
      return { success: false, error: json.message ?? `Resend error ${resp.status}` }
    }

    // Marcar como verificado
    const supabase = await createClient()
    await supabase
      .from('email_sender_configs')
      .update({ verified: true, verified_at: new Date().toISOString() })
      .eq('launch_id', launch.id)

    revalidatePath('/email/configuracion')
    return { success: true }
  } catch (e) {
    if (e instanceof z.ZodError) {
      return { success: false, error: e.issues[0]?.message ?? 'Email inválido' }
    }
    return { success: false, error: e instanceof Error ? e.message : 'Error al enviar prueba' }
  }
}
