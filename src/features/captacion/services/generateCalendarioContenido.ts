'use server'

import { z } from 'zod'
import { generateObject, type LanguageModel } from 'ai'
import { pickModel } from '@/features/ai/services/aiClient'

/**
 * Genera un plan de 7 días de contenido previo al evento gratuito.
 */

const diaSchema = z.object({
  dia: z.string().describe('Etiqueta del día — "Día 1", "Día 2"…'),
  formato: z
    .enum(['reel', 'story', 'carrusel', 'directo', 'post'])
    .describe('Formato sugerido'),
  tema: z.string().describe('Tema concreto del contenido — máx 12 palabras'),
  objetivo: z
    .string()
    .describe('Objetivo del día — máx 14 palabras (ej: generar curiosidad)'),
})

const calendarioSchema = z.object({
  dias: z.array(diaSchema).describe('Exactamente 7 días distintos'),
})

export type DiaCalendario = z.infer<typeof diaSchema>

const SYSTEM_PROMPT = `Eres un estratega de contenido digital experto en
lanzamientos de productos de conocimiento.

Genera un plan de 7 DÍAS de contenido en redes previo a un evento
gratuito de lanzamiento, dirigido a un avatar específico.

Cada día debe tener:
- Etiqueta del día (Día 1, Día 2, …, Día 7)
- Formato sugerido (uno de: reel, story, carrusel, directo, post)
- Tema concreto — máx 12 palabras, específico para ese avatar
- Objetivo del día — máx 14 palabras (ej: generar curiosidad, validar
  dolor, posicionarte como autoridad, calentar para el evento)

REGLAS:
- Progresión narrativa: los 7 días deben tener un ARCO — de awareness
  inicial a deseo de inscripción
- Mezclar formatos — no todos reels, no todos posts
- El día 7 (víspera del evento) debe ser un CTA fuerte tipo directo
  o reel de recordatorio
- Lenguaje específico del avatar, no marketing genérico`

interface CalendarioInput {
  avatar: string
  resultadoPrometido: string
  nombreEvento: string
}

export async function generateCalendarioContenido(
  input: CalendarioInput
): Promise<{ dias: DiaCalendario[]; error?: string }> {
  try {
    const userPrompt = [
      `Avatar: ${input.avatar}`,
      `Resultado prometido: ${input.resultadoPrometido}`,
      `Nombre del evento gratuito: ${input.nombreEvento}`,
      '',
      'Genera un plan de 7 días distintos. Devuelve SOLO el JSON con la clave "dias".',
    ].join('\n')

    const model = pickModel('sonnet') as LanguageModel
    const { object } = await generateObject({
      model,
      schema: calendarioSchema,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
    })

    const dias = (object.dias ?? []).slice(0, 7)
    return { dias }
  } catch (e) {
    console.error(
      '[generateCalendarioContenido]',
      e instanceof Error ? e.message : e
    )
    return {
      dias: [],
      error: e instanceof Error ? e.message : 'Error generando calendario',
    }
  }
}
