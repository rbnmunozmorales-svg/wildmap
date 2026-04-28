'use server'

import { generateObject } from 'ai'
import { z } from 'zod'
import { pickModel } from '@/features/ai/services/aiClient'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'

// IMPORTANTE: Anthropic API solo acepta minItems 0 ó 1 en arrays. No usamos
// .length(3) aquí — validamos manualmente y truncamos a 3 tras la respuesta.
const variantsSchema = z.object({
  variants: z.array(
    z.object({
      subject: z.string().describe('Asunto sin prefijos. 4-8 palabras.'),
      preview: z.string().describe('Preheader. 5-15 palabras.'),
      pattern: z.enum([
        'pregunta',
        'incompleto',
        'curiosidad',
        'urgencia',
        'empatia',
        'narracion',
      ]),
    })
  ),
})

/**
 * Genera 3 variantes de asunto para un email existente, siguiendo los 6
 * patrones de El Método. Útil para A/B testing.
 */
export async function generarVariantesAsunto(input: {
  current_subject: string
  body_excerpt: string
  phase: 'pre_event' | 'event' | 'cart_open' | 'close'
}): Promise<{
  success: boolean
  variants?: Array<{ subject: string; preview: string; pattern: string }>
  error?: string
}> {
  try {
    const launch = await getActiveLaunchServer()
    const launchName = launch?.event_name ?? launch?.name ?? 'el lanzamiento'

    const { object } = await generateObject({
      model: pickModel('sonnet'),
      schema: variantsSchema,
      system: `Eres copywriter especializado en email de lanzamientos. Generas asuntos que NO parecen spam (nada de "URGENTE", "GRATIS", emojis spam ni MAYÚSCULAS).
Patrones permitidos:
- pregunta: "¿Dónde estás?, no te vemos"
- incompleto: "Esto no te lo esperabas pero..."
- curiosidad: "Me han enviado un audio, mira"
- urgencia: "6 para 6" / "Quedan horas"
- empatia: "Que putada..." / "Lo siento,"
- narracion: "La última vez la grabación falló"`,
      prompt: `Email del lanzamiento "${launchName}", fase ${input.phase}.
Asunto actual: "${input.current_subject}"
Extracto del cuerpo: ${input.body_excerpt.slice(0, 400)}

Genera 3 variantes diferentes de asunto + preheader, cada una con un patrón distinto.`,
      temperature: 0.9,
    })
    if (!object.variants || object.variants.length === 0) {
      return { success: false, error: 'IA no devolvió variantes' }
    }
    // Tomamos las primeras 3 (o las que haya); si llegaron menos, devolvemos
    // las disponibles — el editor lo gestiona.
    return { success: true, variants: object.variants.slice(0, 3) }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Error' }
  }
}
