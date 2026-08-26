// v4.0 — 2026-04-30: Schema condensado a 4 campos (titulo / promesa /
// avatar / que_vende). Renombramos `producto` → `que_vende` y
// quitamos `icono` (la nueva UI no lo muestra). La PROMESA sigue la
// fórmula de Hormozi (Resultado × Probabilidad / Tiempo × Esfuerzo) en
// formato literal "Ayudo a [avatar] a [resultado] en [tiempo] sin/aunque
// [obstáculo]".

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
    .describe(
      'Nicho concreto en 4-6 palabras (sin etiqueta delante). Ej: "Adiestramiento express para dueños de perros reactivos"'
    ),
  promesa: z
    .string()
    .describe(
      'Frase literal en formato Hormozi: "Ayudo a [avatar específico] a [resultado concreto] en [tiempo] sin/aunque [obstáculo]". Una sola frase, sin floritura.'
    ),
  avatar: z
    .string()
    .describe(
      'Cliente ideal muy específico — incluye edad, situación actual, dolor concreto y creencia limitante.'
    ),
  que_vende: z
    .string()
    .describe(
      'Lista de 3-4 elementos concretos separados por comas. Suena a CONTENIDO/MÉTODO. NUNCA mencionar si es mentoría, curso, formación, taller, membresía u otro formato — eso lo decide el cliente más adelante en el flujo.'
    ),
})

export const propuestasNegocioSchema = z.object({
  propuestas: z.array(propuestaNegocioSchema).describe('Exactamente 3 propuestas'),
})

export type PropuestaNegocio = z.infer<typeof propuestaNegocioSchema>

const SYSTEM_ROLE = `Eres el generador de propuestas de negocio para el Soñador de Emprendimiento Salvaje.
El usuario ha respondido 4 preguntas Ikigai (pasión / habilidades / misión / mercado). Tu trabajo es cruzar sus respuestas con el método del micro-nicho del curso Emprendimiento Salvaje y proponer 3 negocios digitales viables.

REGLAS GENERALES
- Exactamente 3 propuestas, NICHOS DISTINTOS entre sí (no variaciones del mismo).
- Cada propuesta debe ser un MICRO-NICHO específico.
  ✅ "Adiestramiento express para dueños de perros reactivos"
  ❌ "Curso de adiestramiento canino"
- Español neutro hispanohablante, sin floritura.

CADA PROPUESTA TIENE 4 CAMPOS:

1) TITULO — Nicho concreto en 4-6 palabras. Sin etiqueta delante.
   Ejemplos reales:
   · "Personas que quieren vivir del adiestramiento canino"
   · "Adiestramiento express para dueños de perros reactivos"
   · "Transición profesional: del empleo convencional al mundo animal"

2) PROMESA — Sigue ESTRICTAMENTE la fórmula de valor de Hormozi:
   Valor = Resultado Deseado × Probabilidad de Logro / Tiempo de espera × Esfuerzo y sacrificio
   Estructura literal OBLIGATORIA:
     "Ayudo a [avatar específico] a [resultado concreto] en [tiempo] sin/aunque [obstáculo]"
   Ejemplos reales:
   · "Ayudo a amantes de perros sin experiencia profesional a convertirse en adiestradores con clientes de pago en 90 días"
   · "Ayudo a dueños de perros que tiran de la correa o ladran a otros perros a pasear tranquilos en 60 días"
   · "Ayudo a profesionales atrapados en trabajos sin sentido a crear su negocio en el sector animal en 90 días"

3) AVATAR — Descripción detallada del cliente ideal: edad o rango de edad, situación actual, dolor específico y creencia limitante. Datos demográficos + psicográficos reales.
   Ejemplos:
   · "Personas 25-40 años que aman los animales, trabajan en empleos que no les apasionan, y no saben cómo monetizar su pasión por los perros sin ser veterinarios"
   · "Dueños primerizos de perros adultos rescatados o razas enérgicas (20-50 años) que sienten vergüenza en los paseos y no pueden controlar a su mascota"
   · "Profesionales 28-45 años que aman los animales, se sienten desconectados de su carrera actual, y creen que dedicarse a animales es imposible o poco rentable"

4) QUE_VENDE — Lista de 3-4 elementos concretos separados por comas. Suena a CONTENIDO/MÉTODO (técnicas, plantillas, plan, comunidad, casos prácticos, mapa, validación, …).
   ⚠️ NUNCA mencionar formato de entrega: nada de "mentoría", "curso", "formación", "taller", "membresía", "ebook", "1:1". El cliente lo decide más adelante en el flujo.
   Ejemplos:
   · "Método de adiestramiento paso a paso, plantillas para conseguir primeros clientes, casos prácticos con perros reales y acompañamiento semanal"
   · "Videos de técnicas específicas, plan de entrenamiento diario de 15 minutos, grupo privado para dudas y sesión de revisión"
   · "Mapa de nichos rentables en sector animal, validación de idea de negocio, plan de primeros ingresos y guía de salida del empleo actual"`

function formatIkigaiAsPrompt(answers: IkigaiAnswers): string {
  return [
    `PASIÓN — De qué hablaría sin parar:`,
    answers.pasion_tema,
    ``,
    `HABILIDADES — Problema que resolvió y otros aún tienen:`,
    answers.habilidad_problema_propio,
    ``,
    `MISIÓN — Qué hubiese necesitado saber hace 5 años:`,
    answers.mision_yo_pasado,
    ``,
    `MERCADO — Qué resultado conseguiría alguien que aplicase lo que sabe:`,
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

Genera 3 propuestas de negocio digital alineadas con estas respuestas y la metodología de micronicho. Cumple las 4 reglas de campos (TITULO / PROMESA Hormozi / AVATAR detallado / QUE_VENDE sin formato de entrega).${excludeBlock}`

  const obj = await generateObjectWithMetodologia({
    pdfs: PDFS,
    systemRole: SYSTEM_ROLE,
    userPrompt,
    schema: propuestasNegocioSchema,
  })
  return obj.propuestas
}
