'use server'

import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { z } from 'zod'
import { getSupabaseAnonKey, getSupabaseUrl } from '@/lib/supabase/env'

type CookieToSet = { name: string; value: string; options?: CookieOptions }

/**
 * Cliente Supabase para acciones públicas (sin sesión).
 * Usa la anon/publishable key. Las RLS policies deciden qué puede hacer.
 */
async function createPublicClient() {
  return createServerClient(getSupabaseUrl(), getSupabaseAnonKey(), {
    cookies: {
      getAll() {
        return []
      },
      setAll(_cookiesToSet: CookieToSet[]) {
        // no-op
      },
    },
  })
}

const captureSchema = z.object({
  slug: z.string().min(1),
  full_name: z.string().min(2, 'Pon tu nombre completo'),
  email: z.string().email('Email inválido'),
  phone: z.string().optional(),
})

export type CaptureLeadInput = z.infer<typeof captureSchema>

/**
 * Captura pública desde el formulario de la landing.
 *
 * Llama al RPC SQL `capture_landing_lead` (SECURITY DEFINER) que de forma
 * atómica:
 *   1. Valida slug → landing PUBLISHED → launch.
 *   2. Asegura pipeline default + primera stage.
 *   3. Inserta el lead con source = 'landing-<slug>'.
 *   4. Registra activity 'form_submit' con info de la landing.
 *   5. Es idempotente — si el email ya existe para ese launch devuelve éxito
 *      silencioso (no se expone estado al visitante).
 *
 * ¿Por qué RPC en vez de inserts directos?
 * Anon tiene policy INSERT en `leads`, pero NO tiene policy SELECT, y la
 * cliente Supabase añade `.select()` implícitamente tras `.insert()` para
 * devolver la fila, lo que dispara 42501 RLS al leer. La RPC bypassa todo
 * eso porque corre en el contexto del owner de la función (postgres).
 */
export async function captureLead(
  input: CaptureLeadInput
): Promise<{ success: boolean; error?: string }> {
  try {
    const parsed = captureSchema.parse(input)
    const supabase = await createPublicClient()

    const { data, error } = await supabase.rpc('capture_landing_lead', {
      p_slug: parsed.slug,
      p_full_name: parsed.full_name,
      p_email: parsed.email,
      p_phone: parsed.phone ?? null,
    })

    if (error) {
      // Error de transporte/SQL no controlado — convertir a string seguro.
      const msg =
        (typeof error === 'object' && error !== null && 'message' in error
          ? String((error as { message: unknown }).message)
          : 'No pudimos registrar tus datos. Inténtalo de nuevo.')
      return { success: false, error: msg }
    }

    // El RPC devuelve { success, error?, lead_id?, duplicated? } como JSONB.
    const result = (data ?? {}) as {
      success?: boolean
      error?: string
      lead_id?: string
      duplicated?: boolean
    }
    if (result.success) return { success: true }
    return {
      success: false,
      error: result.error ?? 'No pudimos registrar tus datos.',
    }
  } catch (e) {
    // Importante: nunca devolver el error tal cual — los errores de Supabase
    // son objetos planos (no Error) y `String(obj)` produce '[object Object]'
    // que se ve directamente en el formulario público.
    if (e && typeof e === 'object' && 'issues' in e) {
      const issues = (e as { issues: Array<{ message: string }> }).issues
      return { success: false, error: issues[0]?.message ?? 'Datos inválidos' }
    }
    if (e instanceof Error) {
      return { success: false, error: e.message }
    }
    if (e && typeof e === 'object' && 'message' in e) {
      return { success: false, error: String((e as { message: unknown }).message) }
    }
    return { success: false, error: 'No pudimos registrar tus datos. Inténtalo de nuevo.' }
  }
}
