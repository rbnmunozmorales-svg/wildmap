'use server'

import { generateObject } from 'ai'
import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { pickModel } from '@/features/ai/services/aiClient'
import { DECK_PLAN, DECK_TOTAL, type PlannedSlide } from '../prompts/structure'
import { DESPEGUE_GUIDELINES } from '../prompts/despegue'
import { VUELO_GUIDELINES } from '../prompts/vuelo'
import { ATERRIZAJE_GUIDELINES } from '../prompts/aterrizaje'
import { CIERRE_GUIDELINES } from '../prompts/cierre'
import { GUION_GUIDELINES } from '../prompts/guionPresentador'
import { generateSlideImage } from './generateImage'
import { getLayoutForFunction, shouldGenerateImage } from './slideLayouts'
import { generateCreatorImage } from '@/features/images/services/creatorImageGenerator'
import {
  mapSlideFunctionToScene,
  planSlideScene,
} from '@/features/images/types/scenes'
import type { SlideTemplate, ImageMode, SlidePhase } from '../types'

// ─── Schema de la respuesta del LLM (por fase, no global) ──────────────────

// Notas:
// · `z.number()` sin `.int()` porque Zod v4 expande `.int()` a min/max=SAFE_INT
//   y Anthropic rechaza minimum/maximum en `integer`.
// · Sin `.min/.max` en el array — Anthropic solo acepta minItems 0 ó 1.
const generatedSlideSchema = z.object({
  position: z.number().describe('Posición del slide en el deck, entero 1..42'),
  audience_text: z
    .string()
    .describe(
      'HTML que ve la audiencia. SIEMPRE jerarquía tipográfica: <h3>SUBTÍTULO</h3><h2>Título con <strong>palabras clave</strong></h2><ul><li>item</li></ul>. NUNCA todo en un párrafo.'
    ),
  layout: z
    .enum([
      'text_only',
      'hero_image_side',
      'image_full_overlay',
      'image_inline',
      'data_metrics',
      'quote',
      'compare',
      'question',
      'module_intro',
    ])
    .optional()
    .describe(
      'Layout que MEJOR encaja con el contenido: question si es pregunta, compare si es antes/después con 2 listas, quote si es cita con <blockquote>, data_metrics si lista 3+ items, module_intro si introduce nueva sección, etc.'
    ),
  script_text: z.string().describe('Guión del presentador en 1ª persona, 80-160 palabras.'),
  duration_estimate: z.string().describe('Ej. "~2 min", "~90 seg".'),
  direction_notes: z
    .string()
    .describe('Indicaciones de dirección. Al menos 1. Ej. "[Pausa dramática] [Mirar a cámara]".'),
})

const generatedPhaseSchema = z.object({
  slides: z.array(generatedSlideSchema),
})
type GeneratedPhase = z.infer<typeof generatedPhaseSchema>

// ─── Mapping fase → guidelines ──────────────────────────────────────────────

const PHASE_GUIDELINES: Record<SlidePhase, string> = {
  despegue: DESPEGUE_GUIDELINES,
  vuelo: VUELO_GUIDELINES,
  aterrizaje: ATERRIZAJE_GUIDELINES,
  cierre: CIERRE_GUIDELINES,
}

// ─── Tipos públicos ────────────────────────────────────────────────────────

interface GenerateInput {
  template: SlideTemplate
  imageMode: ImageMode
  /**
   * V6: id del tema visual del nuevo sistema (Elegante Cálido,
   * Dark Luxury, etc.). Si se pasa:
   *   - Persiste en launches.theme_id (para que futuras regeneraciones
   *     hereden la elección)
   *   - Persiste en slide_decks.theme_id del deck creado
   *   - Override explícito del launch.theme_id existente
   */
  themeId?: string | null
}

