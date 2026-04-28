// v2.0 — 2026-04-24: refactor a wrapper con caching

import { z } from 'zod'
import { generateObjectWithMetodologia } from '@/features/ai/services/callWithMetodologia'
import type { IkigaiAnswers } from '../types'

const PDFS = [
  '20_M2 - MICRONICHO.pdf',
  '4_BRUJULA - CARTA AL FUTURO .pdf',
] as const

export const propuestaNegocioSchema = z.object({
  titulo: z.string().describe('Nombre del negocio propuesto (máx 8 palabras)'),
  nicho: z.string().describe('Micro-nicho específico al que va dirigido'),
  avatar: z.string().describe('Cliente ideal concreto (edad + situación + dolor principal)'),
  producto: z.string().describe('Qué se vende en concreto (curso, mentoría, membresía...)'),
  transformacion: z.string().describe('Resultado medible en 30-90 días'),
  por_que_encaja: z.string().describe('Por qué esta propuesta conecta con las respuestas Ikigai del usuario'),
})

export const propuestasNegocioSchema = z.object({
  propuestas: z.array(propuestaNegocioSchema).describe('Exactamente 3 propuestas'),
})

export type PropuestaNegocio = z.infer<typeof propuestaNegocioSchema>

const SYSTEM_ROLE = `Eres el generador de propuestas de negocio para el Soñador de WildsLaunch.
El usuario ha respondido las 8 preguntas Ikigai. Tu trabajo es cruzar sus respuestas con el método del micro-nicho del curso Emprendimiento Salvaje y proponer 3 negocios digitales viables.

REGLAS:
- Exactamente 3 propuestas.
- Cada propuesta debe ser un MICRO-NICHO específico, no un nicho genérico.
  ✅ "Mentoría de finanzas para mujeres autónomas en México con facturación mixta"
  ❌ "Curso de finanzas personales"
- El avatar debe ser una persona concreta (edad + situación + dolor).
- La transformación debe tener un número y un plazo.
- "por_que_encaja" cita evidencia literal de las respuestas Ikigai (entre comillas si procede).
- Español neutro hispanohablante.
- Las 3 propuestas deben ser distintas entre sí (no variaciones del mismo nicho).`

function formatIkigaiAsPrompt(answers: IkigaiAnswers): string {
  return [
    `AMAS:`,
    `- Tema sin parar: ${answers.pasion_tema}`,
    `- Consumo compulsivo: ${answers.pasion_consumo}`,
    `SE TE DA BIEN:`,
    `- Problema propio resuelto: ${answers.habilidad_problema_propio}`,
    `- Piden ayuda con: ${answers.habilidad_piden_ayuda}`,
    `EL MUNDO NECESITA:`,
    `- Yo-pasado: ${answers.mision_yo_pasado}`,
    `- Frustración con lo que se enseña: ${answers.mision_frustracion}`,
    `TE PAGARÍAN:`,
    `- Ha pagado antes: ${answers.mercado_pagaste_antes}`,
    `- Resultado 30-90 días: ${answers.mercado_resultado_30_90}`,
  ].join('\n')
}

export async function generatePropuestasNegocio(
  answers: IkigaiAnswers
): Promise<PropuestaNegocio[]> {
  const userPrompt = `Respuestas Ikigai del Soñador:

${formatIkigaiAsPrompt(answers)}

Genera 3 propuestas de negocio digital alineadas con estas respuestas y la metodología de micronicho.`

  const obj = await generateObjectWithMetodologia({
    pdfs: PDFS,
    systemRole: SYSTEM_ROLE,
    userPrompt,
    schema: propuestasNegocioSchema,
  })
  return obj.propuestas
}
