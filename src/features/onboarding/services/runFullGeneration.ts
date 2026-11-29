'use server'

import { createClient } from '@/lib/supabase/server'
import { generateLaunchAssets } from '@/features/launch/services/generateLaunchAssets'
import { seedEmailFlows } from '@/features/email/services/emailFlow'
import { ensureDefaultPipelineForActiveLaunch } from '@/features/crm/services/pipelinesService'

export type GenerationCategory =
  | 'oferta'
  | 'avatar'
  | 'emails'
  | 'crm'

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
 *   · Oferta (8 bloques) + Avatar (2)  → vía generateLaunchAssets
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
      .select('id, owner_id')
      .eq('id', launchId)
      .single()
    if (!launch || launch.owner_id !== user.id) {
      return { results: [], fatalError: 'Lanzamiento no encontrado' }
    }

    // Las imágenes del creador se sembraban en la landing por bloques,
    // que ya no existe. Aquí quedan la oferta, el avatar, los correos y
    // el pipeline.
    const [assetsRes, emailsRes, crmRes] = await Promise.allSettled([
      generateLaunchAssets(launchId),
      seedEmailFlows(launchId),
      ensureDefaultPipelineForActiveLaunch(),
    ])

    const results: CategoryResult[] = []

    // ── Assets (oferta y avatar) ─────────────────────────────────────────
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
    } else {
      const msg = assetsRes.reason instanceof Error ? assetsRes.reason.message : String(assetsRes.reason)
      results.push({ category: 'oferta', ok: false, detail: msg })
      results.push({ category: 'avatar', ok: false, detail: msg })
    }

    // ── Slides ───────────────────────────────────────────────────────────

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


    return { results }
  } catch (e) {
    console.error('[runFullGeneration] fatal:', e)
    return {
      results: [],
      fatalError: e instanceof Error ? e.message : String(e),
    }
  }
}
