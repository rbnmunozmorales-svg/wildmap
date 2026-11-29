'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type { LaunchContext } from '@/features/ai/types'
import type { LanzadorAnswers, IkigaiAnswers } from '@/features/onboarding/types'
import {
  generateHooks,
  type HookPack,
  type Hook,
} from '../prompts/hookMaster'
import { buildReel, INTENCIONES, type Reel } from '../prompts/reelArchitect'
import {
  generateMetaAdSet,
  type PostAd,
  type MetaAdSet,
} from '../prompts/postAdsArchitect'
import {
  buildContentCalendar,
  type ContentCalendar,
} from '../prompts/contentCalendarStrategist'
import {
  buildCarouselPack,
  type CarouselPack,
} from '../prompts/carouselArchitect'
import { generateCreatorImage } from '@/features/images/services/creatorImageGenerator'

/**
 * Para cada post ad con image_scene_en relleno dispara el generador
 * image-to-image con la foto del creador como referencia. Las
 * generaciones corren en paralelo y nunca tiran — si una falla, ese
 * post se queda con image_url = null y se muestra solo el brief.
 */
async function attachPostImages(
  launchId: string,
  posts: PostAd[],
  creatorPhotoUrl: string | null,
  brandColor?: string
): Promise<PostAd[]> {
  const results = await Promise.all(
    posts.map(async (p, i): Promise<PostAd> => {
      if (!p.image_scene_en) return p
      try {
        const res = await generateCreatorImage({
          launchId,
          slug: `post-ad-${i}-${Date.now()}`,
          creatorPhotoUrl,
          scene: p.image_scene_en,
          style: 'professional',
          brandColor,
          aspectRatio: '1:1',
        })
        return { ...p, image_url: res.url ?? null }
      } catch (e) {
        console.warn(`[attachPostImages] post ${i} failed`, e)
        return { ...p, image_url: null }
      }
    })
  )
  return results
}

export interface CaptacionV2Content {
  hooks_pack: HookPack | null
  reels: Reel[]
  meta_ads: MetaAdSet | null
  carousels: CarouselPack | null
  calendar: ContentCalendar | null
  generated_at: string | null
  last_block_regenerated: string | null
}

const EMPTY_CONTENT: CaptacionV2Content = {
  hooks_pack: null,
  reels: [],
  meta_ads: null,
  carousels: null,
  calendar: null,
  generated_at: null,
  last_block_regenerated: null,
}

interface LaunchVisualExtras {
  creatorPhotoUrl: string | null
  brandColor?: string
}

async function loadLaunchVisualExtras(
  launchId: string
): Promise<LaunchVisualExtras> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('launches')
    .select(
      'creator_photo_close_url, creator_photo_medium_url, creator_photo_full_url'
    )
    .eq('id', launchId)
    .maybeSingle()
  const creatorPhotoUrl =
    data?.creator_photo_close_url ??
    data?.creator_photo_medium_url ??
    data?.creator_photo_full_url ??
    null
  return { creatorPhotoUrl }
}

