'use server'

import { z } from 'zod'
import { generateObject, type LanguageModel } from 'ai'
import { pickModel } from '@/features/ai/services/aiClient'

/**
 * Genera 5 estructuras de reels/videos cortos adaptadas al avatar para
 * atraerlo a un evento gratuito de lanzamiento.
 */

const reelSchema = z.object({
  gancho: z.string().describe('Primera frase que para el scroll, máx 8 palabras'),
  desarrollo: z
    .array(z.string())
    .describe('3 puntos de valor concreto para ese avatar'),
  cta: z
    .string()
    .describe('Llamada a la acción hacia el evento gratuito'),
})

const reelsSchema = z.object({
  reels: z.array(reelSchema).describe('Exactamente 5 estructuras distintas'),
})

export type ReelEstructura = z.infer<typeof reelSchema>

const SYSTEM_PROMPT = `Eres un estratega de contenido digital experto en
redes sociales para negocios de conocimiento.

Genera 5 estructuras de reels o vídeos cortos para atraer a un avatar
específico hacia un evento gratuito de lanzamiento.

Cada estructura debe tener:
- Gancho — primera frase que para el scroll, MÁXIMO 8 palabras, directa,
  sin clichés tipo "descubre" o "aprende"
- Desarrollo — exactamente 3 puntos de valor concreto para ese avatar
  (cada punto en 1 frase corta de 8-15 palabras)
- CTA — llamada a la acción hacia el evento gratuito (1 frase, invita
  a apuntarse, no impone)

REGLAS:
- Los 5 ganchos deben ser CLARAMENTE distintos en estilo (provocador,
  pregunta, declaración, contradicción, micro-historia)
- Habla en el LENGUAJE específico que usa ese avatar para describir su
  problema — no en jerga genérica de marketing
- Basa las estructuras en tendencias actuales de creación de contenido
  educativo en Instagram y TikTok (2025-2026)
- Prioriza formatos que están funcionando ahora mismo para nichos de
  formación y conocimiento`

interface ContenidoOrganicoInput {
  avatar: string
  resultadoPrometido: string
}

export async function generateContenidoOrganico(
  input: ContenidoOrganicoInput
): Promise<{ reels: ReelEstructura[]; error?: string }> {
  try {
    const userPrompt = [
      `Avatar: ${input.avatar}`,
      `Resultado prometido: ${input.resultadoPrometido}`,
      '',
      'Genera 5 estructuras de reels distintas. Devuelve SOLO el JSON con la clave "reels".',
    ].join('\n')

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
