/**
 * AGENTE: post-ads-architect
 *
 * Genera ANUNCIOS Meta Ads (texto largo en feed IG/FB) usando los
 * frameworks de copy probados: PAS, AIDA, BAB (Before-After-Bridge)
 * y 4U. Cada anuncio:
 *   - Headline ≤ 8 palabras que detiene scroll
 *   - Body 3-6 líneas siguiendo UN framework
 *   - Visual brief: tipo de creativo + descripción detallada
 *   - Segmentación post-Andromeda (octubre 2025): intereses,
 *     comportamientos, advantage+ audiences
 *
 * Genera un set de N anuncios con distintos ÁNGULOS y FRAMEWORKS para
 * testear A/B y encontrar el ganador.
 */

import { z } from 'zod'
import { generateObjectWithMetodologia } from '@/features/ai/services/callWithMetodologia'
import type { LaunchContext } from '@/features/ai/types'
import { buildPromiseFormulaConstraint } from '@/features/launch/prompts/promiseFormula'
import { loadCaptacionMethodology } from './captacionMethodology'

export const COPY_FRAMEWORKS = ['pas', 'aida', 'bab', 'cuatro_u'] as const
export type CopyFramework = (typeof COPY_FRAMEWORKS)[number]

export const ANGLE_TYPES = [
  'emocional',
  'racional_datos',
  'social_identidad',
  'aspiracional',
  'aversion_perdida',
] as const
export type AngleType = (typeof ANGLE_TYPES)[number]

export const CREATIVE_TYPES = ['video', 'imagen', 'carrusel'] as const

export const visualBriefSchema = z.object({
  type: z.enum(CREATIVE_TYPES),
  /** Brief textual del visual — describir como si fuera un brief al diseñador. */
  brief: z
    .string()
    .describe(
      'Brief detallado: si video → primeros 3s + duración (15/30/60s) + plano + persona en cámara; si imagen → composición + texto overlay + paleta; si carrusel → número de slides + qué dice cada una.'
    ),
  /**
   * Escena en INGLÉS lista para el generador de imágenes (Gemini Flash Image).
   * SOLO se rellena cuando type === 'imagen'. Describe a la persona en una
   * situación concreta (no incluye texto overlay; no menciona la marca).
   * Ejemplo: "professional creator working with a laptop in a sunny home
   * office, golden hour light, plants in the background".
   */
  image_scene_en: z
    .string()
    .optional()
    .describe(
      'Escena en inglés (3-5 frases) que se usará para generar la imagen REAL con la foto del creador como referencia. SOLO cuando type === "imagen". Sin texto overlay, sin signos.'
    ),
  /** URL de la imagen real generada — se rellena POSTeriormente al call de IA. */
  image_url: z
    .string()
    .nullable()
    .optional()
    .describe('Rellenado después de la generación. Null mientras se genera.'),
})

export const segmentationSchema = z.object({
  edad_min: z.number().int().describe('Edad mínima del público objetivo. Entre 18 y 65.'),
  edad_max: z.number().int().describe('Edad máxima del público objetivo. Entre 18 y 65.'),
  generos: z
    .array(z.enum(['mujer', 'hombre', 'todos']))
    .describe('["todos"] si el avatar no segmenta por género.'),
  intereses: z
    .array(z.string())
    .describe(
      'Intereses Meta válidos (que existen en el ad manager). MÍNIMO 3 y máximo 8 items. Sin slashes ni mayúsculas raras.'
    ),
  comportamientos: z
    .array(z.string())
    .describe(
      'Comportamientos Meta o públicos personalizados sugeridos. 0-4 items.'
    ),
  advantage_plus: z
    .boolean()
    .describe(
      'Si es true, sugiere usar Advantage+ Audience (Meta amplía automáticamente). Recomendado para presupuestos >€20/día tras Andromeda 2025.'
    ),
})