export async function generateDeck(input: GenerateInput): Promise<{
  success: boolean
  deckId?: string
  insertedCount?: number
  error?: string
}> {
  const t0 = Date.now()
  try {
    console.log('[generateDeck] ▶ Inicio', input)
    const launch = await getActiveLaunchServer()
    if (!launch) {
      console.error('[generateDeck] ✗ Sin launch activo')
      return { success: false, error: 'Sin lanzamiento activo' }
    }
    console.log('[generateDeck] launch:', launch.id, launch.name, 'event_date:', launch.event_date)

    const supabase = await createClient()

    // 1. Crear (o reusar) el deck en estado generating
    const { data: existing } = await supabase
      .from('slide_decks')
      .select('id')
      .eq('launch_id', launch.id)
      .maybeSingle()

    // V6 (2026-04-30): el deck hereda el theme_id elegido por el usuario
    // durante el onboarding (guardado en launches.theme_id) o el override
    // explícito que llega en input.themeId (cuando el usuario lo elige
    // desde el wizard /slides/new).
    const overrideThemeId = input.themeId ?? null
    const launchThemeId =
      overrideThemeId ?? (launch as { theme_id?: string | null }).theme_id ?? null

    // Si vino override, persistimos también en launches.theme_id para que
    // futuras regeneraciones hereden la nueva elección.
    if (overrideThemeId) {
      await supabase
        .from('launches')
        .update({ theme_id: overrideThemeId, updated_at: new Date().toISOString() })
        .eq('id', launch.id)
    }

    let deckId: string
    if (existing) {
      deckId = existing.id as string
      await supabase
        .from('slide_decks')
        .update({
          template: input.template,
          theme_id: launchThemeId,
          image_mode: input.imageMode,
          status: 'generating',
          updated_at: new Date().toISOString(),
        })
        .eq('id', deckId)
      await supabase.from('slides').delete().eq('deck_id', deckId)
    } else {
      const { data: created, error: cErr } = await supabase
        .from('slide_decks')
        .insert({
          launch_id: launch.id,
          template: input.template,
          theme_id: launchThemeId,
          image_mode: input.imageMode,
          status: 'generating',
        })
        .select('id')
        .single()
      if (cErr) throw cErr
      deckId = created.id as string
    }

    // 2. Cargar contexto del lanzamiento (oferta + avatar) para el LLM
    const [{ data: oferta }, { data: avatar }] = await Promise.all([
      supabase.from('ofertas').select('*').eq('launch_id', launch.id).maybeSingle(),
      supabase.from('avatars').select('*').eq('launch_id', launch.id).maybeSingle(),
    ])

    const launchContext = {
      nombre_evento: launch.event_name ?? launch.name,
      promesa: launch.event_promise ?? '',
      transformacion: launch.event_transformation ?? '',
      formato: launch.event_format ?? 'taller',
      duracion_dias: launch.event_duration_days ?? 3,
      precio_final: launch.price_final ?? null,
      precio_early_bird: launch.price_early_bird ?? null,
      cart_open_days: launch.cart_open_days ?? 7,
      headline_oferta: (oferta?.headline as string | undefined) ?? '',
      problema: (oferta?.problema as string | undefined) ?? '',
      solucion: (oferta?.solucion as string | undefined) ?? '',
      garantia: (oferta?.escasez_urgencia_garantia as string | undefined) ?? '',
      cta: (oferta?.cta as string | undefined) ?? '',
    }

    // 3. Particionar el plan por fase
    const phases: SlidePhase[] = ['despegue', 'vuelo', 'aterrizaje', 'cierre']
    const planByPhase = new Map<SlidePhase, PlannedSlide[]>()
    for (const ph of phases) {
      planByPhase.set(
        ph,
        DECK_PLAN.filter((p) => p.phase === ph)
      )
    }

    // 4. Lanzar 4 llamadas EN PARALELO, una por fase
    //    Cada una mucho más pequeña que la global → ~30-60s en lugar de 7min.
    console.log('[generateDeck] 🚀 Lanzando 4 fases en paralelo…')
    const phaseStart = Date.now()
    const results = await Promise.all(
      phases.map(async (ph) => {
        const pStart = Date.now()
        const r = await generatePhase(ph, planByPhase.get(ph) ?? [], launchContext)
        console.log(
          `[generateDeck] └ ${ph}: ${r.success ? '✓' : '✗'} ${r.slides.length} slides en ${Math.round((Date.now() - pStart) / 1000)}s ${r.error ? '· ' + r.error : ''}`
        )
        return r
      })
    )
    console.log(`[generateDeck] ✓ 4 fases completadas en ${Math.round((Date.now() - phaseStart) / 1000)}s`)

    // 5. Combinar resultados. Si alguna fase falló o devolvió 0 slides, error.
    const failed = results
      .map((r, i) => ({ ...r, phase: phases[i] }))
      .filter((r) => !r.success || r.slides.length === 0)
    if (failed.length > 0) {
      // Deck queda en 'error' para que /slides redirija al wizard
      await supabase
        .from('slide_decks')
        .update({ status: 'error', updated_at: new Date().toISOString() })
        .eq('id', deckId)
      return {
        success: false,
        error: `Fallaron las fases: ${failed.map((f) => `${f.phase}(${f.error ?? 'vacío'})`).join(', ')}`,
      }
    }

    // 6. Persistir slides en el orden del DECK_PLAN, asignando el layout
    //    visual de cada uno según su función narrativa (estilo Gamma —
    //    NO todos los slides son iguales).
    const rows = DECK_PLAN.map((planSlide) => {
      const phaseResult = results[phases.indexOf(planSlide.phase)]
      const generated =
        phaseResult.slides.find((s) => Math.round(s.position) === planSlide.position) ??
        // Fallback por orden dentro de la fase si las posiciones no coinciden
        pickByPlanIndex(phaseResult.slides, planSlide, DECK_PLAN)
      return {
        deck_id: deckId,
        position: planSlide.position,
        phase: planSlide.phase,
        function_label: planSlide.function_label,
        // V5: si la IA eligió layout explícitamente, lo respetamos.
        // Si no (campo opcional vacío), aplicamos el default por función.
        layout:
          generated?.layout ??
          getLayoutForFunction(planSlide.function_label, planSlide.position),
        audience_text: generated?.audience_text ?? '',
        script_text: generated?.script_text ?? '',
        duration_estimate: generated?.duration_estimate ?? '~2 min',
        direction_notes: generated?.direction_notes ?? '',
      }
    })

    console.log(`[generateDeck] 💾 Insertando ${rows.length} slides en BD…`)
    let insertedCount = 0
    for (const batch of chunk(rows, 10)) {
      const { error } = await supabase.from('slides').insert(batch)
      if (error) {
        console.error('[generateDeck] ✗ Insert error:', error)
        throw new Error(`Insert slides falló: ${error.message ?? error.code ?? 'sin detalle'}`)
      }
      insertedCount += batch.length
    }
    console.log(`[generateDeck] ✓ ${insertedCount} slides persistidos`)

    // 6.b Generación de imágenes (image_mode === 'ai')
    //     Solo para slides de Historia / Testimonio / Bienvenida / Cierre de
    //     Poder (definido en imageTargets.shouldGenerateImage).
    //     En paralelo con concurrencia limitada (4 a la vez) para no saturar
    //     OpenRouter ni Storage.
    if (input.imageMode === 'ai') {
      // Cargar los slides recién insertados con sus IDs
      const { data: slidesForImages } = await supabase
        .from('slides')
        .select('id, deck_id, function_label, audience_text, phase')
        .eq('deck_id', deckId)
        .order('position', { ascending: true })

      const allTargets = (slidesForImages ?? []).filter((s) =>
        shouldGenerateImage(s.function_label as string)
      )

      // ─── Plan de imágenes del creador (image-to-image contextual) ──────
      // Para slides narrativamente personales (historia, presentación, cierre)
      // generamos una NUEVA imagen donde el creador real aparece en una
      // escena coherente con el momento del relato (cansado/triunfo/keynote),
      // usando flux-kontext-pro con su foto como referencia. Si no subió
      // fotos, el helper cae a text-to-image genérico.
      const photoMedium = launch.creator_photo_medium_url ?? null
      const photoClose = launch.creator_photo_close_url ?? null
      const photoFull = launch.creator_photo_full_url ?? null
      const hasAnyCreatorPhoto = !!(photoMedium || photoClose || photoFull)

      const creatorScenesBySlide = new Map<
        string,
        ReturnType<typeof mapSlideFunctionToScene>
      >()
      for (const s of allTargets) {
        const sceneKey = mapSlideFunctionToScene(s.function_label as string)
        if (sceneKey) creatorScenesBySlide.set(s.id as string, sceneKey)
      }

      const slidesWithCreatorScene = allTargets.filter((s) =>
        creatorScenesBySlide.has(s.id as string)
      )
      const targets = allTargets.filter((s) => !creatorScenesBySlide.has(s.id as string))

      if (slidesWithCreatorScene.length > 0) {
        console.log(
          `[generateDeck] 🎭 ${slidesWithCreatorScene.length} slides personales con generación image-to-image (creator: ${hasAnyCreatorPhoto ? 'sí' : 'no — fallback genérico'})`
        )

        // Generar todas en paralelo con Promise.allSettled
        const creatorResults = await Promise.allSettled(
          slidesWithCreatorScene.map(async (s) => {
            const sceneKey = creatorScenesBySlide.get(s.id as string)!
            // El planner ya devuelve slug = `slide-{slideId}` (caché estable
            // en Storage). Para Claves Historia el prompt se compone con
            // audience_text + function_label.
            const params = planSlideScene(sceneKey, {
              launchId: launch.id,
              slideId: s.id as string,
              creatorPhotoCloseUrl: photoClose,
              creatorPhotoMediumUrl: photoMedium,
              creatorPhotoFullUrl: photoFull,
              audienceText: (s.audience_text as string | null) ?? undefined,
              functionLabel: s.function_label as string,
            })
            const r = await generateCreatorImage(params)
            if (!r.url) {
              return { id: s.id as string, ok: false, error: r.error }
            }
            const { error } = await supabase
              .from('slides')
              .update({ image_url: r.url, updated_at: new Date().toISOString() })
              .eq('id', s.id as string)
            if (error) {
              return { id: s.id as string, ok: false, error: 'update DB: ' + error.message }
            }
            return { id: s.id as string, ok: true, url: r.url, cached: r.cached }
          })
        )

        const ok = creatorResults.filter(
          (r) => r.status === 'fulfilled' && r.value.ok
        ).length
        const fromCache = creatorResults.filter(
          (r) => r.status === 'fulfilled' && r.value.ok && r.value.cached
        ).length
        const failed = creatorResults.length - ok
        console.log(
          `[generateDeck] 🎭 creator scenes: ✓${ok} (cache: ${fromCache}) ✗${failed}`
        )
      }
      const launchTheme = [
        launch.event_name,
        launch.event_promise,
        launch.event_transformation,
      ]
        .filter(Boolean)
        .join(' · ') || 'business launch event'

      console.log(
        `[generateDeck] 🖼  Generando ${targets.length} imágenes en PARALELO total (Promise.allSettled)…`
      )
      const imgStart = Date.now()

      // Promise.allSettled: TODAS las imágenes se piden a la vez. Cada slide
      // se persiste en BD individualmente cuando su imagen está lista. Un
      // fallo aislado (timeout, 429, contenido bloqueado) NO afecta al resto.
      const settled = await Promise.allSettled(
        targets.map(async (t) => {
          const r = await generateSlideImage({
            slideId: t.id as string,
            deckId,
            function_label: t.function_label as string,
            audience_text: (t.audience_text as string) ?? '',
            phase: t.phase as SlidePhase,
            launchTheme,
          })
          if (!r.url) {
            // Marcar como falla "suave" — no lanza, devuelve estado
            return { id: t.id as string, ok: false, error: r.error }
          }
          // Persistir URL del slide individualmente
          const { error: upErr } = await supabase
            .from('slides')
            .update({ image_url: r.url, updated_at: new Date().toISOString() })
            .eq('id', t.id as string)
          if (upErr) {
            return { id: t.id as string, ok: false, error: 'update DB: ' + upErr.message }
          }
          return { id: t.id as string, ok: true, url: r.url }
        })
      )

      // Agregar stats — Promise.allSettled garantiza que ningún rejection
      // mata al resto del array.
      let imageOks = 0
      let imageErrs = 0
      const errorMessages: string[] = []
      for (const s of settled) {
        if (s.status === 'fulfilled') {
          if (s.value.ok) imageOks++
          else {
            imageErrs++
            if (s.value.error && errorMessages.length < 3) errorMessages.push(s.value.error)
          }
        } else {
          imageErrs++
          if (errorMessages.length < 3) {
            errorMessages.push(
              s.reason instanceof Error ? s.reason.message : String(s.reason)
            )
          }
        }
      }

      console.log(
        `[generateDeck] 🖼  Imágenes: ${imageOks} OK · ${imageErrs} fallidas en ${Math.round(
          (Date.now() - imgStart) / 1000
        )}s${errorMessages.length > 0 ? ' · errors: ' + errorMessages.join(' | ') : ''}`
      )
    }

    // 7. Marcar deck como ready
    const { error: updErr } = await supabase
      .from('slide_decks')
      .update({ status: 'ready', updated_at: new Date().toISOString() })
      .eq('id', deckId)
    if (updErr) {
      console.error('[generateDeck] ✗ Update deck error:', updErr)
      throw new Error(`Marcar deck como ready falló: ${updErr.message ?? 'sin detalle'}`)
    }

    revalidatePath('/slides')
    console.log(
      `[generateDeck] ✅ COMPLETADO en ${Math.round((Date.now() - t0) / 1000)}s · deckId=${deckId} · slides=${insertedCount}`
    )
    return { success: true, deckId, insertedCount }
  } catch (e) {
    console.error(
      `[generateDeck] ✗ Error tras ${Math.round((Date.now() - t0) / 1000)}s:`,
      e
    )
    return {
      success: false,
      error: e instanceof Error ? e.message : 'Error generando el deck',
    }
  }
}

