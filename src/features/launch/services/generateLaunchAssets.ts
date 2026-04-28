'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type { LaunchContext } from '@/features/ai/types'
import type { LanzadorAnswers, IkigaiAnswers } from '@/features/onboarding/types'
import {
  generateHeadline,
  generateProblema,
  generateSolucion,
  generateIncluye,
  generateEscasezUrgenciaGarantia,
  generateNombreEvento,
  generateCta,
  generateValidacion,
} from '@/features/oferta/prompts'
import {
  generateClienteIdeal,
  generateTuAutoridad,
} from '@/features/avatar/prompts'
import { generateLandingCaptacion } from '@/features/landing/prompts/captacion'
import { generateLandingVenta } from '@/features/landing/prompts/venta'

type Step =
  | 'headline'
  | 'problema'
  | 'solucion'
  | 'incluye'
  | 'escasez'
  | 'nombreEvento'
  | 'cta'
  | 'validacion'
  | 'clienteIdeal'
  | 'tuAutoridad'
  | 'landing'
  | 'landingVenta'

export interface GenerationResult {
  success: boolean
  completed: Step[]
  failed: Array<{ step: Step; error: string }>
  fatalError?: string
}

/**
 * Genera los 10 bloques (Oferta + Avatar) del lanzamiento activo con IA,
 * en paralelo, respetando el caching de Anthropic.
 *
 * Contrato: NUNCA lanza. Siempre devuelve `GenerationResult` con el detalle
 * de lo que salió bien y lo que falló. Eso permite al UI mostrar errores
 * accionables en vez de una página 500 genérica.
 */
