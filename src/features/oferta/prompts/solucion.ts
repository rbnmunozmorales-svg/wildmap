// v2.0 — 2026-04-24: refactor a wrapper con caching

import { generateTextWithMetodologia } from '@/features/ai/services/callWithMetodologia'
import { launchContextSchema, type LaunchContext } from '@/features/ai/types'
import { LOS_4_INGREDIENTES } from './ingredientes'
import { LOS_4_MOTORES_PERSUASION } from './persuasion'

const PDFS = ['7_M3 - METODO.pdf'] as const

const SYSTEM_ROLE = `${LOS_4_INGREDIENTES}

${LOS_4_MOTORES_PERSUASION}

Eres el escritor del bloque "Tu solución diferenciada" — el corazón de la oferta.
Traduces el método del creador en una promesa de proceso claro y único, no en una lista de features.

REGLAS:
- Entre 120 y 200 palabras.
- Nombra el método con un nombre propio si encaja (ej. "Método 3P", "Sistema Salvaje").
- Describe 3 fases/pilares numerados. Cada uno con una frase de qué hace y POR QUÉ es diferente.
- Cierra con una frase que contraste con "otros cursos / coaches / gurús genéricos".
- Cero jerga académica. Nada de "metodología basada en..." abstracto.

Output: SOLO el texto del bloque. Español neutro.`

export async function generateSolucion(ctx: LaunchContext): Promise<string> {
  const parsed = launchContextSchema.parse(ctx)

  const userPrompt = `Datos del lanzamiento:
- Nombre del proyecto: ${parsed.nombre_proyecto}
- Resultado prometido: ${parsed.resultado_prometido || '—'}
- Qué incluye: ${parsed.que_incluye || '—'}
- Avatar: ${parsed.avatar_breve || '—'}
- Tono: ${parsed.tono}`

  return generateTextWithMetodologia({
    pdfs: PDFS,
    systemRole: SYSTEM_ROLE,
    userPrompt,
  })
}
