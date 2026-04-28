'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { generateCreatorImage } from '@/features/images/services/creatorImageGenerator'
import {
  mapSlideFunctionToScene,
  planSlideScene,
} from '@/features/images/types/scenes'

/**
 * Regenera la imagen image-to-image de UN slide concreto, ignorando el
 * caché de Storage. Pensado para el botón "Regenerar imagen" del panel
 * lateral del editor fullscreen de slides.
 *
 * Si el slide no es uno de los que reciben generación image-to-image
 * (ej. testimonio o slide informativo), devuelve `error: 'No aplicable'`.
 */
export async function regenerateSlideCreatorImage(
  slideId: string
): Promise<{ success: boolean; url?: string; error?: string; silent?: boolean }> {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return { success: false, error: 'No autenticado' }

    // 1. Cargar slide + deck + launch
    const { data: slide } = await supabase
      .from('slides')
      .select('id, deck_id, function_label, audience_text')
      .eq('id', slideId)
      .single()
    if (!slide) return { success: false, error: 'Slide no encontrado' }

    const { data: deck } = await supabase
      .from('slide_decks')
      .select('launch_id')
      .eq('id', slide.deck_id)
      .single()
    if (!deck) return { success: false, error: 'Deck no encontrado' }

    const { data: launch } = await supabase
      .from('launches')
      .select(
        'id, owner_id, creator_photo_close_url, creator_photo_medium_url, creator_photo_full_url'
      )
      .eq('id', deck.launch_id)
      .single()
    if (!launch || launch.owner_id !== user.id) {
      return { success: false, error: 'No autorizado' }
    }

    // 2. ¿Aplica este slide para image-to-image?
    const sceneKey = mapSlideFunctionToScene(slide.function_label as string)
    if (!sceneKey) {
      return {
        success: false,
        error:
          'Este slide no usa imagen-a-imagen del creador (testimonios y slides informativos generan imagen genérica).',
      }
    }

    // 3. Plan + generar (forceRegen = true → ignora caché de Storage)
    const params = planSlideScene(sceneKey, {
      launchId: launch.id,
      slideId: slide.id as string,
      creatorPhotoCloseUrl: launch.creator_photo_close_url ?? null,
      creatorPhotoMediumUrl: launch.creator_photo_medium_url ?? null,
      creatorPhotoFullUrl: launch.creator_photo_full_url ?? null,
      audienceText: (slide.audience_text as string | null) ?? undefined,
      functionLabel: slide.function_label as string,
    })
    params.forceRegen = true

    const r = await generateCreatorImage(params)
    if (!r.url) {
      // `silent: true` cuando es créditos/auth — el cliente no mostrará
      // mensaje al usuario, solo dejará el slide con placeholder gris.
      return {
        success: false,
        error: r.error ?? 'No se pudo generar',
        silent: r.silent === true,
      }
    }

    // 4. Persistir en BD
    const { error } = await supabase
      .from('slides')
      .update({ image_url: r.url, updated_at: new Date().toISOString() })
      .eq('id', slideId)
    if (error) return { success: false, error: 'update DB: ' + error.message }

    revalidatePath('/slides')
    return { success: true, url: r.url }
  } catch (e) {
    console.error('[regenerateSlideCreatorImage]', e)
    return { success: false, error: e instanceof Error ? e.message : String(e) }
  }
}
