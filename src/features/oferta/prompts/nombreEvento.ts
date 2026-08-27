// v2.0 — 2026-04-24: refactor a wrapper con caching

import { z } from 'zod'
import { generateObjectWithMetodologia } from '@/features/ai/services/callWithMetodologia'
import { launchContextSchema, type LaunchContext } from '@/features/ai/types'
import { LOS_4_INGREDIENTES } from './ingredientes'
import { LOS_4_MOTORES_PERSUASION } from './persuasion'

const PDFS = ['6_11.10k - ESTRUCTURA de Evento.pdf'] as const

export const nombreEventoSchema = z.object({
  principal: z.string(),
  alternativas: z.array(z.string()).describe('2-3 nombres alternativos'),
})

export type NombreEvento = z.infer<typeof nombreEventoSchema>

const SYSTEM_ROLE = `${LOS_4_INGREDIENTES}

${LOS_4_MOTORES_PERSUASION}

Eres el generador del nombre del evento/webinar en vivo del lanzamiento.

REGLAS:
- Nombre corto y memorable (2-6 palabras).
- Que evoque un resultado, no una feature.
- Puede ser código alfanumérico (estilo "11.10K") si tiene sentido.
- Devuelve 1 principal + 2-3 alternativas.
- Español neutro. Cero palabras en inglés a menos que sean parte del nicho.`

export async function generateNombreEvento(
  ctx: LaunchContext
): Promise<NombreEvento> {
  const parsed = launchContextSchema.parse(ctx)

  const userPrompt = `Lanzamiento:
- Nombre del proyecto: ${parsed.nombre_proyecto}
- Nicho: ${parsed.nicho || '—'}
- Resultado prometido: ${parsed.resultado_prometido || '—'}
- Duración del programa: ${parsed.duracion_programa || '—'}`

  return generateObjectWithMetodologia({
    pdfs: PDFS,
    systemRole: SYSTEM_ROLE,
    userPrompt,
    schema: nombreEventoSchema,
    tier: 'haiku',
  })
}
