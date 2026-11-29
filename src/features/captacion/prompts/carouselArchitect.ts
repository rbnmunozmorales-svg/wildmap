/**
 * AGENTE: carousel-architect
 *
 * Construye CARRUSELES orgánicos para Instagram/LinkedIn que
 * complementan los reels en el calendario (reparto 80% reels / 20%
 * carruseles). Cada carrusel:
 *   - 6-8 slides
 *   - Slide 1 = HOOK (visual + texto corto que detiene scroll)
 *   - Slide 2-N = desarrollo (un punto por slide, lo más simple posible)
 *   - Última slide = CTA al evento gratuito
 *
 * Pack: 3 carruseles iniciales con estructuras DISTINTAS:
 *   1. lista_de_errores (top 5 errores que comete tu avatar)
 *   2. paso_a_paso (cómo hacer X en N pasos)
 *   3. antes_vs_despues (situación inicial → método → resultado)
 */

import { z } from 'zod'
import { generateObjectWithMetodologia } from '@/features/ai/services/callWithMetodologia'
import type { LaunchContext } from '@/features/ai/types'
import { buildPromiseFormulaConstraint } from '@/features/launch/prompts/promiseFormula'
import { loadCaptacionMethodology } from './captacionMethodology'
import { bloqueMarcaInterna } from './marcaInterna'
import { ESTILO_DE_PIE } from './estiloEscritura'
import { hookSchema, type Hook } from './hookMaster'

export const CAROUSEL_STRUCTURES = [
  'lista_de_errores',
  'paso_a_paso',
  'antes_vs_despues',
  'mitos_realidades',
  'lista_tips',
] as const
export type CarouselStructure = (typeof CAROUSEL_STRUCTURES)[number]

export const carouselSlideSchema = z.object({
  index: z
    .number()
    .describe('Número de slide (1 = portada/hook, último = CTA).'),
  role: z
    .string()
    .describe(
      'Función pedagógica de la slide: "hook" (slide 1), "punto" (slides intermedias), "cta" (última slide).'
    ),
  headline: z
    .string()
    .describe(
      'La frase de la slide, y punto. UNA sola frase, de 4 a 8 palabras. Nunca dos frases aquí. Se lee de un vistazo, en grande, sin acercarse al móvil.'
    ),
  body: z
    .string()
    .describe(
      'Segunda frase, y SOLO si el titular se queda cojo sin ella. Máximo 12 palabras y una sola frase. En la mayoría de las slides va vacío, y está bien que vaya vacío. En la slide 1 siempre vacío.'
    ),
  visual_note: z
    .string()
    .describe(
      'Brief visual de la slide: tipo (fondo de color sólido / foto del creador / ilustración / dato grande). Indica composición y paleta sugerida.'
    ),
})
export type CarouselSlide = z.infer<typeof carouselSlideSchema>

export const carouselSchema = z.object({
  hook: hookSchema.describe(
    'El gancho usado para la slide 1. Mismo formato que un hook de reel.'
  ),
  structure: z
    .string()
    .describe('Una de las 5 estructuras documentadas (CAROUSEL_STRUCTURES). USO INTERNO.'),
  topic: z.string().describe('Tema del carrusel en una frase corta.'),
  slides: z
    .array(carouselSlideSchema)
    .describe(
      'Entre 6 y 8 slides. La 1 es el gancho, la última el CTA. Cada slide intermedia dice UNA cosa y nada más.'
    ),
  caption: z
    .string()
    .describe(
      'Pie del post, ≤ 600 caracteres. La PRIMERA LÍNEA va sola y engancha en menos de 125 caracteres: es lo único que se ve antes del "ver más". Después una línea en blanco. El cuerpo, en bloques de una o dos líneas separados por líneas en blanco. La última línea, la llamada a la acción, sola. Nunca un párrafo seguido.'
    ),
  hashtags: z
    .array(z.string())
    .describe(
      'EXACTAMENTE 6 hashtags: 2 grandes, 2 medianos, 2 nicho. Sin "#".'
    ),
  cta: z
    .string()
    .describe(
      'CTA final ≤ 18 palabras (el texto que va en la última slide y se refuerza en la caption).'
    ),
})
export type Carousel = z.infer<typeof carouselSchema>

export const carouselPackSchema = z.object({
  carousels: z
    .array(carouselSchema)
    .describe(
      'Carruseles con estructuras DISTINTAS entre sí. La cantidad EXACTA la indica el userPrompt.'
    ),
})
export type CarouselPack = z.infer<typeof carouselPackSchema>

export interface BuildCarouselPackInput {
  ctx: LaunchContext
  /** Hooks ya generados — el agente toma N con kinds distintos para los N carruseles. */
  hooks?: Hook[]
  /** Cuántos carruseles generar. Por defecto 3. */
  count?: number
  /** Tópicos preasignados (uno por carrusel) — vienen del calendario. */
  topics?: string[]
}

