// Tipos y planificadores de escenas para `creatorImageGenerator`.
//
// Vive en un archivo aparte (sin 'use server') porque los archivos con esa
// directiva solo pueden exportar funciones async. Estos planners son puras
// transformaciones de input → params, sin I/O — no deben ser server actions.

export type CreatorImageStyle = 'professional' | 'lifestyle' | 'speaking' | 'working'

export type AspectRatio = '16:9' | '4:3' | '1:1' | '3:2' | '2:3' | '3:4' | '4:5'

export interface CreatorImageParams {
  /** URL de la foto subida en el onboarding (close, medium o full según escena). */
  creatorPhotoUrl: string | null
  /** Descripción de la escena en INGLÉS (los modelos rinden mejor en inglés). */
  scene: string
  /** Estilo general — afecta iluminación + framing del prompt. */
  style: CreatorImageStyle
  /** Color de marca para detalles del fondo (acentos, props). */
  brandColor?: string
  /** launchId para organizar el Storage. */
  launchId: string
  /**
   * Identificador estable de la escena ("slide-{slide_id}", "landing-hero"…).
   *
   * IMPORTANTE: este slug se usa como **path determinista** en Storage. Si
   * dos llamadas comparten el mismo slug, la 2ª usa el caché de la 1ª (no
   * regenera). Para forzar regeneración, pasar `forceRegen: true` o cambiar
   * el slug.
   */
  slug: string
  /** Aspect ratio. Default 16:9 (slides). Para hero portrait usa 3:4. */
  aspectRatio?: AspectRatio
  /** Si es true, ignora el caché de Storage y regenera. */
  forceRegen?: boolean
  /**
   * PASA EL PROMPT TAL CUAL.
   *
   * Sin esto, el generador reescribe la petición como un RETRATO de una
   * persona y prohíbe todo el texto de la imagen. Va perfecto para las
   * escenas del creador, y es justo lo contrario de lo que necesita un
   * mockup: ahí lo que manda es un objeto con una pantalla dentro.
   *
   * Con `literal`, `scene` viaja entera y sin tocar. Si además hay foto,
   * se añade una sola línea: que la persona de la pantalla sea ESA.
   */
  literal?: boolean
  /**
   * ALTA cuando en la imagen aparece la CARA de la persona.
   *
   * El modelo rápido sirve de sobra para un portátil o un icono. Para
   * una cara no: es lo único de la presentación que la sala conoce, y
   * un parecido a medias se nota antes que cualquier otro defecto. Sale
   * unas tres veces más caro y en esas seis láminas lo vale.
   */
  calidad?: 'rapida' | 'alta'
}

export interface CreatorImageResult {
  url: string | null
  /** Para diagnóstico — qué modelo respondió. */
  provider?: string
  error?: string
  /** True si fue text-to-image puro porque el creador no había subido fotos. */
  fallbackToGeneric?: boolean
  /** True si la imagen vino del caché (no se llamó a la IA). */
  cached?: boolean
  /**
   * True si el fallo es por créditos agotados / API key inválida en
   * OpenRouter. El servidor loguea con `console.warn`; el cliente decide
   * si lo muestra como banner accionable o como placeholder gris.
   */
  silent?: boolean
}

export interface PredefinedSceneInput {
  launchId: string
  creatorPhotoCloseUrl: string | null
  creatorPhotoMediumUrl: string | null
  creatorPhotoFullUrl: string | null
  brandColor?: string
}

// ─── Categorías genéricas de slide ──────────────────────────────────────────
//
// Todo el sistema de imágenes parte de aquí. NO hay nombres de slide
// hardcodeados en otros archivos — solo matching parcial sobre las
// keywords de cada categoría. Funciona para cualquier nicho/cliente.
//
// CRITERIO ACTUAL (2026-04-28):
//   · CREATOR_SCENE — el slide habla DEL CREADOR EN PRIMERA PERSONA
//                     (su gancho, crisis, clímax, autoridad, transformación
//                      personal). Si subió fotos → image-to-image con
//                      fal.ai flux-kontext (mantiene la cara). Sin fotos →
//                      persona genérica con OpenRouter.
//   · CONTEXTUAL    — el slide habla de OTRAS personas (testimonios, casos
//                      de éxito, historias de clientes) o conceptos
//                      ambientales (problema, oportunidad, bienvenida).
//                      Siempre OpenRouter genérico.
//   · NO_IMAGE      — slide solo texto (precio, CTA, reglas, etc.).

export type SlideImageCategory = 'CREATOR_SCENE' | 'CONTEXTUAL' | 'NO_IMAGE'

