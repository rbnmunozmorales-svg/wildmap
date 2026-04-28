'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

/** Genera un slug a partir de un texto (sin tildes, sin caracteres raros). */
function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
}

/** Encuentra un slug único intentando con sufijos -2, -3, ... */
async function findUniqueSlug(
  supabase: Awaited<ReturnType<typeof createClient>>,
  base: string,
  excludeLaunchId?: string
): Promise<string> {
  let candidate = base
  let counter = 1
  while (true) {
    const query = supabase.from('landings').select('id, launch_id').eq('slug', candidate)
    const { data } = await query
    const taken =
      data && data.length > 0 && !data.every((d) => d.launch_id === excludeLaunchId)
    if (!taken) return candidate
    counter++
    candidate = `${base}-${counter}`
  }
}

/**
 * Publica el landing del launch: asigna slug único si no tiene, marca status=PUBLISHED.
 * Si ya está publicado, simplemente actualiza el slug si se pasó uno nuevo válido.
 */
export async function publishLanding(
  launchId: string,
  desiredSlug?: string
): Promise<{ success: boolean; slug?: string; error?: string }> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('No autenticado')

    // Verificar ownership
    const { data: launch } = await supabase
      .from('launches')
      .select('id, name, event_name')
      .eq('id', launchId)
      .eq('owner_id', user.id)
      .maybeSingle()
    if (!launch) throw new Error('Lanzamiento no encontrado')

    // Verificar que existe landing y tiene contenido mínimo (V3, V2 o V1)
    const { data: landing } = await supabase
      .from('landings')
      .select('id, slug, hero, blocks_v2, blocks_v3')
      .eq('launch_id', launchId)
      .maybeSingle()
    if (!landing) {
      throw new Error(
        'Esta landing aún no se ha generado. Pulsa "Generar landing con IA" primero.'
      )
    }
    const hasBlocksV3 = Array.isArray(landing.blocks_v3) && landing.blocks_v3.length > 0
    const hasBlocksV2 = Array.isArray(landing.blocks_v2) && landing.blocks_v2.length > 0
    const hasV1Hero = landing.hero && Object.keys(landing.hero).length > 0
    if (!hasBlocksV3 && !hasBlocksV2 && !hasV1Hero) {
      throw new Error('La landing está vacía. Genera o añade bloques antes de publicar.')
    }

    // Calcular slug
    const baseSlug = slugify(desiredSlug ?? launch.event_name ?? launch.name ?? 'lanzamiento')
    if (!baseSlug) throw new Error('Slug inválido — usa letras y números.')

    const slug = await findUniqueSlug(supabase, baseSlug, launchId)

    const { error } = await supabase
      .from('landings')
      .update({
        slug,
        status: 'PUBLISHED',
        published_at: new Date().toISOString(),
      })
      .eq('launch_id', launchId)
    if (error) throw error

    revalidatePath('/landing')
    revalidatePath('/landing/captacion-v3')
    revalidatePath(`/${slug}`)
    revalidatePath(`/v3/${slug}`)
    return { success: true, slug }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : String(e) }
  }
}

/** Despublica: status = DRAFT, slug se mantiene por si se republica luego. */
export async function unpublishLanding(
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
      .from('landings')
      .update({ status: 'DRAFT' })
      .eq('launch_id', launchId)
    if (error) throw error

    revalidatePath('/landing')
    return { success: true }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : String(e) }
  }
}
