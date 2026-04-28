'use server'

import { createClient } from '@/lib/supabase/server'
import { generateLaunchAssets } from '@/features/launch/services/generateLaunchAssets'
import { generateDeck } from '@/features/slides/services/generateDeck'
import { seedEmailFlows } from '@/features/email/services/emailFlow'
import { ensureDefaultPipelineForActiveLaunch } from '@/features/crm/services/pipelinesService'
import { seedCreatorImagesIntoLanding } from '@/features/landing/services/generateCreatorLandingImages'
import type { SlideTemplate } from '@/features/slides/types'

export type GenerationCategory =
  | 'oferta'
  | 'avatar'
  | 'landing_captacion'
  | 'landing_venta'
  | 'slides'
  | 'emails'
  | 'crm'
  | 'creator_images'

export interface CategoryResult {
  category: GenerationCategory
  ok: boolean
  detail?: string
}

export interface FullGenerationResult {
  results: CategoryResult[]
  fatalError?: string
}

/**
 * Orquesta la generación completa post-onboarding en paralelo:
 *   · Oferta (8 bloques) + Avatar (2) + Landings (2)  → vía generateLaunchAssets
 *   · Slides (42) → vía generateDeck con la plantilla elegida
 *   · Emails (23 nodos en 4 flows) → vía seedEmailFlows
 *   · CRM pipeline default → vía ensureDefaultPipelineForActiveLaunch
 *
 * Cada categoría corre con Promise.allSettled — si una falla, el resto sigue.
 * Devuelve un detalle por categoría para que el UI muestre check/error.
 */
