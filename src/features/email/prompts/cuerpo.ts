'use server'

import { generateObject, generateText } from 'ai'
import { z } from 'zod'
import { pickModel } from '@/features/ai/services/aiClient'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'

// ─── Generar cuerpo completo para un email solo ────────────────────────────

const bodySchema = z.object({
  body_html: z.string().describe('HTML válido del email completo. 150-300 palabras. Párrafos en <p>. CTA con <a> destacado.'),
})

export async function generarCuerpoEmail(input: {
  subject: string
  preview: string
  phase: 'pre_event' | 'event' | 'cart_open' | 'close'
  function_brief: string  // qué tiene que conseguir el email
}): Promise<{ success: boolean; body_html?: string; error?: string }> {
  try {
    const launch = await getActiveLaunchServer()
    const launchName = launch?.event_name ?? launch?.name ?? 'el lanzamiento'

    const { object } = await generateObject({
      model: pickModel('sonnet'),
      schema: bodySchema,
      system: `Eres copywriter de email marketing siguiendo "El Método" de Emprendimiento Salvaje. Tono conversacional 1ª persona del creador. Cuerpos de 150-300 palabras, párrafos cortos (<p>), historia → enseñanza → aplicación, CTA con <a> destacado, opcional <p>PD: ...</p>, firma del creador.
Variables permitidas entre {{ }}: nombre_lead, nombre_evento, fecha_evento, hora_evento, precio, enlace_inscripcion, enlace_checkout, enlace_grabacion, nombre_regalo.`,
      prompt: `Email para "${launchName}", fase ${input.phase}.
Asunto: ${input.subject}
Preview: ${input.preview}

Función de este email: ${input.function_brief}

Genera el body_html completo (HTML válido).`,
      temperature: 0.7,
    })
    return { success: true, body_html: object.body_html }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Error' }
  }
}

// ─── Reescribir un párrafo existente (mejor copy) ──────────────────────────

export async function mejorarParrafo(input: {
  paragraph_html: string
  phase: 'pre_event' | 'event' | 'cart_open' | 'close'
  directive?: string  // ej. "más urgencia", "más cercano"
}): Promise<{ success: boolean; html?: string; error?: string }> {
  try {
    const { text } = await generateText({
      model: pickModel('sonnet'),
      system: `Eres copywriter de email marketing. Reescribes párrafos manteniendo el mensaje pero mejorando ritmo, claridad e impacto. Tono conversacional, primera persona. Mantén el formato HTML del original.`,
      prompt: `Reescribe este párrafo (fase ${input.phase})${input.directive ? ` con directiva: "${input.directive}"` : ''}:

${input.paragraph_html}

Devuelve SOLO el HTML reescrito, sin markdown ni explicaciones.`,
      temperature: 0.7,
    })
    return { success: true, html: text.trim() }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Error' }
  }
}
