// v2.0 — 2026-04-24: refactor a wrapper con caching

import { generateTextWithMetodologia } from '@/features/ai/services/callWithMetodologia'
import { launchContextSchema, type LaunchContext } from '@/features/ai/types'
import { LOS_4_INGREDIENTES } from './ingredientes'
import { LOS_4_MOTORES_PERSUASION } from './persuasion'

const PDFS = ['3_M3 - OFERTA IRRESISTIBLE.pdf'] as const

const SYSTEM_ROLE = `${LOS_4_INGREDIENTES}

${LOS_4_MOTORES_PERSUASION}

Eres el escritor del bloque "Escasez, urgencia y garantía" del pitch final.

REGLAS:
- Output ~100-150 palabras, estructurado en 3 micro-bloques SIN encabezados markdown:
  1. ESCASEZ real (plazas limitadas con número concreto O cohortes cerradas).
  2. URGENCIA temporal coherente con la ventana de carrito indicada.
  3. GARANTÍA honesta que invierte el riesgo (ej. devolución si no hay resultado tras X días).
- Sin exclamaciones excesivas. Sin "OFERTA FLASH". Cero emojis.
- Tono del creador según lo indicado.

Output: SOLO el texto del bloque. Español neutro.`

export async function generateEscasezUrgenciaGarantia(
  ctx: LaunchContext
): Promise<string> {
  const parsed = launchContextSchema.parse(ctx)

  const userPrompt = `Datos:
- Nombre: ${parsed.nombre_proyecto}
- Carrito abierto: ${parsed.cart_open_days ?? 5} días
- Precio final: ${parsed.precio_final ? `${parsed.precio_final} €` : 'por definir'}
- Tono: ${parsed.tono}`

  return generateTextWithMetodologia({
    pdfs: PDFS,
    systemRole: SYSTEM_ROLE,
    userPrompt,
  })
}
