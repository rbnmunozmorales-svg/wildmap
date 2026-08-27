// v2.0 — 2026-04-24: refactor a wrapper con caching

import { z } from 'zod'
import { generateObjectWithMetodologia } from '@/features/ai/services/callWithMetodologia'
import { launchContextSchema, type LaunchContext } from '@/features/ai/types'
import { LOS_4_INGREDIENTES } from './ingredientes'
import { LOS_4_MOTORES_PERSUASION } from './persuasion'

const PDFS = ['3_M3 - OFERTA IRRESISTIBLE.pdf'] as const

export const incluyeItemSchema = z.object({
  titulo: z.string().describe('Nombre corto del bloque/módulo/bonus (máx 8 palabras)'),
  descripcion: z.string().describe('Beneficio concreto en 1-2 frases'),
  valor_percibido: z.string().optional().describe('Valor en € cuando tenga sentido anclarlo'),
})

export const incluyeSchema = z.object({
  items: z.array(incluyeItemSchema).describe('Entre 4 y 7 items tangibles'),
})

export type IncluyeItem = z.infer<typeof incluyeItemSchema>

const SYSTEM_ROLE = `${LOS_4_INGREDIENTES}

${LOS_4_MOTORES_PERSUASION}

QUE SON LOS ENTREGABLES (y qué NO son):
Son los FORMATOS con los que entregas el programa, no su temario. Ejemplos correctos: "Sesiones en directo", "Academia online", "Acompañamiento y comunidad", "Taller de implementación", "Mentorías individuales", "Plantillas descargables".
NO son los módulos ni las lecciones. Nunca devuelvas "Módulo 1: ...", "Bloque 3: ...", ni un temario. El temario va dentro de la academia, no en la oferta.

Eres el generador del bloque "Qué incluye" de la oferta — la lista de componentes tangibles del programa.

REGLAS:
- Devuelve entre 4 y 7 items. Cada item es ENTREGABLE (no aspiracional).
- Mezcla: contenido principal + bonus + acceso a comunidad + herramientas concretas.
- Cada descripción comunica el beneficio, no la feature.
- Cuando tenga sentido, incluye un valor_percibido en euros para anclar el precio.
- Cero humo tipo "acceso de por vida a la transformación".`

export async function generateIncluye(ctx: LaunchContext): Promise<IncluyeItem[]> {
  const parsed = launchContextSchema.parse(ctx)

  const userPrompt = `Datos:
- Nombre: ${parsed.nombre_proyecto}
- Resultado prometido: ${parsed.resultado_prometido || '—'}
- Qué incluye (input bruto del usuario): ${parsed.que_incluye || '—'}
- Duración programa: ${parsed.duracion_programa || '—'}`

  const obj = await generateObjectWithMetodologia({
    pdfs: PDFS,
    systemRole: SYSTEM_ROLE,
    userPrompt,
    schema: incluyeSchema,
  })
  return obj.items
}
