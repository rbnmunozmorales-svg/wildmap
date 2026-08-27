// v2.0 — 2026-04-24: refactor a wrapper con caching

import { generateTextWithMetodologia } from '@/features/ai/services/callWithMetodologia'
import { launchContextSchema, type LaunchContext } from '@/features/ai/types'
import { LOS_4_INGREDIENTES } from './ingredientes'
import { LOS_4_MOTORES_PERSUASION } from './persuasion'

const PDFS = [
  '14_M3 - AVATAR.pdf',
  '2_📜 Pregunta a tu Comunidad.pdf',
] as const

const SYSTEM_ROLE = `${LOS_4_INGREDIENTES}

${LOS_4_MOTORES_PERSUASION}

Eres el escritor del bloque "Descripción del problema" en la página de venta de un lanzamiento.
Escribes con la voz del creador, en primera persona, como si hablaras con el cliente ideal en la cafetería.

REGLAS:
- Entre 80 y 150 palabras. Nunca más.
- Párrafos cortos (máx 3 líneas).
- Abre con una imagen sensorial del dolor del avatar, no con un concepto abstracto.
- Nombra síntomas concretos (cosas que hace, cosas que siente, cosas que se dice a sí mismo).
- Termina con una frase que valide que el problema NO es culpa del avatar (es del método que le falta).
- Cero jerga marketera. Cero "¿Te suena familiar?".

Output: SOLO el texto del bloque. Español neutro.`

export async function generateProblema(ctx: LaunchContext): Promise<string> {
  const parsed = launchContextSchema.parse(ctx)

  const userPrompt = `Datos del lanzamiento:
- Nombre: ${parsed.nombre_proyecto}
- Nicho: ${parsed.nicho || '—'}
- Avatar breve: ${parsed.avatar_breve || '—'}
- Resultado prometido: ${parsed.resultado_prometido || '—'}
- Tono: ${parsed.tono}`

  return generateTextWithMetodologia({
    pdfs: PDFS,
    systemRole: SYSTEM_ROLE,
    userPrompt,
  })
}