async function loadLaunchContext(launchId: string): Promise<LaunchContext> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('No autenticado')

  const { data: launch } = await supabase
    .from('launches')
    .select('*')
    .eq('id', launchId)
    .eq('owner_id', user.id)
    .single()
  if (!launch) throw new Error('Lanzamiento no encontrado')

  // Su marca interna, que manda sobre el tono de todo lo que se genere.
  const { data: marca } = await supabase
    .from('brand_identity')
    .select('interna')
    .eq('launch_id', launchId)
    .maybeSingle()
  const interna = (marca?.interna ?? {}) as Record<string, string>

  const { data: onboarding } = await supabase
    .from('onboarding_answers')
    .select('profile_type, answers')
    .eq('launch_id', launchId)
    .maybeSingle()

  const base: LaunchContext = {
    profile_type: launch.profile_type,
    nombre_proyecto: launch.name,
    event_name: launch.event_name ?? undefined,
    event_promise: launch.event_promise ?? undefined,
    event_duration_days: launch.event_duration_days ?? undefined,
    event_date: launch.event_date ?? undefined,
    precio_final: launch.price_final ?? undefined,
    tono: 'cercano_divertido',
    marca_mensaje: interna.mensaje?.trim() || undefined,
    marca_enemigo: interna.enemigo?.trim() || undefined,
    marca_factor_x: interna.factor_x?.trim() || undefined,
    marca_percepcion: interna.percepcion?.trim() || undefined,
    marca_valores: interna.valores?.trim() || undefined,
    marca_vision: interna.vision?.trim() || undefined,
  }

  if (!onboarding) return base

  if (onboarding.profile_type === 'lanzador') {
    const l = onboarding.answers as Partial<LanzadorAnswers>
    return {
      ...base,
      producto_tipo: l.tipo_producto,
      producto_nombre: l.product_name,
      resultado_prometido: l.resultado_prometido ?? '',
      para_quien: l.para_quien ?? '',
      que_incluye: l.que_incluye ?? '',
      tono: l.tono ?? base.tono,
      proposito: l.proposito,
      valores: l.valores,
      enemigo_comun: l.enemigo_comun,
      factor_x: l.factor_x,
      nicho: l.para_quien ?? '',
      avatar_breve: l.para_quien ?? '',
    }
  }

  const i = onboarding.answers as Partial<IkigaiAnswers>
  return {
    ...base,
    nicho: i.habilidad_piden_ayuda ?? '',
    avatar_breve: i.mision_yo_pasado ?? '',
    resultado_prometido: i.mercado_resultado_30_90 ?? '',
    ikigai_summary: Object.values(i).filter(Boolean).join(' | '),
  }
}

async function readContent(
  launchId: string
): Promise<CaptacionV2Content> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('captacion_v2')
    .select(
      'hooks_pack, reels, meta_ads, carousels, calendar, generated_at, last_block_regenerated'
    )
    .eq('launch_id', launchId)
    .maybeSingle()
  if (!data) return { ...EMPTY_CONTENT }
  return {
    hooks_pack: (data.hooks_pack as HookPack) ?? null,
    reels: (data.reels as Reel[]) ?? [],
    meta_ads: (data.meta_ads as MetaAdSet) ?? null,
    carousels: (data.carousels as CarouselPack) ?? null,
    calendar: (data.calendar as ContentCalendar) ?? null,
    generated_at: data.generated_at ?? null,
    last_block_regenerated: data.last_block_regenerated ?? null,
  }
}

async function upsertContent(
  launchId: string,
  patch: Partial<CaptacionV2Content>,
  lastBlock?: string
): Promise<void> {
  const supabase = await createClient()
  await supabase.from('captacion_v2').upsert(
    {
      launch_id: launchId,
      ...patch,
      last_block_regenerated: lastBlock ?? null,
      generated_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'launch_id' }
  )
}

/**
 * Genera por primera vez la captación COMPLETA en paralelo.
 *
 * Flujo:
 *   1. Hooks pack (10 hooks variados).
 *   2. Meta Ads set (3 reels + 3 posts).
 *   3. Calendario.
 *   4. Reels orgánicos (5 a partir del hooks pack).
 *   5. Carruseles (3 a partir del hooks pack).
 *   6. Imágenes reales de los post-ads.
 */
/**
 * SOLO LEER. No genera nada.
 *
 * La usa la pantalla al abrirse. Si falta algo, devuelve que no hay y
 * la pantalla lo dice, en vez de ponerse a generar y morir por tiempo.
 */
export async function soloLeerCaptacionV2(
  launchId: string
): Promise<{ success: boolean; content?: CaptacionV2Content; error?: string }> {
  try {
    const existing = await readContent(launchId)
    const completo =
      existing.hooks_pack &&
      existing.reels.length > 0 &&
      existing.meta_ads &&
      existing.carousels &&
      existing.calendar
    if (completo) return { success: true, content: existing }
    return { success: false, error: 'Todavía no hay captación generada' }
  } catch (e) {
    return {
      success: false,
      error: e instanceof Error ? e.message : 'No se pudo leer la captación',
    }
  }
}