export async function buildCarouselPack(
  input: BuildCarouselPackInput
): Promise<CarouselPack> {
  const { ctx, hooks, count = 3, topics } = input
  const metodologia = await loadCaptacionMethodology()

  const hookList =
    hooks && hooks.length
      ? hooks
          .slice(0, 6)
          .map(
            (h, i) =>
              `  ${i + 1}. (${h.kind}) "${h.text}" — gatillo ${h.neuro} — ${h.reason}`
          )
          .join('\n')
      : '(no hay hooks generados aún — invéntalos tú alineados con el avatar)'

  const systemRole = `Eres "carousel-architect", un agente especializado en construir
CARRUSELES orgánicos para Instagram/LinkedIn. Tu trabajo es diseñar
PACKS de 3 carruseles complementarios a los reels — distintos formatos
para no saturar el feed.

REGLAS INVIOLABLES:
1. Cada carrusel tiene 6-8 slides. Slide 1 = hook visual (texto MUY
   corto + visual fuerte). Slides 2-N-1 = desarrollo (UN punto por
   slide, una idea por slide, lo más simple posible — la gente
   desliza rápido). Última slide = CTA al evento gratuito.
2. Las 3 estructuras del pack DEBEN ser distintas (lista_de_errores,
   paso_a_paso, antes_vs_despues, mitos_realidades, lista_tips). NO
   repitas estructura dentro del mismo pack.
3. Texto de slide minimalista: \`headline\` siempre, \`body\` opcional
   y ≤ 25 palabras. NO metas párrafos largos en las slides — el
   carrusel se lee deslizando, no leyendo.
4. \`visual_note\` describe el tipo de fondo y composición de cada
   slide (sólido en color del brand, foto del creador, ilustración,
   dato destacado en grande). NO incluyas el texto en la nota visual
   — eso ya va en headline/body.
5. Voz directa al avatar — "tú", "lo que llevas intentando". Nunca
   "muchas personas", "hay gente que…".
6. PROHIBIDO inventar testimonios, casos reales, cifras concretas o
   nombres de alumnos. Si refuerzas credibilidad: experiencia propia
   del creador, principios del método, datos verificables del nicho.
7. La última slide es siempre un CTA al EVENTO GRATUITO (no al
   programa de pago). El \`cta\` se devuelve también en su campo
   propio para poder copiarlo a caption.
8. La caption respeta la regla 125: primeros 125 chars enganchan.
9. Hashtags: 2 grandes, 2 medianos, 2 nicho — sin "#".

${buildPromiseFormulaConstraint('evento')}

CONTEXTO METODOLÓGICO (referencia canónica):
${bloqueMarcaInterna(ctx)}

UN CARRUSEL SE ESCRIBE ASÍ, Y ESTO NO SE NEGOCIA
· Una slide, una idea, una frase. Como mucho dos frases contando el pie.
· Si una slide necesita explicarse, es que son dos slides.
· De 4 a 8 palabras en el titular. Si pasa de ahí, córtala.
· El pie de la slide va vacío en la mayoría. Vacío es la respuesta correcta,
  no un hueco por rellenar.
· Nada de párrafos, nada de comas encadenadas, nada de "y además".
· Se lee de pie, con una mano, pasando el dedo. Cada slide dura un segundo.

${ESTILO_DE_PIE}

CONTEXTO METODOLÓGICO (referencia canónica):
${metodologia}`

  const topicsBlock =
    topics && topics.length
      ? `\n\nTÓPICOS ASIGNADOS (uno por carrusel, en este orden — vienen del
calendario, respétalos):\n${topics
          .map((t, i) => `  ${i + 1}. ${t}`)
          .join('\n')}`
      : ''

  const userPrompt = `Genera un pack de ${count} CARRUSELES para Instagram/LinkedIn
para captación al evento gratuito. Cada carrusel con estructura DISTINTA.

CONTEXTO DEL LANZAMIENTO:
- Avatar: ${ctx.avatar_breve ?? ctx.nicho ?? '—'}
- Resultado prometido: ${ctx.resultado_prometido ?? '—'}
- Tono de marca: ${ctx.tono ?? 'cercano_divertido'}
- Nombre del evento: ${ctx.event_name ?? '—'}
- Promesa del evento: ${ctx.event_promise ?? '—'}
- Nicho: ${ctx.nicho ?? '—'}

HOOKS DISPONIBLES (puedes usar ${count} de éstos para los hooks de
portada — uno por carrusel, kinds distintos):
${hookList}${topicsBlock}

Devuelve el JSON con \`carousels\` (array de ${count}). Cada uno con su
slides (6-8), caption, hashtags y cta. Recuerda: slide 1 = hook,
última = CTA, intermedias = un punto cada una.`

  return generateObjectWithMetodologia({
    schema: carouselPackSchema,
    systemRole,
    userPrompt,
    pdfs: [],
  })
}