const SLIDE_IMAGE_CATEGORIES: Record<SlideImageCategory, readonly string[]> = {
  CREATOR_SCENE: [
    'historia personal',
    'clímax',
    'climax',
    'autoridad',
    'puente',
    'cierre poder',
    'quien guia',
    'quién guía',
    'gancho',
    'crisis',
    'transformacion personal',
    'transformación personal',
  ],
  CONTEXTUAL: [
    'historia de',
    'historia:',
    'testimonio',
    'caso de',
    'bienvenida',
    'problema',
    'oportunidad',
    'busqueda desesperada',
    'búsqueda desesperada',
    'conflicto',
  ],
  NO_IMAGE: [
    'cta',
    'precio',
    'garantia',
    'garantía',
    'entregables',
    'bonus',
    'reglas',
    'intro clave',
    'avatar',
    'hype',
    'logistica',
    'logística',
    'falsas creencias',
    'objeciones',
    'takeaway',
  ],
}

/**
 * Clasifica un slide por su `function_label` (matching parcial,
 * case-insensitive).
 *
 * Orden de prioridad cuando matchea varias categorías:
 *   NO_IMAGE > CREATOR_SCENE > CONTEXTUAL.
 * Esto evita que un "CTA Historia" caiga en CREATOR_SCENE — un call-to-
 * action es siempre NO_IMAGE aunque incluya la palabra "historia".
 *
 * Default cuando no encaja en ninguna: `CONTEXTUAL` (cambio respecto al
 * comportamiento anterior). Razón: si la IA inventa un label nuevo nos
 * sale algún slide con imagen de apoyo — preferible a un slide vacío.
 */
export function categorizeSlide(functionLabel: string): SlideImageCategory {
  const fn = functionLabel.toLowerCase()
  for (const kw of SLIDE_IMAGE_CATEGORIES.NO_IMAGE) {
    if (fn.includes(kw)) return 'NO_IMAGE'
  }
  for (const kw of SLIDE_IMAGE_CATEGORIES.CREATOR_SCENE) {
    if (fn.includes(kw)) return 'CREATOR_SCENE'
  }
  for (const kw of SLIDE_IMAGE_CATEGORIES.CONTEXTUAL) {
    if (fn.includes(kw)) return 'CONTEXTUAL'
  }
  return 'CONTEXTUAL'
}

// ─── SlideSceneKey ──────────────────────────────────────────────────────────

export type SlideSceneKey =
  | 'historia_gancho'
  | 'historia_crisis'
  | 'historia_climax'
  | 'historia_puente'
  | 'clave_historia_dinamica'
  | 'cierre_poder'

// ─── Planners de LANDING ────────────────────────────────────────────────────

/**
 * Escenas para la LANDING. Todas usan `creator_photo_close_url` (primer
 * plano) como referencia: los modelos face-aware (InstantID, PhotoMaker)
 * funcionan mucho mejor con un primer plano frontal que con un medio
 * plano — pueden extraer face landmarks con mucha más precisión.
 *
 * Aspect ratios para el render final (CSS object-cover en el cliente):
 *   · Hero        → 3:4 (vertical)
 *   · Sobre mí    → 4:3 (horizontal)
 *   · CTA / Urg.  → 16:9
 */
export function planLandingScenes(
  input: PredefinedSceneInput
): Record<'hero' | 'sobre_mi' | 'cta_intermedio', CreatorImageParams> {
  // Para face fidelity, SIEMPRE usamos close primero. Si no existe, fallback
  // razonable a medium o full.
  const ref =
    input.creatorPhotoCloseUrl ??
    input.creatorPhotoMediumUrl ??
    input.creatorPhotoFullUrl ??
    null
  const brandClause = input.brandColor
    ? `, clean gradient background matching brand color ${input.brandColor}`
    : ', clean gradient background'

  return {
    hero: {
      launchId: input.launchId,
      slug: 'landing-hero',
      creatorPhotoUrl: ref,
      style: 'professional',
      brandColor: input.brandColor,
      aspectRatio: '3:4',
      scene: `same person standing confidently, professional attire${brandClause}, direct eye contact with camera, professional headshot style, no text`,
    },
    sobre_mi: {
      launchId: input.launchId,
      slug: 'landing-sobre-mi',
      creatorPhotoUrl: ref,
      style: 'lifestyle',
      brandColor: input.brandColor,
      aspectRatio: '4:3',
      scene:
        'same person in a warm modern home office setting, smiling naturally, bookshelves in background, approachable and expert energy, soft natural lighting, no text',
    },
    cta_intermedio: {
      launchId: input.launchId,
      slug: 'landing-cta-intermedio',
      creatorPhotoUrl: ref,
      style: 'lifestyle',
      brandColor: input.brandColor,
      aspectRatio: '16:9',
      scene:
        'same person looking thoughtful and empathetic, slightly concerned expression, neutral background, connecting with the viewer, no text',
    },
  }
}

// ─── Planners de SLIDES ─────────────────────────────────────────────────────

interface SlidePlanInput extends PredefinedSceneInput {
  /**
   * Texto narrativo del slide (audience_text). Solo se usa para
   * `clave_historia_dinamica` — el resto tiene escena fija.
   */
  audienceText?: string
  /** function_label original — útil para componer prompt dinámico. */
  functionLabel?: string
  /** Slide ID — se usa como cache key estable en Storage. */
  slideId: string
}