export async function runFullGeneration(launchId: string): Promise<FullGenerationResult> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return { results: [], fatalError: 'No autenticado' }
    }

    const { data: launch } = await supabase
      .from('launches')
      .select('id, owner_id, slide_template')
      .eq('id', launchId)
      .single()
    if (!launch || launch.owner_id !== user.id) {
      return { results: [], fatalError: 'Lanzamiento no encontrado' }
    }

    const slideTemplate = (launch.slide_template as SlideTemplate | null) ?? 'minimalist_light'

    // Lanzar TODOS los procesos pesados en paralelo. `creatorImagesRes` se
    // encadena DESPUÉS de generateLaunchAssets dentro del mismo slot porque
    // depende del JSON de la landing recién guardado (race condition si va
    // en paralelo).
    const [
      assetsAndImagesRes,
      slidesRes,
      emailsRes,
      crmRes,
    ] = await Promise.allSettled([
      (async () => {
        const assets = await generateLaunchAssets(launchId)
        const images = await seedCreatorImagesIntoLanding(launchId).catch((e) => {
          console.error('[runFullGeneration] creator images failed', e)
          return {
            success: false,
            hero_url: null,
            sobre_mi_url: null,
            cta_intermedio_url: null,
            fallbackToGeneric: false,
            error: e instanceof Error ? e.message : String(e),
          }
        })
        return { assets, images }
      })(),
      generateDeck({ template: slideTemplate, imageMode: 'ai' }),
      seedEmailFlows(launchId),
      ensureDefaultPipelineForActiveLaunch(),
    ])

    // Para el reporting al UI, separamos assets e imágenes
    const assetsRes:
      | { status: 'fulfilled'; value: Awaited<ReturnType<typeof generateLaunchAssets>> }
      | { status: 'rejected'; reason: unknown } =
      assetsAndImagesRes.status === 'fulfilled'
        ? { status: 'fulfilled', value: assetsAndImagesRes.value.assets }
        : { status: 'rejected', reason: assetsAndImagesRes.reason }
    const imagesRes:
      | { status: 'fulfilled'; value: Awaited<ReturnType<typeof seedCreatorImagesIntoLanding>> }
      | { status: 'rejected'; reason: unknown } =
      assetsAndImagesRes.status === 'fulfilled'
        ? { status: 'fulfilled', value: assetsAndImagesRes.value.images }
        : { status: 'rejected', reason: assetsAndImagesRes.reason }

    const results: CategoryResult[] = []

    // ── Assets (oferta/avatar/landings) ──────────────────────────────────
    if (assetsRes.status === 'fulfilled') {
      const r = assetsRes.value
      const ok = (step: string) => r.completed.includes(step as never)

      results.push({
        category: 'oferta',
        ok: ['headline', 'problema', 'solucion', 'incluye'].every(ok),
      })
      results.push({
        category: 'avatar',
        ok: ['clienteIdeal', 'tuAutoridad'].every(ok),
      })
      results.push({
        category: 'landing_captacion',
        ok: ok('landing'),
      })
      results.push({
        category: 'landing_venta',
        ok: ok('landingVenta'),
        detail: ok('landingVenta')
          ? undefined
          : 'Solo se genera si el perfil es Lanzador con producto definido',
      })
    } else {
      const msg = assetsRes.reason instanceof Error ? assetsRes.reason.message : String(assetsRes.reason)
      results.push({ category: 'oferta', ok: false, detail: msg })
      results.push({ category: 'avatar', ok: false, detail: msg })
      results.push({ category: 'landing_captacion', ok: false, detail: msg })
      results.push({ category: 'landing_venta', ok: false, detail: msg })
    }

    // ── Slides ───────────────────────────────────────────────────────────
    if (slidesRes.status === 'fulfilled') {
      const r = slidesRes.value
      results.push({
        category: 'slides',
        ok: r.success === true,
        detail: r.success ? undefined : (r.error ?? 'Generación de slides falló'),
      })
    } else {
      const msg = slidesRes.reason instanceof Error ? slidesRes.reason.message : String(slidesRes.reason)
      results.push({ category: 'slides', ok: false, detail: msg })
    }

    // ── Emails ───────────────────────────────────────────────────────────
    if (emailsRes.status === 'fulfilled') {
      const r = emailsRes.value
      results.push({
        category: 'emails',
        ok: r.success === true,
        detail: r.success ? undefined : (r.error ?? 'Sembrado de emails falló'),
      })
    } else {
      const msg = emailsRes.reason instanceof Error ? emailsRes.reason.message : String(emailsRes.reason)
      results.push({ category: 'emails', ok: false, detail: msg })
    }

    // ── CRM ──────────────────────────────────────────────────────────────
    if (crmRes.status === 'fulfilled') {
      results.push({ category: 'crm', ok: crmRes.value !== null })
    } else {
      const msg = crmRes.reason instanceof Error ? crmRes.reason.message : String(crmRes.reason)
      results.push({ category: 'crm', ok: false, detail: msg })
    }

    // ── Imágenes contextuales del creador (image-to-image) ──────────────
    // Si OpenRouter falla por créditos/auth (`silent: true`), tratamos la
    // categoría como OK SIN detalle visible — el usuario no ve mensajes
    // de error y los slides quedan con placeholder gris hasta que el admin
    // recargue créditos. Solo log servidor.
    if (imagesRes.status === 'fulfilled') {
      const r = imagesRes.value
      const got = [r.hero_url, r.sobre_mi_url, r.cta_intermedio_url].filter(Boolean).length
      if (r.silent) {
        console.warn(
          '[runFullGeneration] creator_images silent failure (OpenRouter sin créditos)'
        )
        results.push({
          category: 'creator_images',
          ok: true, // tratamos como OK silencioso para no asustar al usuario
        })
      } else {
        results.push({
          category: 'creator_images',
          ok: got > 0,
          detail:
            got === 0
              ? r.error ?? 'No se generó ninguna escena del creador'
              : r.fallbackToGeneric
                ? `${got}/3 escenas generadas (genéricas — no había foto del creador)`
                : `${got}/3 escenas del creador generadas`,
        })
      }
    } else {
      const msg = imagesRes.reason instanceof Error ? imagesRes.reason.message : String(imagesRes.reason)
      results.push({ category: 'creator_images', ok: false, detail: msg })
    }

    return { results }
  } catch (e) {
    console.error('[runFullGeneration] fatal:', e)
    return {
      results: [],
      fatalError: e instanceof Error ? e.message : String(e),
    }
  }
}