export async function loadOrGenerateCaptacionV2(
  launchId: string
): Promise<{ success: boolean; content?: CaptacionV2Content; error?: string }> {
  try {
    const existing = await readContent(launchId)
    if (
      existing.hooks_pack &&
      existing.reels.length > 0 &&
      existing.meta_ads &&
      existing.carousels &&
      existing.calendar
    ) {
      return { success: true, content: existing }
    }

    const ctx = await loadLaunchContext(launchId)

    // Paso 1 — hooks + calendar + ads + visuales en paralelo.
    const [hooksPack, calendar, adsSet, visualExtras] = await Promise.all([
      generateHooks({ ctx, count: 10 }),
      buildContentCalendar({ ctx, totalDays: 14 }),
      generateMetaAdSet({ ctx }),
      loadLaunchVisualExtras(launchId),
    ])

    // Paso 2 — el calendario marca exactamente cuántas piezas y de qué tipo
    // se generan. Cada día tipo "reel" del calendario corresponde, en el
    // mismo orden, a un Reel del array final. Igual para los carruseles.
    const reelDays = calendar.days.filter((d) => d.format === 'reel')
    const carouselDays = calendar.days.filter((d) => d.format === 'carrusel')

    // Asigna un hook a cada día tipo reel — rotamos sobre el pack para
    // que cada reel tenga un kind/gancho distinto.
    function hookForReel(i: number): Hook {
      const list = hooksPack.hooks
      if (list.length === 0) throw new Error('Sin hooks generados')
      return list[i % list.length]
    }

    const [reels, carouselPack, postsWithImages] = await Promise.all([
      Promise.all(
        reelDays.map((day, i) =>
          buildReel({
            ctx,
            hook: hookForReel(i),
            duration: 60,
            topic: day.topic,
            // Uno de cada cuatro vende. Los otros tres, no.
            intencion: INTENCIONES[i % INTENCIONES.length].id,
          }).catch(() => null)
        )
      ),
      carouselDays.length > 0
        ? buildCarouselPack({
            ctx,
            hooks: hooksPack.hooks,
            count: carouselDays.length,
            topics: carouselDays.map((d) => d.topic),
          }).catch(() => null)
        : Promise.resolve(null),
      attachPostImages(
        launchId,
        adsSet.posts,
        visualExtras.creatorPhotoUrl,
        visualExtras.brandColor
      ),
    ])
    const reelsOk = reels.filter((r): r is Reel => r !== null)

    const finalAdsSet: MetaAdSet = { ...adsSet, posts: postsWithImages }

    const content: CaptacionV2Content = {
      hooks_pack: hooksPack,
      reels: reelsOk,
      meta_ads: finalAdsSet,
      carousels: carouselPack,
      calendar,
      generated_at: new Date().toISOString(),
      last_block_regenerated: null,
    }

    await upsertContent(launchId, content)

    revalidatePath('/mi-lanzamiento/captacion')
    return { success: true, content }
  } catch (e) {
    console.error('[loadOrGenerateCaptacionV2]', e)
    return {
      success: false,
      error: e instanceof Error ? e.message : 'Error generando captación',
    }
  }
}

/** Regenera solo el bloque de hooks. */
export async function regenerateHooks(
  launchId: string
): Promise<{ success: boolean; content?: CaptacionV2Content; error?: string }> {
  try {
    const ctx = await loadLaunchContext(launchId)
    const hooksPack = await generateHooks({ ctx, count: 10 })
    await upsertContent(launchId, { hooks_pack: hooksPack }, 'hooks')
    revalidatePath('/mi-lanzamiento/captacion')
    const content = await readContent(launchId)
    return { success: true, content }
  } catch (e) {
    console.error('[regenerateHooks]', e)
    return {
      success: false,
      error: e instanceof Error ? e.message : 'Error',
    }
  }
}

/** Regenera UN reel concreto a partir de su hook actual o de un hook nuevo. */
export async function regenerateReel(
  launchId: string,
  reelIndex: number,
  hookOverride?: Hook
): Promise<{ success: boolean; content?: CaptacionV2Content; error?: string }> {
  try {
    const ctx = await loadLaunchContext(launchId)
    const current = await readContent(launchId)
    const existingReel = current.reels[reelIndex]
    if (!existingReel && !hookOverride) {
      return { success: false, error: 'Reel inexistente y sin hook nuevo' }
    }
    const hook = hookOverride ?? existingReel.hook
    const newReel = await buildReel({ ctx, hook, duration: 60 })
    const newReels = [...current.reels]
    newReels[reelIndex] = newReel
    await upsertContent(launchId, { reels: newReels }, `reel:${reelIndex}`)
    revalidatePath('/mi-lanzamiento/captacion')
    return {
      success: true,
      content: await readContent(launchId),
    }
  } catch (e) {
    console.error('[regenerateReel]', e)
    return {
      success: false,
      error: e instanceof Error ? e.message : 'Error',
    }
  }
}

