/**
 * AGENTE: reel-architect
 *
 * Construye el reel COMPLETO a partir de un hook elegido. Output:
 *   - structure: framework usado (uso interno, no se muestra al usuario)
 *   - script: GUION NARRATIVO CONTINUO listo para leer en cámara,
 *     aproximadamente 1 minuto (130-160 palabras). SIN etiquetas
 *     "Beat 1/Beat 2" — texto fluido como en vivo.
 *   - cta: llamada al evento gratuito
 *   - caption: pie de post optimizado
 *   - hashtags: 6 hashtags balanceados
 *   - duration_seconds: 60 por defecto (1 minuto)
 *   - filming_notes: indicaciones de cámara/encuadre globales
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

export const reelSchema = z.object({
  hook: hookSchema.describe('El gancho usado (mismo que vino como input).'),
  structure: z
    .string()
    .describe(
      'Estructura interna usada (REEL_STRUCTURES). Uso interno — la UI no la muestra al usuario.'
    ),
  topic: z.string().describe('Tema del reel en una frase corta.'),
  duration_seconds: z
    .number()
    .describe('Duración objetivo del reel en segundos (60 = 1 minuto por defecto).'),
  script: z
    .string()
    .describe(
      'GUION NARRATIVO CONTINUO listo para leer en cámara. Debe durar APROXIMADAMENTE 1 MINUTO: entre 130 y 160 palabras. Texto fluido, conversacional, sin etiquetas "Beat 1/Beat 2" ni indicaciones de cámara intercaladas. El gancho YA va al inicio (la primera frase puede recapitularlo). Después: validar el problema → exponer el error o insight → solucionar → frase puente al evento. NO incluyas el CTA en el script (va en su propio campo). Habla en "tú" siempre. Sin emojis. Sin clichés ("te voy a contar un secreto", "atención"). 1 minuto a ritmo natural ≈ 150 palabras.'
    ),
  cta: z
    .string()
    .describe(
      'CTA final ≤ 18 palabras. Prefiere comment-to-DM con UNA keyword clara ("Comenta METODO y te mando el enlace").'
    ),
  caption: z
    .string()
    .describe(
      'Caption para Instagram. Los PRIMEROS 125 CARACTERES deben enganchar (es lo que se ve sin "ver más"). Total ≤ 600 chars. Sin emoji-spam.'
    ),
  hashtags: z
    .array(z.string())
    .describe(
      'EXACTAMENTE 6 hashtags: 2 grandes (>500K posts), 2 medianos (50K-500K), 2 nicho (<50K). Sin "#". No menos, no más de 6.'
    ),
  filming_notes: z
    .string()
    .describe(
      'Notas globales de grabación (luz, plano principal, vestuario, voz, cortes sugeridos). 2-3 frases. Aquí SÍ puede ir "abre con plano medio mirando cámara, corta a manos escribiendo en libreta hacia el segundo 30…".'
    ),
})
export type Reel = z.infer<typeof reelSchema>

export interface BuildReelInput {
  ctx: LaunchContext
  hook: Hook
  /** Tema del reel. Si se omite, se infiere del hook. */
  topic?: string
  /** Duración objetivo. Por defecto 60s (1 minuto). */
  duration?: 15 | 30 | 60
}

export async function buildReel(input: BuildReelInput): Promise<Reel> {
  const { ctx, hook, topic, duration = 60 } = input
  const metodologia = await loadCaptacionMethodology()

  const targetWords =
    duration === 60 ? '130-160' : duration === 30 ? '70-90' : '35-50'

  const systemRole = `Eres "reel-architect", un agente especializado en construir el guion
COMPLETO de un reel a partir de un GANCHO ya elegido. Tu trabajo NO
es escribir el gancho — eso ya está hecho — sino producir un guion
narrativo continuo + CTA + caption + hashtags que funcionen
END-TO-END.

REGLAS INVIOLABLES:
1. El campo \`script\` es un GUION NARRATIVO CONTINUO que dura
   APROXIMADAMENTE ${duration} segundos (${targetWords} palabras).
   Texto fluido, como si lo estuvieras leyendo en cámara de un tirón.
   NO uses etiquetas "Beat 1/Beat 2", NO partas el texto en escenas
   numeradas, NO metas indicaciones de cámara dentro del cuerpo del
   guion. Las notas de cámara van en \`filming_notes\` — aparte.
2. La estructura interna (\`structure\`) que elijas debe encajar con
   el TIPO de hook (lista_numerada → tres_puntos; storytime_in_medias_res
   → storytime; etc.). Es USO INTERNO — no se muestra al usuario.
3. Voz directa al avatar — "tú", "lo que llevas intentando", "el
   problema que ya conoces". Nunca "muchas personas" o "hay gente
   que…". Sin clichés ("te voy a contar un secreto", "atención, lo
   que viene es importante").
4. El gancho YA está. Puedes recapitularlo al inicio del script en
   las mismas palabras o casi, pero no lo repitas literal varias
   veces dentro del cuerpo.
5. Final del script: cierra el desarrollo con una frase puente que
   prepare el CTA — pero NO incluyas el CTA en el script. El CTA va
   en \`cta\`.
6. PROHIBIDO inventar testimonios, citas, casos reales, cifras de
   resultados específicas, nombres de personas o frases atribuidas
   a alumnos/clientes. El creador puede no tener casos reales aún.
   Si necesitas reforzar credibilidad usa: tu propia experiencia como
   creador, principios del método, datos verificables del nicho.
7. Caption respeta la regla 125: los primeros 125 caracteres son el
   gancho de la caption. Después puedes desarrollar.
8. Hashtags: 2 grandes, 2 medianos, 2 nicho — devuélvelos sin "#".
9. CTA preferido: comment-to-DM con keyword única. Si no encaja por
   plataforma, "link en bio" con razón clara para clicar.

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
DURACIÓN OBJETIVO: ${duration} segundos → guion de ${targetWords} palabras.

Devuelve el JSON conforme al schema. El gancho del output debe ser
EXACTAMENTE el que recibiste (no lo reescribas). El campo \`script\`
es UN PÁRRAFO NARRATIVO, no una lista de beats.`

  return generateObjectWithMetodologia({
    schema: reelSchema,
    systemRole,
    userPrompt,
    pdfs: [],
  })
}