export const metaAdSchema = z.object({
  headline: z
    .string()
    .describe(
      'Headline de 4-8 palabras. Detiene scroll. SIN clichés tipo "Descubre el secreto…".'
    ),
  framework: z
    .string()
    .describe('Uno de los 4 frameworks (COPY_FRAMEWORKS).'),
  angle: z
    .string()
    .describe('Uno de los 5 ángulos (ANGLE_TYPES).'),
  body: z
    .string()
    .describe(
      'Texto del cuerpo. 3-6 líneas siguiendo el framework. Cada línea ≤ 18 palabras. Sin emojis decorativos. Termina con CTA implícito o explícito al evento gratuito.'
    ),
  cta_text: z
    .string()
    .describe(
      'Texto del botón CTA Meta (corto). Ej. "Más información", "Apúntate", "Reservar plaza".'
    ),
  visual: visualBriefSchema,
  segmentation: segmentationSchema,
  rationale: z
    .string()
    .describe(
      'Por qué este ángulo + framework para este avatar. 1-2 frases. Pensado para que el creador entienda qué está testeando.'
    ),
})
export type MetaAd = z.infer<typeof metaAdSchema>

export const metaAdSetSchema = z.object({
  ads: z
    .array(metaAdSchema)
    .describe(
      'Set de 3-5 anuncios con DIFERENTES ángulos y frameworks para A/B test. MÍNIMO 3 obligatorio.'
    ),
})
export type MetaAdSet = z.infer<typeof metaAdSetSchema>

export interface GenerateMetaAdsInput {
  ctx: LaunchContext
  /** Cuántos anuncios generar. Por defecto 3. */
  count?: 3 | 4 | 5
}

export async function generateMetaAdSet(
  input: GenerateMetaAdsInput
): Promise<MetaAdSet> {
  const { ctx, count = 3 } = input
  const metodologia = await loadCaptacionMethodology()

  const systemRole = `Eres "post-ads-architect", un agente especializado en escribir
anuncios Meta Ads (Facebook + Instagram feed) para llevar tráfico al
EVENTO GRATUITO del lanzamiento. NO vendes el programa de pago; vendes
LA INSCRIPCIÓN al evento.

REGLAS INVIOLABLES:
1. Cada anuncio del set usa un framework DISTINTO (pas, aida, bab,
   cuatro_u) y un ángulo DISTINTO (emocional, racional, social,
   aspiracional, aversión).
2. Headline ≤ 8 palabras. Detiene scroll. Sin "Descubre el secreto…",
   "Cambia tu vida", "Atención emprendedores…" — clichés muertos en
   2025-2026.
3. Body en líneas cortas (≤ 18 palabras cada una). El framework se
   nota: si dices que es PAS, el body tiene Problema→Agitación→
   Solución claramente identificables.
4. Visual brief CONCRETO:
   - Si video: primeros 3s específicos + duración 15/30/60s + plano +
     persona en cámara, vestuario, escenario.
   - Si imagen: composición exacta + texto overlay + paleta de colores
     del brand. ADEMÁS rellena "image_scene_en" con una escena en INGLÉS
     describiendo a la persona en una situación concreta — esa escena
     se usará automáticamente para generar la imagen REAL con la foto
     del creador como referencia (image-to-image, face preservation).
     La escena NO incluye texto overlay ni signos.
   - Si carrusel: número exacto de slides + qué dice cada una.
5. Segmentación: edad realista, intereses Meta VÁLIDOS (que existen
   en ad manager), 3-8 items. NO inventes intereses.
6. Si presupuesto típico del creador es >€20/día, marca
   advantage_plus: true (post-Andromeda 2025 es lo que mejor funciona).
7. SIN precios numéricos del producto. SIN "membresía", "mensualidad",
   "programa". Solo se vende el evento gratuito.

${buildPromiseFormulaConstraint('evento')}

CONTEXTO METODOLÓGICO (referencia canónica):
${metodologia}`

  const userPrompt = `Genera un set de ${count} anuncios Meta Ads para promocionar el evento
gratuito del lanzamiento. CADA anuncio con framework + ángulo
distintos para A/B test.

CONTEXTO DEL LANZAMIENTO:
- Avatar: ${ctx.avatar_breve ?? ctx.nicho ?? '—'}
- Resultado prometido: ${ctx.resultado_prometido ?? '—'}
- Tono de marca: ${ctx.tono ?? 'cercano_divertido'}
- Nombre del evento: ${ctx.event_name ?? '—'}
- Promesa del evento: ${ctx.event_promise ?? '—'}
- Nicho: ${ctx.nicho ?? '—'}

Devuelve el JSON conforme al schema.`

  return generateObjectWithMetodologia({
    schema: metaAdSetSchema,
    systemRole,
    userPrompt,
    pdfs: [],
  })
}