const SCENE_PROMPTS: Record<SlideSceneKey, string> = {
  historia_gancho:
    'same person looking exhausted and overwhelmed at a messy desk late at night, laptop open, sticky notes everywhere, dim lamp light, stressed and tired expression, cinematic photography, no text',
  historia_crisis:
    'same person sitting on floor looking defeated, papers scattered around, head in hands, dramatic side lighting, emotional and raw moment, cinematic photography, no text',
  historia_climax:
    'same person standing confidently outdoors in golden hour light, relaxed smile, successful and free energy, arms open, cinematic photography, no text',
  historia_puente:
    'same person smiling warmly at camera in a bright modern workspace, laptop open, coffee cup, plants, productive and happy atmosphere, cinematic photography, no text',
  clave_historia_dinamica: '', // se compone dinámicamente abajo
  cierre_poder:
    'same person on a stage with spotlight, arms raised, audience applauding in background, triumphant and energetic, cinematic photography, no text',
}

const SCENE_STYLE: Record<SlideSceneKey, CreatorImageStyle> = {
  historia_gancho: 'lifestyle',
  historia_crisis: 'lifestyle',
  historia_climax: 'lifestyle',
  historia_puente: 'lifestyle',
  clave_historia_dinamica: 'lifestyle',
  cierre_poder: 'speaking',
}

/**
 * Construye el prompt para los slides "Clave N: Historia" combinando el
 * tema de la clave (extraído del audience_text) + plantilla "same person
 * as protagonist".
 */
function buildClaveHistoriaPrompt(input: SlidePlanInput): string {
  const tema = (input.audienceText ?? '')
    .replace(/<[^>]*>/g, ' ') // quitar HTML si lo hay
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 220)
  const fnHint = input.functionLabel ? ` (slide topic: ${input.functionLabel})` : ''
  const topicHint = tema ? ` Topic context: ${tema}.` : ''
  return `Cinematic narrative photography for a key concept slide${fnHint}.${topicHint} same person as the protagonist of the scene, expressive body language that illustrates the concept, environmental storytelling with subtle props, soft cinematic lighting, no text, no signs, no captions, no logos.`
}

export function planSlideScene(
  key: SlideSceneKey,
  input: SlidePlanInput
): CreatorImageParams {
  // Face-aware models (InstantID, PhotoMaker) funcionan MUCHO mejor con un
  // primer plano frontal que con medio plano. Usamos close primero; medium
  // y full quedan de fallback solo si el usuario no subió close.
  const ref =
    input.creatorPhotoCloseUrl ??
    input.creatorPhotoMediumUrl ??
    input.creatorPhotoFullUrl ??
    null

  const scene =
    key === 'clave_historia_dinamica'
      ? buildClaveHistoriaPrompt(input)
      : SCENE_PROMPTS[key]

  return {
    launchId: input.launchId,
    // Slug estable basado en slideId — caché en Storage es determinista.
    // Si el usuario hace "Regenerar" pasamos forceRegen al servicio.
    slug: `slide-${input.slideId}`,
    creatorPhotoUrl: ref,
    scene,
    style: SCENE_STYLE[key],
    brandColor: input.brandColor,
    aspectRatio: '16:9',
  }
}

/**
 * Mapea `function_label` → SlideSceneKey o null.
 *
 * Solo devuelve un SlideSceneKey si el slide cae en categoría
 * `CREATOR_SCENE`. Para CONTEXTUAL (testimonio, problema, oportunidad…)
 * y NO_IMAGE devuelve null — esos no usan la cara del creador.
 *
 * El SlideSceneKey específico se decide por matching parcial dentro de
 * las keywords de CREATOR_SCENE — sigue siendo genérico (sin nombres
 * literales de slides concretos).
 */
export function mapSlideFunctionToScene(
  functionLabel: string
): SlideSceneKey | null {
  if (categorizeSlide(functionLabel) !== 'CREATOR_SCENE') return null

  const fn = functionLabel.toLowerCase()

  // 4 momentos narrativos del arco de Historia (matching parcial, no
  // requiere que el label diga literalmente "Historia personal: …").
  if (/gancho|contexto|introducci/.test(fn)) return 'historia_gancho'
  if (/crisis|conflicto|b[úu]squeda/.test(fn)) return 'historia_crisis'
  if (/cl[íi]max|autoridad|triunfo/.test(fn)) return 'historia_climax'
  if (/puente|transici/.test(fn)) return 'historia_puente'

  // "Clave N" con contenido narrativo (la categorización ya garantizó
  // CREATOR_SCENE, así que solo necesitamos confirmar que es una clave).
  if (/clave\s*\d/.test(fn)) return 'clave_historia_dinamica'

  // Cierre de poder / cierre final
  if (/cierre/.test(fn)) return 'cierre_poder'

  // Fallback razonable para CREATOR_SCENE no encajado: clímax (energía
  // positiva, plano frontal) — funciona bien para "Quién guía", "Sobre
  // mí", "Autoridad", "Transformación" sin variantes específicas.
  return 'historia_climax'
}