// ─── Generación de UNA fase ────────────────────────────────────────────────

interface PhaseResult {
  success: boolean
  slides: GeneratedPhase['slides']
  error?: string
}

async function generatePhase(
  phase: SlidePhase,
  plan: PlannedSlide[],
  ctx: {
    nombre_evento: string
    promesa: string
    transformacion: string
    formato: string
    duracion_dias: number
    precio_final: number | null
    cart_open_days: number
    headline_oferta: string
    problema: string
    solucion: string
    garantia: string
    cta: string
  }
): Promise<PhaseResult> {
  if (plan.length === 0) {
    return { success: true, slides: [] }
  }

  const planLines = plan
    .map(
      (s) => `${s.position}. [${phase}] ${s.function_label}\n   → ${s.brief}`
    )
    .join('\n')

  const systemPrompt = `Eres copywriter experto en eventos de lanzamiento "El Método" de Emprendimiento Salvaje. Vas a generar SOLO los slides de la fase "${phase}".

${PHASE_GUIDELINES[phase]}

${GUION_GUIDELINES}

REGLAS para audience_text — HTML CON JERARQUÍA TIPOGRÁFICA:
- Es lo que se PROYECTA en pantalla. NUNCA un párrafo largo: máx 1-3 frases o lista corta.
- Cada slide tiene UNA idea. Si necesitas más, divídelo en varios slides.
- ESTRUCTURA OBLIGATORIA del HTML:
  1. SUBTÍTULO/CATEGORÍA: \`<h3>CATEGORÍA EN MAYÚSCULAS</h3>\` (corto, 1-3 palabras)
  2. TÍTULO: \`<h2>Título principal</h2>\` (palabras CLAVE rodeadas con <strong>palabra</strong>)
  3. CUERPO opcional: \`<p>texto…</p>\` o \`<ul><li>item</li><li>item</li></ul>\`
- TAGS PERMITIDOS: <h1>, <h2>, <h3>, <p>, <ul>, <ol>, <li>, <strong>, <em>, <blockquote>, <cite>.
- CITAS: usar \`<blockquote>texto…<cite>autor</cite></blockquote>\` cuando sea una cita real.
- LISTAS: SIEMPRE como <ul><li>…</li></ul> con un item por elemento. NUNCA todo junto en un párrafo separado por comas.
- PALABRAS CLAVE: rodear con <strong> para que se rendericen en color de marca.
- EJEMPLO BUENO:
  <h3>EL MÉTODO</h3><h2>De <strong>caos</strong> a <strong>claridad</strong> en 3 pasos</h2><ul><li>Define tu micro-nicho</li><li>Crea una promesa medible</li><li>Valida con 5 conversaciones</li></ul>
- EJEMPLO MALO (NO HACER):
  <p>El método: define tu micro-nicho, crea una promesa medible, valida con 5 conversaciones.</p>

LAYOUT (campo opcional en el JSON, si no lo incluyes el sistema elige uno):
- 'text_only'           → idea en grande sin imagen
- 'hero_image_side'     → imagen al lado, texto al otro
- 'image_full_overlay'  → imagen full + texto sobre overlay (bienvenida/cierre)
- 'image_inline'        → título arriba, imagen abajo
- 'data_metrics'        → grid de cards numéricas (cuando hay listado de pasos/beneficios)
- 'quote'               → cita potente centrada
- 'compare'             → 2 columnas (antes/después, mito/realidad)
- 'question'            → pregunta retórica al público en grande
- 'module_intro'        → intro de sección/módulo con título XL
ELIGE el layout SEGÚN EL CONTENIDO de la slide:
- Si la slide ES una pregunta retórica → 'question'
- Si introduce un nuevo módulo o capítulo → 'module_intro'
- Si compara antes/después → 'compare' (con 2 <ul>)
- Si es testimonial o frase potente → 'quote' (con <blockquote>)
- Si lista 3+ items numerables (pasos, beneficios) → 'data_metrics'
- Si tiene imagen contextual → 'hero_image_side' o 'image_inline'
- Si es bienvenida/cierre → 'image_full_overlay'
- Resto: 'text_only'

REGLAS para script_text: 80-160 palabras, 1ª persona, ritmo, transiciones naturales.
REGLAS para direction_notes: 1-3 indicaciones entre corchetes.`

  const userPrompt = `Lanzamiento "${ctx.nombre_evento}".
Promesa: ${ctx.promesa || '(no especificada)'}.
Transformación: ${ctx.transformacion || '(no especificada)'}.
Formato: ${ctx.formato} de ${ctx.duracion_dias} días.
Precio final: ${ctx.precio_final ?? '(no fijado)'}.
Cart open: ${ctx.cart_open_days} días.
Headline oferta: ${ctx.headline_oferta || '(generar coherente)'}.
Problema del avatar: ${ctx.problema || '(generar coherente)'}.
Solución / método: ${ctx.solucion || '(generar coherente)'}.
Garantía: ${ctx.garantia || '(generar genérica de 14 días)'}.
CTA principal: ${ctx.cta || '(generar coherente)'}.

Genera EXACTAMENTE ${plan.length} slides para la fase "${phase}". Mantén las posiciones tal cual:

${planLines}

Devuelve un JSON con un array \`slides\` de ${plan.length} objetos, cada uno con: { position, audience_text, script_text, duration_estimate, direction_notes }.`

  // Hasta 2 intentos por fase si llega corto
  const target = plan.length
  let lastSlides: GeneratedPhase['slides'] = []
  let lastError: string | undefined
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const callResult = await generateObject({
        model: pickModel('sonnet'),
        schema: generatedPhaseSchema,
        system: systemPrompt,
        prompt:
          attempt === 1
            ? userPrompt
            : userPrompt +
              `\n\n⚠ Reintento: la respuesta anterior tenía ${lastSlides.length}/${target} slides. Devuelve EXACTAMENTE ${target} objetos.`,
        temperature: 0.7,
      })
      const out = callResult.object as GeneratedPhase
      lastSlides = out.slides
      if (lastSlides.length >= target) {
        return { success: true, slides: lastSlides }
      }
    } catch (e) {
      lastError = e instanceof Error ? e.message : String(e)
    }
  }

  if (lastSlides.length === 0) {
    return { success: false, slides: [], error: lastError ?? 'sin respuesta' }
  }
  // Si tenemos algo (parcial), lo devolvemos como success — el caller hace
  // best-effort con lo disponible y los slides faltantes quedan vacíos.
  return { success: true, slides: lastSlides }
}

