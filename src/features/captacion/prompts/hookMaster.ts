/**
 * AGENTE: hook-master
 *
 * Único responsable de generar los GANCHOS (primeros 3 segundos) de
 * reels y posts. Conoce los 15 tipos de hook documentados en la
 * metodología (POV, contradicción, error común, lista numerada,
 * pregunta directa, negación absoluta, etc.) y los 5 gatillos
 * neurológicos (pattern interrupt, curiosity gap, status threat,
 * FOMO, identity-affirmation).
 *
 * Output: paquete de 5-10 hooks parametrizados al avatar del cliente,
 * cada uno etiquetado con el framework y el gatillo neuro que activa
 * para que el creador elija el que más le suena.
 *
 * Lo invocan:
 *   - reel-architect: pide hooks para un tema → arquitecto elige
 *     uno y construye el body.
 *   - Página de captación: botón "Generar más hooks" para variar.
 */

import { z } from 'zod'
import { generateObjectWithMetodologia } from '@/features/ai/services/callWithMetodologia'
import type { LaunchContext } from '@/features/ai/types'
import { buildPromiseFormulaConstraint } from '@/features/launch/prompts/promiseFormula'
import { loadCaptacionMethodology } from './captacionMethodology'

/** Los 15 tipos disponibles — alineados con el MD canónico. */
export const HOOK_KINDS = [
  'pov',
  'contradiccion',
  'error_comun',
  'lista_numerada',
  'pregunta_directa',
  'negacion_absoluta',
  'antes_despues',
  'mito_realidad',
  'autoridad_revelada',
  'curiosity_gap',
  'storytime_in_medias_res',
  'status_threat',
  'fomo',
  'contraintuicion',
  'identity_affirmation',
] as const
export type HookKind = (typeof HOOK_KINDS)[number]

/** Los 5 gatillos neuro detrás de cada hook. */
export const NEURO_TRIGGERS = [
  'pattern_interrupt',
  'curiosity_gap',
  'status_threat',
  'fomo',
  'identity_affirmation',
] as const
export type NeuroTrigger = (typeof NEURO_TRIGGERS)[number]

export const hookSchema = z.object({
  text: z
    .string()
    .describe(
      'El gancho redactado, listo para ser la primera línea del reel o el headline del post. Máximo 12 palabras. Sin emojis. En español natural del avatar.'
    ),
  kind: z
    .string()
    .describe('Tipo de hook (uno de los 15 documentados en HOOK_KINDS).'),
  neuro: z
    .string()
    .describe('Gatillo neurológico principal que activa (uno de NEURO_TRIGGERS).'),
  reason: z
    .string()
    .describe(
      'Una frase corta explicando por qué este gancho funciona para este avatar concreto. Para que el creador sepa qué elegir.'
    ),
})
export type Hook = z.infer<typeof hookSchema>

export const hookPackSchema = z.object({
  topic: z
    .string()
    .describe(
      'Tema concreto del que tratará el reel/post. Vino del input o lo infirió el agente.'
    ),
  hooks: z
    .array(hookSchema)
    .max(10)
    .describe(
      'Entre 5 y 10 ganchos VARIADOS — distintos tipos y gatillos neuro. Sin repetir framework dentro del mismo pack. Mínimo 5 obligatorio.'
    ),
})
export type HookPack = z.infer<typeof hookPackSchema>

export interface GenerateHooksInput {
  ctx: LaunchContext
  /** Tema sobre el que generar hooks. Si omitido, el agente elige uno relevante. */
  topic?: string
  /** Subir si quieres más diversidad (con riesgo de calidad menor). 5-10. */
  count?: number
}

export async function generateHooks(
  input: GenerateHooksInput
): Promise<HookPack> {
  const { ctx, topic, count = 7 } = input

  const metodologia = await loadCaptacionMethodology()

  const systemRole = `Eres "hook-master", un agente especializado EXCLUSIVAMENTE en
escribir el primer segundo de un reel o post — el GANCHO. Tu única
responsabilidad es producir paquetes de ganchos variados, etiquetados
con su framework y su gatillo neurológico.

REGLAS INVIOLABLES:
1. Cada gancho ≤ 12 palabras. Si supera, lo recortas.
2. Sin emojis. Sin signos de exclamación al final. Sin caps lock.
3. Voz directa al avatar. NO uses "muchas personas", "hay gente que…".
   Usa "tú", "el problema que tienes ahora", "lo que llevas haciendo".
4. Cada gancho del pack tiene un "kind" DISTINTO (no repitas
   framework dentro del mismo pack).
5. Si el avatar es genérico, el agente debe AFINAR primero leyendo
   ctx.avatar_breve, ctx.nicho, ctx.resultado_prometido — NUNCA
   devuelvas ganchos abstractos tipo "Cambia tu vida hoy".
6. NUNCA prometas resultados poco realistas o ilegales.
7. Si detectas que la categoría es sensible (salud mental, dinero,
   relaciones), evita hooks de status threat agresivos.

${buildPromiseFormulaConstraint('evento')}

CONTEXTO METODOLÓGICO (referencia canónica — esto es tu biblia):
${metodologia}`

  const userPrompt = `Genera un pack de ${count} ganchos VARIADOS para un reel/post de captación
hacia el evento gratuito de este lanzamiento.

CONTEXTO DEL LANZAMIENTO:
- Avatar / cliente ideal: ${ctx.avatar_breve ?? ctx.nicho ?? '(sin definir)'}
- Nicho: ${ctx.nicho ?? '—'}
- Resultado prometido: ${ctx.resultado_prometido ?? '—'}
- Tono de marca: ${ctx.tono ?? 'cercano_divertido'}
- Nombre del evento: ${ctx.event_name ?? '—'}

TEMA DEL CONTENIDO: ${topic ?? '(elige uno relevante para el avatar)'}

Devuelve el JSON conforme al schema. Cada gancho con su \`kind\`,
\`neuro\` y un \`reason\` breve para que el creador elija el que más
le suene a su voz.`

  return generateObjectWithMetodologia({
    schema: hookPackSchema,
    systemRole,
    userPrompt,
    pdfs: [],
  })
}