export async function generateLaunchAssets(
  launchId: string
): Promise<GenerationResult> {
  const completed: Step[] = []
  const failed: GenerationResult['failed'] = []

  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return {
        success: false,
        completed,
        failed,
        fatalError: 'No autenticado.',
      }
    }

    const { data: launch, error: launchError } = await supabase
      .from('launches')
      .select('*')
      .eq('id', launchId)
      .eq('owner_id', user.id)
      .single()

    if (launchError || !launch) {
      return {
        success: false,
        completed,
        failed,
        fatalError: `Lanzamiento no encontrado (${launchError?.message ?? 'unknown'}).`,
      }
    }

    const { data: onboarding } = await supabase
      .from('onboarding_answers')
      .select('profile_type, answers')
      .eq('launch_id', launchId)
      .maybeSingle()

    const ctx = buildLaunchContext(
      launch,
      onboarding?.answers,
      onboarding?.profile_type
    )

    await supabase
      .from('ofertas')
      .upsert({ launch_id: launchId }, { onConflict: 'launch_id' })
    await supabase
      .from('avatars')
      .upsert({ launch_id: launchId }, { onConflict: 'launch_id' })
    await supabase
      .from('landings')
      .upsert({ launch_id: launchId }, { onConflict: 'launch_id' })
    await supabase
      .from('sales_landings')
      .upsert({ launch_id: launchId }, { onConflict: 'launch_id' })

    type StepResult =
      | { step: Step; ok: true; value: unknown }
      | { step: Step; ok: false; error: string }

    const runs: Array<Promise<StepResult>> = [
      safeRun('headline', () => generateHeadline(ctx)),
      safeRun('problema', () => generateProblema(ctx)),
      safeRun('solucion', () => generateSolucion(ctx)),
      safeRun('incluye', () => generateIncluye(ctx)),
      safeRun('escasez', () => generateEscasezUrgenciaGarantia(ctx)),
      safeRun('nombreEvento', () => generateNombreEvento(ctx)),
      safeRun('cta', () => generateCta(ctx)),
      safeRun('clienteIdeal', () => generateClienteIdeal(ctx)),
      safeRun('tuAutoridad', () => generateTuAutoridad(ctx)),
      safeRun('landing', () => generateLandingCaptacion(ctx)),
    ]

    // La landing de venta solo tiene sentido si tenemos datos de producto.
    // Para perfil "lanzador" (que ya rellenó producto/precio en el onboarding)
    // pre-generamos la venta. Para "sonador" se queda en blanco hasta que
    // defina el producto en /mi-lanzamiento/oferta.
    if (launch.profile_type === 'lanzador' && ctx.producto_nombre) {
      runs.push(safeRun('landingVenta', () => generateLandingVenta(ctx)))
    }

    const results = await Promise.all(runs)
    const produced: Partial<Record<Step, unknown>> = {}

    for (const r of results) {
      if (r.ok) {
        produced[r.step] = r.value
        completed.push(r.step)
      } else {
        failed.push({ step: r.step, error: r.error })
      }
    }

    // Guardar Oferta
    const ofertaUpdate: Record<string, unknown> = {}
    if (produced.headline !== undefined) ofertaUpdate.headline = produced.headline
    if (produced.problema !== undefined) ofertaUpdate.problema = produced.problema
    if (produced.solucion !== undefined) ofertaUpdate.solucion = produced.solucion
    if (produced.incluye !== undefined) ofertaUpdate.incluye = produced.incluye
    if (produced.escasez !== undefined)
      ofertaUpdate.escasez_urgencia_garantia = produced.escasez
    if (produced.nombreEvento !== undefined) {
      const ne = produced.nombreEvento as { principal?: string }
      ofertaUpdate.nombre_evento = ne?.principal ?? null
    }
    if (produced.cta !== undefined) {
      const cta = produced.cta as { texto_boton?: string; microcopy_debajo?: string }
      ofertaUpdate.cta = `${cta.texto_boton ?? ''}\n\n${cta.microcopy_debajo ?? ''}`.trim()
    }

    if (Object.keys(ofertaUpdate).length > 0) {
      const { error } = await supabase
        .from('ofertas')
        .update(ofertaUpdate)
        .eq('launch_id', launchId)
      if (error) {
        failed.push({
          step: 'headline',
          error: `Error guardando oferta: ${error.message}`,
        })
      }
    }

    // Guardar Avatar
    const avatarUpdate: Record<string, unknown> = {}
    if (produced.clienteIdeal !== undefined)
      avatarUpdate.cliente_ideal = produced.clienteIdeal
    if (produced.tuAutoridad !== undefined)
      avatarUpdate.tu_autoridad = produced.tuAutoridad

    if (Object.keys(avatarUpdate).length > 0) {
      const { error } = await supabase
        .from('avatars')
        .update(avatarUpdate)
        .eq('launch_id', launchId)
      if (error) {
        failed.push({
          step: 'clienteIdeal',
          error: `Error guardando avatar: ${error.message}`,
        })
      }
    }

    // Guardar Landing de captación (las 11 secciones en un solo update)
    if (produced.landing !== undefined) {
      const landing = produced.landing as Record<string, unknown>
      const landingUpdate: Record<string, unknown> = {}
      for (const key of [
        'hero', 'casos_exito', 'cta_intermedio', 'pregunta_transicion',
        'problema', 'solucion', 'que_aprenderas', 'sobre_mi',
        'garantia', 'faq', 'cta_final',
      ]) {
        if (landing[key] !== undefined) landingUpdate[key] = landing[key]
      }
      // Inyectar la foto del creador en el bloque "sobre_mi" si el usuario
      // la subió en el onboarding. La IA no puede generar URLs reales — la
      // sembramos aquí para que aparezca en la landing publicada.
      const creatorClose = (launch as Record<string, unknown>).creator_photo_close_url as
        | string
        | null
        | undefined
      if (creatorClose && landingUpdate.sobre_mi && typeof landingUpdate.sobre_mi === 'object') {
        landingUpdate.sobre_mi = {
          ...(landingUpdate.sobre_mi as Record<string, unknown>),
          foto_url: creatorClose,
        }
      }
      if (Object.keys(landingUpdate).length > 0) {
        const { error } = await supabase
          .from('landings')
          .update(landingUpdate)
          .eq('launch_id', launchId)
        if (error) {
          failed.push({
            step: 'landing',
            error: `Error guardando landing: ${error.message}`,
          })
        }
      }
    }

    // Guardar Landing de venta (las 11 secciones en un solo update)
    if (produced.landingVenta !== undefined) {
      const venta = produced.landingVenta as Record<string, unknown>
      const ventaUpdate: Record<string, unknown> = {}
      for (const key of [
        'hero_venta', 'transformacion', 'incluye', 'modulos_programa',
        'bonus', 'testimonios_venta', 'sobre_mi_venta', 'pricing',
        'garantia_venta', 'faq_venta', 'cta_final_venta',
      ]) {
        if (venta[key] !== undefined) ventaUpdate[key] = venta[key]
      }
      if (Object.keys(ventaUpdate).length > 0) {
        const { error } = await supabase
          .from('sales_landings')
          .update(ventaUpdate)
          .eq('launch_id', launchId)
        if (error) {
          failed.push({
            step: 'landingVenta',
            error: `Error guardando landing de venta: ${error.message}`,
          })
        }
      }
    }

    // Validación cruzada si tenemos suficiente material
    if (produced.headline && produced.problema) {
      const val = await safeRun('validacion', () => {
        const ctaObj = produced.cta as
          | { texto_boton: string; microcopy_debajo: string }
          | undefined
        return generateValidacion({
          ...ctx,
          headline: produced.headline as string,
          problema: produced.problema as string,
          solucion: produced.solucion as string | undefined,
          cta: ctaObj
            ? `${ctaObj.texto_boton} — ${ctaObj.microcopy_debajo}`
            : undefined,
        })
      })

      if (val.ok) {
        await supabase
          .from('ofertas')
          .update({ validacion: JSON.stringify(val.value) })
          .eq('launch_id', launchId)
        completed.push('validacion')
      } else {
        failed.push({ step: 'validacion', error: val.error })
      }
    }

    revalidatePath('/dashboard')
    revalidatePath('/mi-lanzamiento/oferta')
    revalidatePath('/mi-lanzamiento/avatar')
    revalidatePath('/landing/captacion')
    revalidatePath('/landing/venta')

    return {
      success: failed.length === 0 && completed.length > 0,
      completed,
      failed,
    }
  } catch (e) {
    // Red de seguridad final
    const msg = e instanceof Error ? e.message : String(e)
    console.error('[generateLaunchAssets fatal]', e)
    return {
      success: false,
      completed,
      failed,
      fatalError: msg,
    }
  }
}

