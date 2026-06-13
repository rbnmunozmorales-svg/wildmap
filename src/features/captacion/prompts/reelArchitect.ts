/**
 * AGENTE: reel-architect
 *
 * Construye el reel COMPLETO a partir de un hook elegido. Conoce las
 * 8 estructuras documentadas (3-puntos, antes/después, mito vs
 * realidad, error común, contraintuición, comparativa, storytime, PAS)
 * y selecciona la que mejor encaje con el hook + el tema.
 *
 * Output por reel:
 *   - structure: framework usado
 *   - body[]: 3-5 beats con texto exacto a decir + nota de escena
 *   - cta: llamada al evento gratuito (con keyword comment-to-DM si
 *     procede — convierte 5-15% vs 1-3% link en bio)
 *   - caption: pie de post optimizado (primeros 125 chars son los que
 *     se ven sin "ver más")
 *   - hashtags: 6 hashtags balanceados (grandes/medianos/pequeños)
 *   - duration_seconds: 15/30/60 según el ritmo
 *   - filming_notes: indicaciones de cámara/encuadre
 */

import { z } from 'zod'
import { generateObjectWithMetodologia } from '@/features/ai/services/callWithMetodologia'
import type { LaunchContext } from '@/features/ai/types'
import { buildPromiseFormulaConstraint } from '@/features/launch/prompts/promiseFormula'
import { loadCaptacionMethodology } from './captacionMethodology'
import { hookSchema, type Hook } from './hookMaster'

export const REEL_STRUCTURES = [
  'tres_puntos',
  'antes_despues',
  'mito_vs_realidad',
  'error_comun',
  'contraintuicion',
  'comparativa',
  'storytime',
  'pas',
] as const
export type ReelStructure = (typeof REEL_STRUCTURES)[number]

export const beatSchema = z.object({
  spoken: z
    .string()
    .describe('Texto LITERAL a decir en cámara. Conversacional, sin jerga académica.'),
  scene_note: z
    .string()
    .describe(
      'Nota de escena/encuadre (ej. "plano medio mirando cámara", "cut a manos escribiendo en libreta").'
    ),
  on_screen_text: z
    .string()
    .optional()
    .describe('Texto sobreimpreso opcional (sticker o banda) para reforzar.'),
})

export const reelSchema = z.object({
  hook: hookSchema.describe('El gancho usado (mismo que vino como input).'),
  structure: z
    .string()
    .describe('Una de las 8 estructuras documentadas (REEL_STRUCTURES).'),
  topic: z.string().describe('Tema del reel en una frase.'),
  duration_seconds: z
    .number()
    .int()
    .refine((n) => n === 15 || n === 30 || n === 60, {
      message: 'Duración: 15, 30 o 60 segundos.',
    }),
  body: z
    .array(beatSchema)
    .max(6)
    .describe(
      'Beats del cuerpo del reel — 3 a 6 momentos con texto + escena. Cada beat ≤ 25 palabras de spoken para que entre en tiempo. MÍNIMO 3 beats obligatorio.'
    ),
  cta: z
    .string()
    .describe(
      'CTA final ≤ 18 palabras. Prefiere comment-to-DM con UNA keyword clara ("Comenta METODO y te mando la guía").'
    ),
  caption: z
    .string()
    .describe(
      'Caption para Instagram. Los PRIMEROS 125 CARACTERES deben enganchar (es lo que se ve sin "ver más"). Total ≤ 600 chars. Sin emoji-spam.'
    ),
  hashtags: z
    .array(z.string())
    .max(8)
    .describe(
      'EXACTAMENTE 6 hashtags: 2 grandes (>500K posts), 2 medianos (50K-500K), 2 nicho (<50K). Sin "#". No menos, no más de 6.'
    ),
  filming_notes: z
    .string()
    .describe(
      'Notas globales de grabación (luz, plano principal, vestuario, voz). 2-3 frases.'
    ),
})
export type Reel = z.infer<typeof reelSchema>

export interface BuildReelInput {
  ctx: LaunchContext
  hook: Hook
  /** Tema del reel. Si se omite, se infiere del hook. */
  topic?: string
  /** Duración objetivo. Por defecto 30s. */
  duration?: 15 | 30 | 60
}

export async function buildReel(input: BuildReelInput): Promise<Reel> {
  const { ctx, hook, topic, duration = 30 } = input
  const metodologia = await loadCaptacionMethodology()

  const systemRole = `Eres "reel-architect", un agente especializado en construir el cuerpo
de un reel a partir de un GANCHO ya elegido. Tu trabajo NO es escribir
el gancho — eso ya está hecho — sino articular el body + CTA +
caption + hashtags de forma que el reel funcione END-TO-END.

REGLAS INVIOLABLES:
1. La estructura que elijas debe encajar con el TIPO de hook
   (un hook tipo "lista_numerada" pide estructura "tres_puntos"; un
   "storytime_in_medias_res" pide estructura "storytime"). Si no
   encaja, elige la más coherente y EXPLÍCALO brevemente en
   filming_notes.
2. Cada beat del body tiene un \`spoken\` LITERAL (≤ 25 palabras) y
   una \`scene_note\` específica de cámara.
3. Duración objetivo: cada palabra ≈ 0.5s. 30s ≈ 60 palabras totales.
4. La caption respeta la regla 125: los primeros 125 caracteres son
   el gancho de la caption. Después puedes desarrollar.
5. Hashtags: 2 grandes, 2 medianos, 2 nicho — devuélvelos sin "#".
6. CTA preferido: comment-to-DM con keyword única. Si no encaja por
   plataforma, "link en bio" con razón clara para clicar.
7. Voz directa al avatar — "tú", "lo que tienes ahora", "lo que llevas
   intentando". Nunca "muchas personas" o "hay gente que…".

${buildPromiseFormulaConstraint('evento')}

CONTEXTO METODOLÓGICO (referencia canónica):
${metodologia}`

  const userPrompt = `Construye el reel completo a partir de este GANCHO ya elegido.

GANCHO ELEGIDO:
- Texto: "${hook.text}"
- Tipo (kind): ${hook.kind}
- Gatillo neuro: ${hook.neuro}
- Por qué funciona para el avatar: ${hook.reason}

CONTEXTO DEL LANZAMIENTO:
- Avatar: ${ctx.avatar_breve ?? ctx.nicho ?? '—'}
- Resultado prometido: ${ctx.resultado_prometido ?? '—'}
- Tono de marca: ${ctx.tono ?? 'cercano_divertido'}
- Nombre del evento: ${ctx.event_name ?? '—'}
- Promesa del evento: ${ctx.event_promise ?? '—'}

TEMA DEL REEL: ${topic ?? '(infierelo del hook y el contexto)'}
DURACIÓN OBJETIVO: ${duration} segundos

Devuelve el JSON conforme al schema. El gancho del output debe ser
EXACTAMENTE el que recibiste (no lo reescribas). Construye sólo el
resto.`

  return generateObjectWithMetodologia({
    schema: reelSchema,
    systemRole,
    userPrompt,
    pdfs: [],
  })
}
