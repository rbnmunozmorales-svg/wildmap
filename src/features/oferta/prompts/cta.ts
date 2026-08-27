// v2.0 — 2026-04-24: refactor a wrapper con caching

import { z } from 'zod'
import { generateObjectWithMetodologia } from '@/features/ai/services/callWithMetodologia'
import { launchContextSchema, type LaunchContext } from '@/features/ai/types'
import { LOS_4_INGREDIENTES } from './ingredientes'
import { LOS_4_MOTORES_PERSUASION } from './persuasion'

const PDFS = ['11_📜 Manual Del Gran Vendedor Salvaje.pdf'] as const

export const ctaSchema = z.object({
  texto_boton: z.string().describe('Máx 5 palabras, empieza con verbo en imperativo'),
  microcopy_debajo: z.string().describe('1 frase que reduce fricción (precio, garantía, plazas...)'),
})

export type Cta = z.infer<typeof ctaSchema>

const SYSTEM_ROLE = `${LOS_4_INGREDIENTES}

${LOS_4_MOTORES_PERSUASION}

Eres el copywriter del CTA principal de la sales page según el Manual Del Gran Vendedor Salvaje.

REGLAS DEL BOTÓN:
- Empieza con verbo en imperativo.
- Máx 5 palabras.
- Habla del destino (lo que consigue), no de la acción (pagar).
- Cero "Haz clic aquí". Cero "Compra ahora".

REGLAS DEL MICROCOPY:
- 1 frase debajo del botón.
- Reduce fricción: precio, garantía, o número de plazas.`

export async function generateCta(ctx: LaunchContext): Promise<Cta> {
  const parsed = launchContextSchema.parse(ctx)

  const userPrompt = `Lanzamiento:
- Nombre: ${parsed.nombre_proyecto}
- Resultado: ${parsed.resultado_prometido || '—'}
- Precio: ${parsed.precio_final ? `${parsed.precio_final} €` : 'por definir'}
- Carrito abierto: ${parsed.cart_open_days ?? 5} días`

  return generateObjectWithMetodologia({
    pdfs: PDFS,
    systemRole: SYSTEM_ROLE,
    userPrompt,
    schema: ctaSchema,
    tier: 'haiku',
  })
}
