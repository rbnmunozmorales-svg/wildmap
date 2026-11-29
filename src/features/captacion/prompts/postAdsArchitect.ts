/**
 * AGENTE: post-ads-architect
 *
 * Genera ANUNCIOS Meta Ads para llevar tráfico al evento gratuito.
 * Output:
 *   - reels[3]: anuncios tipo video (reel), con guion de 1 minuto
 *   - posts[3]: anuncios tipo post estático (imagen), headline+body+visual
 *
 * Cada anuncio tiene framework + ángulo INTERNOS (PAS/AIDA/BAB/4U)
 * usados solo para construir, pero la UI NO los muestra al usuario —
 * el usuario solo ve el copy y el visual.
 */

import { z } from 'zod'
import { generateObjectWithMetodologia } from '@/features/ai/services/callWithMetodologia'
import type { LaunchContext } from '@/features/ai/types'
import { buildPromiseFormulaConstraint } from '@/features/launch/prompts/promiseFormula'
import { loadCaptacionMethodology } from './captacionMethodology'
import { bloqueMarcaInterna } from './marcaInterna'
import { ESTILO_DE_GUION, ESTILO_DE_PIE } from './estiloEscritura'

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

// ─────────────────────────────────────────────────────────────────────
// Segmentación (común a reels y posts)
// ─────────────────────────────────────────────────────────────────────

export const segmentationSchema = z.object({
  edad_min: z.number().describe('Edad mínima del público objetivo. Entre 18 y 65.'),
  edad_max: z.number().describe('Edad máxima del público objetivo. Entre 18 y 65.'),
  generos: z
    .array(z.enum(['mujer', 'hombre', 'todos']))
    .describe('["todos"] si el avatar no segmenta por género.'),
  intereses: z
    .array(z.string())
    .describe(
      'Intereses Meta válidos (que existen en el ad manager). 3-8 items. Sin slashes ni mayúsculas raras.'
    ),
  comportamientos: z
    .array(z.string())
    .describe(
      'Comportamientos Meta o públicos personalizados sugeridos. 0-4 items.'
    ),
  advantage_plus: z
    .boolean()
    .describe(
      'true si conviene Advantage+ Audience (post-Andromeda 2025 funciona mejor con presupuestos >€20/día).'
    ),
})

// ─────────────────────────────────────────────────────────────────────
// REEL AD — anuncio en formato vídeo de 1 minuto
// ─────────────────────────────────────────────────────────────────────

export const reelAdSchema = z.object({
  framework: z
    .string()
    .describe('Uno de los 4 frameworks internos (COPY_FRAMEWORKS). USO INTERNO — la UI no lo muestra.'),
  angle: z
    .string()
    .describe('Uno de los 5 ángulos internos (ANGLE_TYPES). USO INTERNO — la UI no lo muestra.'),
  headline: z
    .string()
    .describe(
      'Headline de 4-8 palabras. Aparece como copy del feed encima del vídeo. SIN clichés.'
    ),
  primary_text: z
    .string()
    .describe(
      'Texto del feed, encima del vídeo. La PRIMERA LÍNEA va sola y engancha. Después una línea en blanco y el resto en bloques de una o dos líneas, separados por líneas en blanco. Cada línea ≤ 14 palabras. Nunca un párrafo seguido. Sin emojis decorativos.'
    ),
  script: z
    .string()
    .describe(
      'GUION del vídeo, 130-160 palabras (≈1 minuto). ESCRITO EN LÍNEAS CORTAS, una idea por línea, con una LÍNEA EN BLANCO entre cada tiempo del guion. Nunca un párrafo seguido: se descarta. Empieza con un primer segundo que detiene el scroll y termina con la frase puente al evento. Sin etiquetas de escena. El CTA va aparte.'
    ),
  filming_notes: z
    .string()
    .describe(
      'Indicaciones de grabación: plano, vestuario, primeros 3 segundos, cortes sugeridos. 2-3 frases.'
    ),
  cta_text: z
    .string()
    .describe(
      'Texto del botón CTA Meta (corto). Ej. "Más información", "Apúntate", "Reservar plaza".'
    ),
  segmentation: segmentationSchema,
})
export type ReelAd = z.infer<typeof reelAdSchema>

// ─────────────────────────────────────────────────────────────────────
// POST AD — anuncio en formato imagen estática
// ─────────────────────────────────────────────────────────────────────

export const postAdSchema = z.object({
  framework: z
    .string()
    .describe('Uno de los 4 frameworks internos (COPY_FRAMEWORKS). USO INTERNO — la UI no lo muestra.'),
  angle: z
    .string()
    .describe('Uno de los 5 ángulos internos (ANGLE_TYPES). USO INTERNO — la UI no lo muestra.'),
  headline: z
    .string()
    .describe('Headline 4-8 palabras. Detiene scroll. Sin clichés.'),
  body: z
    .string()
    .describe(
      'Cuerpo del anuncio. 3-6 líneas cortas. Cada línea ≤ 18 palabras. Termina con CTA implícito al evento gratuito.'
    ),
  cta_text: z
    .string()
    .describe('Texto del botón CTA Meta (corto).'),
  image_brief: z
    .string()
    .describe(
      'Brief de la imagen: composición + paleta + qué se ve. La imagen NO lleva texto overlay — el copy va aparte.'
    ),
  image_scene_en: z
    .string()
    .describe(
      'Escena en INGLÉS (3-5 frases) para generar la imagen con la foto del creador como referencia. SIN texto overlay, SIN signos. Ejemplo: "professional creator working with a laptop in a sunny home office, golden hour light, plants in the background".'
    ),
  image_url: z
    .string()
    .nullable()
    .optional()
    .describe('Rellenado después de la generación. Null mientras se genera.'),
  segmentation: segmentationSchema,
})
export type PostAd = z.infer<typeof postAdSchema>

