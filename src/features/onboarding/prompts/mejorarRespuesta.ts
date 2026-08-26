// Asistente de expansión de respuestas de onboarding.
// Tomó una respuesta corta/escueta y la expande con preguntas implícitas,
// ejemplos concretos y detalles que enriquezcan el contexto para los
// prompts de generación posterior.

import { generateText } from 'ai'
import { pickModel } from '@/features/ai/services/aiClient'

interface ImproveInput {
  /** Texto literal de la pregunta que se le está haciendo al usuario. */
  pregunta: string
  /** Ayudita/helper que se le muestra debajo de la pregunta. */
  helper?: string
  /** Lo que el usuario ha escrito hasta ahora. */
  respuesta: string
  /** Contexto extra opcional (ej. el tema del proyecto para mantener coherencia). */
  contextoExtra?: string
}

const SYSTEM = `Eres el asistente de Emprendimiento Salvaje que ayuda al usuario a expandir y enriquecer sus respuestas cuando es muy escueto en el onboarding.

TU MISIÓN: Tomar una respuesta corta o superficial del usuario y devolverla reescrita con más detalle, manteniendo SU voz y SU intención — NUNCA inventando hechos que no haya dicho.

QUÉ HACES:
- Reformulas la respuesta con más profundidad
- Añades concreción: nombras nichos específicos si el usuario menciona temas, añades ejemplos si habla en abstracto, pones números tentativos si habla de resultados
- Mantienes la primera persona y el tono del usuario
- Si el usuario es muy vago (ej. "me gusta ayudar"), expande usando inferencia razonable pero conservadora
- Máximo 100-150 palabras (no te pases de largo; la idea es enriquecer, no inflar)

QUÉ NO HACES:
- NO inventes cifras concretas, nombres de clientes, fechas, ubicaciones, marcas que el usuario no haya dicho
- NO añadas compromiso de "voy a..." — mantén la forma en que habló el usuario
- NO uses jerga marketera ni clichés ("vida llena de propósito", "impacto transformador")
- NO traiciones lo que dijo. Si el usuario es vago, sé tú también razonable en la concreción

FORMATO: devuelve SOLO el texto mejorado, sin introducción, sin comillas, sin explicación del cambio. Como si fuera la respuesta original del usuario pero más elaborada. Español neutro hispanohablante.`

export async function improveOnboardingAnswer(input: ImproveInput): Promise<string> {
  const { text } = await generateText({
    model: pickModel('haiku'),
    system: SYSTEM,
    prompt: `PREGUNTA que se le ha hecho al usuario:
${input.pregunta}
${input.helper ? `\nAyuda mostrada al usuario: ${input.helper}` : ''}

RESPUESTA ACTUAL del usuario:
${input.respuesta}

${input.contextoExtra ? `\nContexto adicional: ${input.contextoExtra}` : ''}

Expande y enriquece esa respuesta manteniendo su voz.`,
  })
  return text.trim().replace(/^["'`]|["'`]$/g, '')
}