async function safeRun<T>(
  step: Step,
  fn: () => Promise<T>
): Promise<
  | { step: Step; ok: true; value: T }
  | { step: Step; ok: false; error: string }
> {
  try {
    const value = await fn()
    return { step, ok: true, value }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    // Extrae todo lo útil del error (AI SDK suele incluir status, URL, body)
    const detail: Record<string, unknown> = {}
    if (e && typeof e === 'object') {
      for (const key of ['name', 'statusCode', 'status', 'url', 'responseBody', 'responseHeaders', 'cause', 'data']) {
        const v = (e as Record<string, unknown>)[key]
        if (v !== undefined) detail[key] = v
      }
    }
    console.error(`[generateLaunchAssets:${step}]`, msg, detail)
    return { step, ok: false, error: msg }
  }
}

function buildLaunchContext(
  launch: {
    name: string
    profile_type: 'sonador' | 'lanzador'
    event_name?: string | null
    event_promise?: string | null
    event_duration_days?: number | null
    event_date: string | null
    cart_open_days: number | null
    price_final: number | null
  },
  answers: Record<string, unknown> | null | undefined,
  profileType: 'sonador' | 'lanzador' | undefined
): LaunchContext {
  const base: LaunchContext = {
    profile_type: launch.profile_type,
    nombre_proyecto: launch.name,
    event_name: launch.event_name ?? undefined,
    event_promise: launch.event_promise ?? undefined,
    event_duration_days: launch.event_duration_days ?? undefined,
    event_date: launch.event_date ?? undefined,
    tono: 'cercano_divertido',
    precio_final: launch.price_final ?? undefined,
    cart_open_days: launch.cart_open_days ?? undefined,
  }

  if (!answers || !profileType) return base

  if (profileType === 'lanzador') {
    const l = answers as Partial<LanzadorAnswers>
    return {
      ...base,
      event_name: l.event_name ?? base.event_name,
      event_promise: l.event_promise ?? base.event_promise,
      event_duration_days: l.event_duration_days ?? base.event_duration_days,
      producto_tipo: l.tipo_producto,
      producto_nombre: l.product_name,
      resultado_prometido: l.resultado_prometido ?? '',
      para_quien: l.para_quien ?? '',
      que_incluye: l.que_incluye ?? '',
      tono: l.tono ?? base.tono,
      duracion_programa: l.duracion_programa,
      periodicidad: l.periodicidad,
      num_sesiones: l.num_sesiones,
      modalidad: l.modalidad,
      num_plazas: l.num_plazas,
      precio_mensual: l.precio_mensual,
      precio_early_bird: l.precio_early_bird,
      color_primario: l.color_primario,
      color_secundario: l.color_secundario,
      tipografia: l.tipografia,
      // ADN de marca
      proposito: l.proposito,
      valores: l.valores,
      enemigo_comun: l.enemigo_comun,
      factor_x: l.factor_x,
      // Aliases retrocompat
      nicho: l.para_quien ?? '',
      avatar_breve: l.para_quien ?? '',
    }
  }

  const i = answers as Partial<IkigaiAnswers>
  const ikigai_summary = [
    `Tema obsesivo: ${i.pasion_tema ?? '—'}`,
    `Consumo: ${i.pasion_consumo ?? '—'}`,
    `Problema propio resuelto: ${i.habilidad_problema_propio ?? '—'}`,
    `Piden ayuda con: ${i.habilidad_piden_ayuda ?? '—'}`,
    `Yo-pasado: ${i.mision_yo_pasado ?? '—'}`,
    `Frustración: ${i.mision_frustracion ?? '—'}`,
    `Ha pagado: ${i.mercado_pagaste_antes ?? '—'}`,
    `Resultado 30-90 días: ${i.mercado_resultado_30_90 ?? '—'}`,
  ].join('\n')

  return {
    ...base,
    nicho: i.habilidad_piden_ayuda ?? '',
    avatar_breve: i.mision_yo_pasado ?? '',
    resultado_prometido: i.mercado_resultado_30_90 ?? '',
    ikigai_summary,
  }
}
