'use server'

import { createClient } from '@/lib/supabase/server'
import { generateCreatorImage } from '@/features/images/services/creatorImageGenerator'
import { planLandingScenes } from '@/features/images/types/scenes'

export interface SeedCreatorImagesResult {
  success: boolean
  hero_url: string | null
  sobre_mi_url: string | null
  cta_intermedio_url: string | null
  /** True si todo fue text-to-image porque el creador no subió fotos. */
  fallbackToGeneric: boolean
  /**
   * True si los 3 fallos son por créditos/auth de OpenRouter. El caller
   * lo trata como categoría OK silenciosa para no asustar al usuario.
   */
  silent?: boolean
  error?: string
}

/**
 * Tras generar el contenido de la landing de captación con IA, esta función
 * crea 3 imágenes contextuales del creador (hero, sobre_mí, cta_intermedio)
 * usando flux-kontext-pro image-to-image. Las URLs resultantes se mergean
 * dentro del JSON de la landing en sus respectivas claves:
 *   · `landings.hero.imagen_url`
 *   · `landings.sobre_mi.foto_url`
 *   · `landings.cta_intermedio.imagen_url`
 *
 * Si el creador NO subió fotos en el onboarding, el helper interno usa
 * text-to-image puro con persona genérica — el usuario sigue obteniendo
 * imágenes, solo que no son de él. Ver `creatorImageGenerator.ts`.
 *
 * Las 3 imágenes se generan EN PARALELO con Promise.allSettled — si una
 * falla, las otras siguen y la landing queda con las que sí salieron.
 */
export async function seedCreatorImagesIntoLanding(
  launchId: string
): Promise<SeedCreatorImagesResult> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return {
        success: false,
        hero_url: null,
        sobre_mi_url: null,
        cta_intermedio_url: null,
        fallbackToGeneric: false,
        error: 'No autenticado',
      }
    }

    const { data: launch } = await supabase
      .from('launches')
      .select(
        'id, owner_id, creator_photo_close_url, creator_photo_medium_url, creator_photo_full_url'
      )
      .eq('id', launchId)
      .single()
    if (!launch || launch.owner_id !== user.id) {
      return {
        success: false,
        hero_url: null,
        sobre_mi_url: null,
        cta_intermedio_url: null,
        fallbackToGeneric: false,
        error: 'Lanzamiento no encontrado',
      }
    }

    const { data: brand } = await supabase
      .from('brand_identity')
      .select('colors')
      .eq('launch_id', launchId)
      .maybeSingle()
    const brandColor =
      ((brand?.colors as Record<string, string> | null)?.primary as string) ??
      '#2A5757'

    const scenes = planLandingScenes({
      launchId,
      creatorPhotoCloseUrl: launch.creator_photo_close_url ?? null,
      creatorPhotoMediumUrl: launch.creator_photo_medium_url ?? null,
      creatorPhotoFullUrl: launch.creator_photo_full_url ?? null,
      brandColor,
    })

    console.log(
      `[seedCreatorImagesIntoLanding] ▶ launch=${launchId} creator_photo=${
        launch.creator_photo_medium_url ? 'sí' : 'no'
      }`
    )

    const [heroR, sobreR, ctaR] = await Promise.allSettled([
      generateCreatorImage(scenes.hero),
      generateCreatorImage(scenes.sobre_mi),
      generateCreatorImage(scenes.cta_intermedio),
    ])

    const heroUrl =
      heroR.status === 'fulfilled' ? heroR.value.url : null
    const sobreUrl =
      sobreR.status === 'fulfilled' ? sobreR.value.url : null
    const ctaUrl =
      ctaR.status === 'fulfilled' ? ctaR.value.url : null

    const fallbackToGeneric =
      [heroR, sobreR, ctaR].every(
        (r) => r.status === 'fulfilled' && r.value.fallbackToGeneric
      )

    // Si los 3 fallaron por créditos/auth (silent), propagamos silent: true.
    // El UI lo trata como "no aplicable" en lugar de mostrar error rojo.
    const allSilent = [heroR, sobreR, ctaR].every(
      (r) =>
        r.status === 'fulfilled' &&
        r.value.url == null &&
        r.value.silent === true
    )

    // Mergear las URLs en el JSON viejo de landings (campos hero/sobre_mi/
    // cta_intermedio). Esto sirve aunque blocks_v3 no exista todavía — el
    // converter inyectará los campos al cargar la landing en el editor.
    const { data: landing } = await supabase
      .from('landings')
      .select('hero, sobre_mi, cta_intermedio')
      .eq('launch_id', launchId)
      .maybeSingle()

    const hero = (landing?.hero ?? {}) as Record<string, unknown>
    const sobreMi = (landing?.sobre_mi ?? {}) as Record<string, unknown>
    const ctaInter = (landing?.cta_intermedio ?? {}) as Record<string, unknown>

    const updatePayload: Record<string, unknown> = {}
    if (heroUrl) updatePayload.hero = { ...hero, imagen_url: heroUrl }
    if (sobreUrl) updatePayload.sobre_mi = { ...sobreMi, foto_url: sobreUrl }
    if (ctaUrl)
      updatePayload.cta_intermedio = { ...ctaInter, imagen_url: ctaUrl }

    if (Object.keys(updatePayload).length > 0) {
      await supabase.from('landings').update(updatePayload).eq('launch_id', launchId)
    }

    // Si la landing ya tiene blocks_v3 generado, parchear ahí también para
    // que el editor V3 muestre las imágenes sin tener que regenerar el deck.
    await patchBlocksV3WithCreatorImages(launchId, {
      heroUrl,
      sobreUrl,
      ctaUrl,
    })

    const ok =
      [heroUrl, sobreUrl, ctaUrl].filter(Boolean).length > 0
    console.log(
      `[seedCreatorImagesIntoLanding] ✓ hero=${!!heroUrl} sobre=${!!sobreUrl} cta=${!!ctaUrl}`
    )

    return {
      success: ok,
      hero_url: heroUrl,
      sobre_mi_url: sobreUrl,
      cta_intermedio_url: ctaUrl,
      fallbackToGeneric,
      silent: allSilent,
    }
  } catch (e) {
    console.error('[seedCreatorImagesIntoLanding] excepción', e)
    return {
      success: false,
      hero_url: null,
      sobre_mi_url: null,
      cta_intermedio_url: null,
      fallbackToGeneric: false,
      error: e instanceof Error ? e.message : String(e),
    }
  }
}

