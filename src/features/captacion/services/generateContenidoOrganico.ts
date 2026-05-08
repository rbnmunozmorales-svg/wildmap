'use server'

import { z } from 'zod'
import { generateObject, type LanguageModel } from 'ai'
import { pickModel } from '@/features/ai/services/aiClient'

/**
 * V2 (2026-05-03): cada reel ahora tiene 4 partes (gancho, amplificador,
 * desarrollo, CTA) + guion completo listo para grabar + caption +
 * hashtags. La idea es que el creador pueda copiar/pegar y grabar
 * sin pensar más.
 */

const reelSchema = z.object({
  gancho: z
    .string()
    .describe('Primera frase que para el scroll, máx 8 palabras'),
  amplificador: z
    .string()
    .describe(
      '1-2 frases que expanden la tensión del gancho SIN resolver — generan curiosidad/dolor adicional'
    ),
  desarrollo: z
    .array(z.string())
    .describe('3 puntos numerados con valor concreto y accionable'),
  cta: z
    .string()
    .describe('Llamada a la acción hacia el evento gratuito'),
  guion_completo: z
    .string()
    .describe(
      'Guion palabra por palabra con escenas marcadas y duraciones. Listo para grabar como teleprompter.'
    ),
  caption: z
    .string()
    .describe(
      'Texto del post listo para publicar. Máx 150 palabras. Tono conversacional, no corporativo.'
    ),
  hashtags: z
    .array(z.string())
    .describe(
      'Array de 6 hashtags relevantes — mezcla grandes (>1M posts), medianos (100K-1M) y pequeños (<100K)'
    ),
})

const reelsSchema = z.object({
  reels: z.array(reelSchema).describe('Exactamente 5 estructuras distintas'),
})

export type ReelEstructura = z.infer<typeof reelSchema>

const SYSTEM_PROMPT = `Eres un estratega de contenido experto en reels
educativos para creadores de conocimiento (formación, mentorías,
infoproductos).

Genera 5 estructuras de reels para atraer a un avatar específico hacia
un evento gratuito de lanzamiento. Cada reel debe tener EXACTAMENTE
estos 7 campos:

1. GANCHO — Primera frase que para el scroll. Máximo 8 palabras.
   Debe generar curiosidad extrema, contradicción o dolor específico
   del avatar.
   Ejemplos de estructura:
     "Por qué tu [X] no funciona aunque hagas [Y]"
     "El error que cometen el 90% de [avatar]"
     "Nadie te dice esto sobre [tema]"

2. AMPLIFICADOR — 1-2 frases que expanden la tensión del gancho SIN
   resolver todavía. Objetivo: que el espectador piense "esto es
   exactamente lo que me pasa".

3. DESARROLLO — Array de 3 puntos numerados con valor concreto y
   accionable. Cada punto específico para el nicho, no genérico.

4. CTA — Una frase directa que invite al evento gratuito.
   Formato sugerido: "Si quieres [resultado concreto], apúntate gratis
   a [nombre_evento] — link en bio."

5. GUION_COMPLETO — Guion palabra por palabra con esta estructura:
     FORMATO: Reel (video vertical, 30-60 segundos)
     ESCENA 1 — GANCHO (0-3 seg): [lo que dices en cámara]
     ESCENA 2 — AMPLIFICADOR (3-8 seg): [texto en pantalla + lo que dices]
     ESCENA 3 — DESARROLLO (8-45 seg):
       Punto 1: [texto exacto a decir]
       Punto 2: [texto exacto a decir]
       Punto 3: [texto exacto a decir]
     ESCENA 4 — CTA (45-60 seg): [lo que dices + texto en pantalla sugerido]

6. CAPTION — Texto completo del post listo para publicar.
   Estructura: gancho escrito → desarrollo resumido → CTA con link en
   bio. MÁXIMO 150 palabras. Tono conversacional.

7. HASHTAGS — Array de 6 hashtags. Mezcla grandes (>1M posts), medianos
   (100K-1M) y pequeños (<100K) para alcanzar varios anillos de audiencia.

REGLAS:
- Los 5 reels deben tener formatos distintos: storytime, error común,
  antes/después, secreto revelado, contradicción sorprendente.
- Lenguaje del avatar — no marketing genérico.
- Basado en formatos que funcionan en Instagram y TikTok 2025-2026 para
  nichos educativos.`

interface ContenidoOrganicoInput {
  avatar: string
  resultadoPrometido: string
  nombreEvento?: string
  nicho?: string
}

export async function generateContenidoOrganico(
  input: ContenidoOrganicoInput
): Promise<{ reels: ReelEstructura[]; error?: string }> {
  try {
    const userPrompt = [
      `Avatar: ${input.avatar}`,
      `Resultado prometido: ${input.resultadoPrometido}`,
      input.nombreEvento ? `Nombre del evento gratuito: ${input.nombreEvento}` : null,
      input.nicho ? `Nicho: ${input.nicho}` : null,
      '',
      'Genera 5 estructuras completas de reels. Devuelve SOLO el JSON con la clave "reels" — array de 5 objetos con los 7 campos.',
    ]
      .filter(Boolean)
      .join('\n')

    const model = pickModel('sonnet') as LanguageModel
    const { object } = await generateObject({
      model,
      schema: reelsSchema,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
    })

    const reels = (object.reels ?? []).slice(0, 5)
    return { reels }
  } catch (e) {
    console.error(
      '[generateContenidoOrganico]',
      e instanceof Error ? e.message : e
    )
    return {
      reels: [],
      error:
        e instanceof Error ? e.message : 'Error generando estrategia de contenido',
    }
  }
}