/** Regenera todo el set de Meta Ads (3 reels + 3 posts). */
export async function regenerateMetaAds(
  launchId: string
): Promise<{ success: boolean; content?: CaptacionV2Content; error?: string }> {
  try {
    const ctx = await loadLaunchContext(launchId)
    const ads = await generateMetaAdSet({ ctx })
    const visualExtras = await loadLaunchVisualExtras(launchId)
    const postsWithImages = await attachPostImages(
      launchId,
      ads.posts,
      visualExtras.creatorPhotoUrl,
      visualExtras.brandColor
    )
    const finalAdsSet: MetaAdSet = { ...ads, posts: postsWithImages }
    await upsertContent(launchId, { meta_ads: finalAdsSet }, 'meta_ads')
    revalidatePath('/mi-lanzamiento/captacion')
    return {
      success: true,
      content: await readContent(launchId),
    }
  } catch (e) {
    console.error('[regenerateMetaAds]', e)
    return {
      success: false,
      error: e instanceof Error ? e.message : 'Error',
    }
  }
}

/** Regenera el pack completo de carruseles según el plan del calendario. */
export async function regenerateCarousels(
  launchId: string
): Promise<{ success: boolean; content?: CaptacionV2Content; error?: string }> {
  try {
    const ctx = await loadLaunchContext(launchId)
    const current = await readContent(launchId)
    const carouselDays =
      current.calendar?.days.filter((d) => d.format === 'carrusel') ?? []
    const count = carouselDays.length || 3
    const carousels = await buildCarouselPack({
      ctx,
      hooks: current.hooks_pack?.hooks ?? [],
      count,
      topics: carouselDays.map((d) => d.topic),
    })
    await upsertContent(launchId, { carousels }, 'carousels')
    revalidatePath('/mi-lanzamiento/captacion')
    return {
      success: true,
      content: await readContent(launchId),
    }
  } catch (e) {
    console.error('[regenerateCarousels]', e)
    return {
      success: false,
      error: e instanceof Error ? e.message : 'Error',
    }
  }
}

/**
 * Regenera el calendario Y todas las piezas asociadas para que sigan
 * coincidiendo (los reels y carruseles dependen del plan del calendario).
 */
export async function regenerateCalendar(
  launchId: string,
  totalDays?: 7 | 10 | 14 | 21
): Promise<{ success: boolean; content?: CaptacionV2Content; error?: string }> {
  try {
    const ctx = await loadLaunchContext(launchId)
    const current = await readContent(launchId)
    const hooks = current.hooks_pack?.hooks ?? []

    const calendar = await buildContentCalendar({
      ctx,
      totalDays: totalDays ?? 14,
    })

    const reelDays = calendar.days.filter((d) => d.format === 'reel')
    const carouselDays = calendar.days.filter((d) => d.format === 'carrusel')

    const hookForReel = (i: number): Hook => {
      if (hooks.length === 0) throw new Error('Sin hooks')
      return hooks[i % hooks.length]
    }

    const [reels, carousels] = await Promise.all([
      Promise.all(
        reelDays.map((day, i) =>
          buildReel({
            ctx,
            hook: hookForReel(i),
            duration: 60,
            topic: day.topic,
            // Uno de cada cuatro vende. Los otros tres, no.
            intencion: INTENCIONES[i % INTENCIONES.length].id,
          }).catch(() => null)
        )
      ),
      carouselDays.length > 0
        ? buildCarouselPack({
            ctx,
            hooks,
            count: carouselDays.length,
            topics: carouselDays.map((d) => d.topic),
          }).catch(() => null)
        : Promise.resolve(null),
    ])
    const reelsOk = reels.filter((r): r is Reel => r !== null)

    await upsertContent(
      launchId,
      { calendar, reels: reelsOk, carousels },
      'calendar'
    )
    revalidatePath('/mi-lanzamiento/captacion')
    return {
      success: true,
      content: await readContent(launchId),
    }
  } catch (e) {
    console.error('[regenerateCalendar]', e)
    return {
      success: false,
      error: e instanceof Error ? e.message : 'Error',
    }
  }
}

/** Lee el contenido (server action expuesta para revalidación). */
export async function getCaptacionV2(
  launchId: string
): Promise<CaptacionV2Content> {
  return readContent(launchId)
}