/**
 * Si `landings.blocks_v3` ya existe (caso del editor V3), parchea los
 * MethodBlocks `hero_captacion`, `sobre_mi` y `cta_intermedio` con las
 * URLs de imágenes del creador. Idempotente — si no hay blocks_v3 hace nada.
 */
async function patchBlocksV3WithCreatorImages(
  launchId: string,
  urls: { heroUrl: string | null; sobreUrl: string | null; ctaUrl: string | null }
) {
  const supabase = await createClient()
  const { data: landing } = await supabase
    .from('landings')
    .select('blocks_v3, blocks_v2')
    .eq('launch_id', launchId)
    .maybeSingle()
  if (!landing) return

  // Patch en blocks_v3
  if (Array.isArray(landing.blocks_v3) && landing.blocks_v3.length > 0) {
    const patched = (landing.blocks_v3 as unknown[]).map((node) =>
      patchNodeIfMethodBlock(node, urls)
    )
    await supabase
      .from('landings')
      .update({ blocks_v3: patched })
      .eq('launch_id', launchId)
  }

  // Patch en blocks_v2
  if (Array.isArray(landing.blocks_v2) && landing.blocks_v2.length > 0) {
    const patched = (landing.blocks_v2 as unknown[]).map((b) =>
      patchV2BlockIfRelevant(b, urls)
    )
    await supabase
      .from('landings')
      .update({ blocks_v2: patched })
      .eq('launch_id', launchId)
  }
}

function patchNodeIfMethodBlock(
  node: unknown,
  urls: { heroUrl: string | null; sobreUrl: string | null; ctaUrl: string | null }
): unknown {
  if (!node || typeof node !== 'object') return node
  const n = node as Record<string, unknown>
  if (n.type !== 'method_block') return node
  const block = n.block as { type?: string; data?: Record<string, unknown> } | undefined
  if (!block || !block.type) return node
  const patched = patchV2BlockIfRelevant(block, urls)
  return { ...n, block: patched }
}

function patchV2BlockIfRelevant(
  block: unknown,
  urls: { heroUrl: string | null; sobreUrl: string | null; ctaUrl: string | null }
): unknown {
  if (!block || typeof block !== 'object') return block
  const b = block as { type?: string; data?: Record<string, unknown> }
  if (!b.type || !b.data) return block
  if (b.type === 'hero_captacion' && urls.heroUrl) {
    return { ...b, data: { ...b.data, imagen_url: urls.heroUrl } }
  }
  if (b.type === 'sobre_mi' && urls.sobreUrl) {
    return { ...b, data: { ...b.data, foto_url: urls.sobreUrl } }
  }
  if (b.type === 'cta_intermedio' && urls.ctaUrl) {
    return { ...b, data: { ...b.data, imagen_url: urls.ctaUrl } }
  }
  return block
}
