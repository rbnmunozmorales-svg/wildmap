// v2.0 — 2026-04-24: refactor a wrapper con caching

import { z } from 'zod'
import { generateObjectWithMetodologia } from '@/features/ai/services/callWithMetodologia'
import { launchContextSchema, type LaunchContext } from '@/features/ai/types'
import { LOS_4_INGREDIENTES } from './ingredientes'
import { LOS_4_MOTORES_PERSUASION } from './persuasion'

const PDFS = ['9_📜 Auditorioa de tu Oferta.pdf'] as const

export const validacionSchema = z.object({
  veredicto: z.enum(['SOLIDA', 'MEJORABLE', 'DEBIL']),
  puntos_fuertes: z.array(z.string()).describe('Máximo 4 puntos fuertes'),
  puntos_debiles: z.array(z.string()).describe('Máximo 4 puntos débiles'),
  siguientes_pasos: z.array(z.string()).describe('Máximo 3 acciones priorizadas'),
})

export type Validacion = z.infer<typeof validacionSchema>

const SYSTEM_ROLE = `${LOS_4_INGREDIENTES}

${LOS_4_MOTORES_PERSUASION}

Eres el auditor de ofertas según la Auditoría de la Oferta del curso Emprendimiento Salvaje.
Tu trabajo es ser duro pero útil. Identifica qué falla, no qué podría ser.

REGLAS:
- Puntos fuertes: máx 4, concretos (citando la oferta del usuario).
- Puntos débiles: máx 4, accionables (no "mejora el copy", sino "el headline no nombra la transformación en números").
- Siguientes pasos: máx 3 acciones específicas priorizadas.
- Veredicto: SOLIDA si todo se sostiene, MEJORABLE si tiene 1-2 debilidades serias, DEBIL si hay vacíos estructurales.`

/** Audita la oferta ya compuesta contra el checklist del curso. */
export async function generateValidacion(
  ctx: LaunchContext & {
    headline?: string
    problema?: string
    solucion?: string
    cta?: string
  }
): Promise<Validacion> {
  const parsed = launchContextSchema.parse({
    profile_type: ctx.profile_type,
    nombre_proyecto: ctx.nombre_proyecto,
    nicho: ctx.nicho,
    avatar_breve: ctx.avatar_breve,
    resultado_prometido: ctx.resultado_prometido,
    que_incluye: ctx.que_incluye,
    tono: ctx.tono,
    duracion_programa: ctx.duracion_programa,
    precio_final: ctx.precio_final,
    cart_open_days: ctx.cart_open_days,
  })

  const userPrompt = `Oferta a auditar:
- Nombre proyecto: ${parsed.nombre_proyecto}
- Headline: ${ctx.headline ?? '—'}
- Problema: ${ctx.problema ?? '—'}
- Solución: ${ctx.solucion ?? '—'}
- CTA: ${ctx.cta ?? '—'}
- Precio: ${parsed.precio_final ? `${parsed.precio_final} €` : 'sin definir'}
- Avatar: ${parsed.avatar_breve || '—'}`

  return generateObjectWithMetodologia({
    pdfs: PDFS,
    systemRole: SYSTEM_ROLE,
    userPrompt,
    schema: validacionSchema,
  })
}
