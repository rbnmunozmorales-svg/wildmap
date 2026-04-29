// v3.0 — 2026-04-29: Schema simplificado con promesa (PUV) + icono
// (emoji). Quitamos `nicho`, `transformacion` y `por_que_encaja`. La
// `promesa` ahora condensa persona+resultado en formato "Ayudo a [X]
// a [Y]" — más legible para el usuario que lee las 3 cards.

import { z } from 'zod'
import { generateObjectWithMetodologia } from '@/features/ai/services/callWithMetodologia'
import type { IkigaiAnswers } from '../types'

const PDFS = [
  '20_M2 - MICRONICHO.pdf',
  '4_BRUJULA - CARTA AL FUTURO .pdf',
] as const

export const propuestaNegocioSchema = z.object({
  titulo: z
    .string()
    .describe('Nombre/etiqueta del nicho propuesto (máx 8 palabras). Ej: "Coach de productividad para emprendedores"'),
  promesa: z
    .string()
    .describe(
      'Frase PUV en formato literal: "Ayudo a [persona] a conseguir [resultado concreto] en [plazo]". Una sola frase.'
    ),
  avatar: z
    .string()
    .describe('Cliente ideal en 1-2 frases: edad/perfil + situación + dolor principal.'),
  producto: z
    .string()
    .describe(
      'Qué se vende en concreto. Formato sugerido (curso, mentoría, taller, membresía…) + lo esencial que incluye.'
    ),
  icono: z
    .string()
    .describe(
      'UN SOLO emoji representativo del nicho (sin texto, solo el carácter). Ej: 🎯, 🌿, 💼, 📊, 💪, 🧘, 🎨'
    ),
})

export const propuestasNegocioSchema = z.object({
  propuestas: z.array(propuestaNegocioSchema).describe('Exactamente 3 propuestas'),
})

export type PropuestaNegocio = z.infer<typeof propuestaNegocioSchema>

const SYSTEM_ROLE = `Eres el generador de propuestas de negocio para el Soñador de WildsLaunch.
El usuario ha respondido 4 preguntas Ikigai (pasión / habilidad / misión / mercado). Tu trabajo es cruzar sus respuestas con el método del micro-nicho del curso Emprendimiento Salvaje y proponer 3 negocios digitales viables.

REGLAS:
- Exactamente 3 propuestas, distintas entre sí (no variaciones del mismo nicho).
- Cada propuesta debe ser un MICRO-NICHO específico.
  ✅ "Mentoría de finanzas para mujeres autónomas en México con facturación mixta"
  ❌ "Curso de finanzas personales"
- TÍTULO: corto, claro, directo (máx 8 palabras).
- PROMESA: literal en formato "Ayudo a [persona] a conseguir [resultado concreto] en [plazo]". Esto va a leerse como la PUV del negocio. Una sola frase, sin floritura.
- AVATAR: persona concreta (edad o perfil + situación + dolor principal).
- PRODUCTO: el formato (curso, mentoría 1:1, mentoría grupal, membresía, taller, ebook…) + lo esencial que incluye.
- ICONO: UN SOLO emoji que represente el nicho visualmente. Sin texto. Sin más de un emoji. Ejemplos: 🎯 🌿 💼 📊 💪 🧘 🎨 ⚡️ 🚀.
- Español neutro hispanohablante.`

function formatIkigaiAsPrompt(answers: IkigaiAnswers): string {
  return [
    `PASIÓN — De qué hablaría sin parar:`,
    answers.pasion_tema,
    ``,
    `HABILIDAD — Problema que resolvió y otros aún tienen:`,
    answers.habilidad_problema_propio,
    ``,
    `MISIÓN — Quién era hace 3-5 años (= cliente ideal):`,
    answers.mision_yo_pasado,
    ``,
    `MERCADO — Resultado concreto en 30-90 días:`,
    answers.mercado_resultado_30_90,
  ].join('\n')
}

export async function generatePropuestasNegocio(
  answers: IkigaiAnswers,
  options?: { excludeTitles?: string[] }
): Promise<PropuestaNegocio[]> {
  const exclude = options?.excludeTitles ?? []
  const excludeBlock = exclude.length
    ? `\n\nIMPORTANTE: ya hemos generado antes estas propuestas (no las repitas, dame nichos DIFERENTES):\n${exclude.map((t) => `- ${t}`).join('\n')}`
    : ''

  const userPrompt = `Respuestas Ikigai del Soñador (4 preguntas):

${formatIkigaiAsPrompt(answers)}

Genera 3 propuestas de negocio digital alineadas con estas respuestas y la metodología de micronicho.${excludeBlock}`

  const obj = await generateObjectWithMetodologia({
    pdfs: PDFS,
    systemRole: SYSTEM_ROLE,
    userPrompt,
    schema: propuestasNegocioSchema,
  })
  return obj.propuestas
}