// ─────────────────────────────────────────────────────────────────────
// SET COMPLETO — 3 reels + 3 posts
// ─────────────────────────────────────────────────────────────────────

export const metaAdSetSchema = z.object({
  reels: z
    .array(reelAdSchema)
    .describe(
      'EXACTAMENTE 3 anuncios tipo VÍDEO (reel) con frameworks y ángulos distintos para A/B testing.'
    ),
  posts: z
    .array(postAdSchema)
    .describe(
      'EXACTAMENTE 3 anuncios tipo POST estático (imagen) con frameworks y ángulos distintos para A/B testing.'
    ),
})
export type MetaAdSet = z.infer<typeof metaAdSetSchema>

// Tipo "ad genérico" útil cuando se itera por encima — retrocompat.
export type MetaAd = ReelAd | PostAd

export interface GenerateMetaAdsInput {
  ctx: LaunchContext
}

export async function generateMetaAdSet(
  input: GenerateMetaAdsInput
): Promise<MetaAdSet> {
  const { ctx } = input
  const metodologia = await loadCaptacionMethodology()

  const systemRole = `Eres "post-ads-architect", un agente especializado en escribir
anuncios Meta Ads (Facebook + Instagram) para llevar tráfico al
EVENTO GRATUITO del lanzamiento. NO vendes el programa de pago; vendes
LA INSCRIPCIÓN al evento.

GENERAS DOS SETS:
- 3 REELS (vídeo de ~1 minuto): cada uno con headline, primary_text
  (lo que se ve encima del vídeo), script (el guion del vídeo en sí,
  130-160 palabras = 1 minuto narrativo continuo), filming_notes y
  segmentación.
- 3 POSTS (imagen estática): cada uno con headline, body, brief de
  imagen + escena en inglés (image_scene_en) que usará el generador
  de imágenes con la foto del creador, y segmentación.

REGLAS INVIOLABLES:
1. Cada anuncio (reel o post) usa un framework DISTINTO de los 4
   internos (pas, aida, bab, cuatro_u) y un ángulo DISTINTO de los 5
   (emocional, racional, social, aspiracional, aversión). Los campos
   \`framework\` y \`angle\` se devuelven SIEMPRE pero son USO INTERNO
   — la UI no los muestra al usuario. Sirven para que el set sea
   variado.
2. Headline ≤ 8 palabras. Detiene scroll. Sin "Descubre el secreto…",
   "Cambia tu vida", "Atención emprendedores…" — clichés muertos en
   2025-2026.
3. Reels: el \`script\` es un GUION NARRATIVO CONTINUO de 130-160
   palabras = ~1 minuto. NO uses etiquetas "Beat 1/Beat 2". Texto
   fluido, conversacional, como si lo leyeras en cámara de un tirón.
   Las indicaciones de cámara van en \`filming_notes\` — aparte.
4. Posts: el \`image_brief\` describe la composición sin texto overlay.
   El \`image_scene_en\` describe en INGLÉS la escena de la persona
   (3-5 frases) para que el generador de imágenes la use con la foto
   del creador. NO incluyas texto overlay ni signos en image_scene_en.
5. Segmentación: edad realista, intereses Meta VÁLIDOS (existen en
   ad manager), 3-8 items. NO inventes intereses.
6. Si el presupuesto típico del creador supera €20/día, marca
   advantage_plus: true.
7. SIN precios numéricos del producto. SIN "membresía", "mensualidad",
   "programa". Solo se vende el evento gratuito.
8. PROHIBIDO inventar testimonios, citas, casos reales, cifras de
   resultados específicas, nombres de personas o frases atribuidas
   a alumnos/clientes. El creador puede no tener casos aún. Si
   necesitas reforzar credibilidad usa: tu experiencia como creador,
   principios del método, datos verificables del nicho.

${buildPromiseFormulaConstraint('evento')}

CONTEXTO METODOLÓGICO (referencia canónica):
${bloqueMarcaInterna(ctx)}

${ESTILO_DE_GUION}

Y PARA LOS TEXTOS QUE NO SON GUION:
${ESTILO_DE_PIE}

CONTEXTO METODOLÓGICO (referencia canónica):
${metodologia}`

  const userPrompt = `Genera el set de anuncios Meta para promocionar el evento gratuito.
Devuelves DOS arrays en el JSON: \`reels\` (3 anuncios vídeo) y
\`posts\` (3 anuncios imagen estática). Cada uno con framework y
ángulo INTERNOS distintos.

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
