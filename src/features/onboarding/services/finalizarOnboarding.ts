'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

const finalizarSchema = z.object({
  // Producto (bloque 1) — para Soñador suele venir prefilled de la propuesta
  product_tipo: z.enum([
    'formacion_curso',
    'masterclass_taller',
    'membresia_suscripcion',
    'mentoria_consultoria',
    'descargable',
    'programa_resultados',
    'comunidad_privada',
    // V6 (2026-05-02): 2 tipos nuevos visibles en UI
    'curso_grabado',
    'lead_magnet',
  ]),
  product_nombre: z.string().min(2),
  product_resultado_prometido: z.string().min(10),
  product_para_quien: z.string().min(10),
  product_que_incluye: z.string().min(10),

  // Marca colores (bloque 2)
  color_primario: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  color_secundario: z.string().regex(/^#[0-9A-Fa-f]{6}$/),

  // Logo (bloque 3) — URL ya subida (manual o IA)
  logo_url: z.string().url().optional().nullable(),

  // Fotos creador (bloque 4) — opcionales
  creator_photo_close_url: z.string().url().optional().nullable(),
  creator_photo_medium_url: z.string().url().optional().nullable(),
  creator_photo_full_url: z.string().url().optional().nullable(),

  // Evento (bloque 5)
  event_name: z.string().min(2),
  event_promise: z.string().min(10),
  event_date: z.string().optional().nullable(), // YYYY-MM-DD
  event_time: z.string().optional().nullable(), // HH:mm
  event_duration_days: z.number().int().min(1).max(14),
  event_modality: z.enum(['presencial', 'online', 'hibrido']),
  event_seats: z.number().int().positive().optional().nullable(),
  cart_open_days: z.number().int().min(1).max(30),
  price_final: z.number().nonnegative().optional().nullable(),
  price_early_bird: z.number().nonnegative().optional().nullable(),

  // Slides template legacy (bloque 6) — se mantiene por compat con el
  // schema antiguo. La selección VISIBLE en UI ahora es theme_id.
  slide_template: z.enum([
    'minimalist_light',
    'dark_accent',
    'corporate',
    'modern_geometric',
    'warm_textured',
    'bold_impact',
  ]),
  /** V6 — Tema visual del nuevo sistema (Elegante Cálido, Dark Luxury…). */
  theme_id: z
    .enum([
      'elegante_calido',
      'dark_luxury',
      'natural_sereno',
      'minimal_ethereal',
      'bold_pop',
      'corporativo_suave',
    ])
    .optional(),

  // Tono (bloque 7)
  tono: z.enum([
    'cercano_divertido',
    'profesional_directo',
    'inspirador_motivador',
    'mistico',
    'agresivo',
  ]),
  tipografia: z.string().default('Inter'),
})

export type FinalizarOnboardingInput = z.infer<typeof finalizarSchema>

export async function finalizarOnboarding(
  launchId: string,
  raw: FinalizarOnboardingInput
): Promise<void> {
  const parsed = finalizarSchema.parse(raw)

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('No autenticado')

  const { data: launch } = await supabase
    .from('launches')
    .select('id, owner_id')
    .eq('id', launchId)
    .single()
  if (!launch || launch.owner_id !== user.id) throw new Error('No autorizado')

  const eventDateISO = parsed.event_date
    ? new Date(`${parsed.event_date}T${parsed.event_time ?? '10:00'}:00`).toISOString()
    : null

  // 1. Update launch con datos finales
  await supabase
    .from('launches')
    .update({
      name: parsed.product_nombre,
      event_name: parsed.event_name,
      event_promise: parsed.event_promise,
      event_date: eventDateISO,
      event_time: parsed.event_time ?? null,
      event_duration_days: parsed.event_duration_days,
      event_modality: parsed.event_modality,
      event_seats: parsed.event_seats ?? null,
      cart_open_days: parsed.cart_open_days,
      price_final: parsed.price_final ?? null,
      price_early_bird: parsed.price_early_bird ?? null,
      slide_template: parsed.slide_template,
      theme_id: parsed.theme_id ?? null,
      creator_photo_close_url: parsed.creator_photo_close_url ?? null,
      creator_photo_medium_url: parsed.creator_photo_medium_url ?? null,
      creator_photo_full_url: parsed.creator_photo_full_url ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', launchId)

  // 2. Upsert product
  const productPayload = {
    launch_id: launchId,
    tipo: parsed.product_tipo,
    nombre: parsed.product_nombre,
    resultado_prometido: parsed.product_resultado_prometido,
    para_quien: parsed.product_para_quien,
    que_incluye: parsed.product_que_incluye,
    precio_final: parsed.price_final ?? null,
    precio_early_bird: parsed.price_early_bird ?? null,
  }
  const { data: existingProduct } = await supabase
    .from('products')
    .select('id')
    .eq('launch_id', launchId)
    .maybeSingle()
  if (existingProduct) {
    await supabase.from('products').update(productPayload).eq('id', existingProduct.id)
  } else {
    await supabase.from('products').insert(productPayload)
  }

  // 3. Upsert brand_identity
  const { data: existingBrand } = await supabase
    .from('brand_identity')
    .select('id, logo_url')
    .eq('launch_id', launchId)
    .maybeSingle()

  const brandPayload = {
    launch_id: launchId,
    colors: { primary: parsed.color_primario, secondary: parsed.color_secundario },
    fonts: { primary: parsed.tipografia },
    tone: parsed.tono,
    // Solo sobrescribir logo_url si vino uno nuevo en este submit
    ...(parsed.logo_url ? { logo_url: parsed.logo_url } : {}),
    updated_at: new Date().toISOString(),
  }
  if (existingBrand) {
    await supabase.from('brand_identity').update(brandPayload).eq('id', existingBrand.id)
  } else {
    await supabase.from('brand_identity').insert(brandPayload)
  }

  // 4. Marcar profile como onboarded (si no lo estaba)
  const { data: profile } = await supabase
    .from('profiles')
    .select('onboarded_at')
    .eq('id', user.id)
    .single()
  if (!profile?.onboarded_at) {
    await supabase
      .from('profiles')
      .update({ onboarded_at: new Date().toISOString() })
      .eq('id', user.id)
  }

  revalidatePath('/', 'layout')
  redirect(`/onboarding/generando/${launchId}`)
}