// ─── Refinar guión de un slide concreto ────────────────────────────────────

export async function refinarGuionSlide(
  slideId: string,
  directive?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient()
    const { data: slide } = await supabase
      .from('slides')
      .select('*, slide_decks!inner(launch_id)')
      .eq('id', slideId)
      .maybeSingle()
    if (!slide) return { success: false, error: 'Slide no encontrado' }

    const refineSchema = z.object({
      script_text: z.string().describe('Nuevo guión, 80-160 palabras, 1ª persona.'),
      direction_notes: z.string().describe('Indicaciones de dirección en corchetes.'),
      duration_estimate: z.string(),
    })

    const { object } = await generateObject({
      model: pickModel('sonnet'),
      schema: refineSchema,
      system: GUION_GUIDELINES,
      prompt: `Refina el guión del siguiente slide.

Función narrativa: ${slide.function_label}
Fase: ${slide.phase}
Lo que ve la audiencia: ${slide.audience_text}
Guión actual: ${slide.script_text}
${directive ? `Directiva del usuario: ${directive}` : ''}

Devuelve script_text (nuevo guión, 80-160 palabras), direction_notes y duration_estimate.`,
      temperature: 0.7,
    })

    const { error } = await supabase
      .from('slides')
      .update({
        script_text: object.script_text,
        direction_notes: object.direction_notes,
        duration_estimate: object.duration_estimate,
        updated_at: new Date().toISOString(),
      })
      .eq('id', slideId)
    if (error) throw error

    revalidatePath('/slides')
    return { success: true }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Error' }
  }
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function chunk<T>(arr: T[], n: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n))
  return out
}

/**
 * Cuando la IA devuelve `position` que no coincide con el plan, hacemos
 * fallback emparejando por orden dentro de la fase.
 */
function pickByPlanIndex(
  generated: GeneratedPhase['slides'],
  planSlide: PlannedSlide,
  fullPlan: typeof DECK_PLAN
): GeneratedPhase['slides'][number] | undefined {
  const planSamePhase = fullPlan.filter((p) => p.phase === planSlide.phase)
  const idxInPhase = planSamePhase.findIndex((p) => p.position === planSlide.position)
  if (idxInPhase < 0) return undefined
  return generated[idxInPhase]
}

// (DECK_TOTAL se importa directamente desde '../prompts/structure' donde se
//  necesite — los archivos 'use server' no pueden re-exportar constantes
//  no-async.)

// (El antiguo `pickCreatorPhotoForFunction` que solo copiaba la URL de la
//  foto subida al campo `image_url` del slide ha sido sustituido por
//  generación image-to-image con `creatorImageGenerator.ts`. Ver el bloque
//  "Plan de imágenes del creador" más arriba.)
