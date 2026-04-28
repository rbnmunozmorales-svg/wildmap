// v2.0 — 2026-04-24: refactor a wrapper con caching

import { z } from 'zod'
import { generateObjectWithMetodologia } from '@/features/ai/services/callWithMetodologia'
import { launchContextSchema, type LaunchContext } from '@/features/ai/types'

const PDFS = [
  '14_M3 - AVATAR.pdf',
  'avatar.pdf',
  '2_📜 Pregunta a tu Comunidad.pdf',
] as const

export const clienteIdealSchema = z.object({
  nombre_ficticio: z.string().describe('Nombre y edad ej. "Carla, 34"'),
  contexto: z.string().describe('Situación vital actual en 1-2 frases'),
  dolores: z.array(z.string()).describe('3-5 dolores concretos, en 1ª persona del avatar'),
  miedos: z.array(z.string()).describe('2-4 miedos específicos'),
  sueños: z.array(z.string()).describe('2-4 sueños concretos'),
  objeciones: z.array(z.string()).describe('3-5 cosas que se diría a sí mismo para no comprar'),
  dónde_está: z.array(z.string()).describe('2-4 comunidades, redes o medios que consume'),
  palabras_que_usa: z.array(z.string()).describe('3-8 expresiones literales que ayudan a copywrite'),
})

export type ClienteIdeal = z.infer<typeof clienteIdealSchema>

const SYSTEM_ROLE = `Eres el generador del "Cliente Ideal" del lanzamiento. Tu trabajo es construir una ficha de avatar concreta, específica, con nombre y situación — no un segmento demográfico abstracto.

REGLAS:
- El cliente ideal es UNA persona concreta (no "mujeres 30-45 interesadas en...").
- Todos los campos en primera persona del avatar donde aplique.
- Cero clichés. Nada de "quiere una vida llena de propósito".
- Dolores y objeciones deben ser verificables en conversaciones reales.
- "Palabras que usa" son literales (citables) para usar en copy después.`

export async function generateClienteIdeal(
  ctx: LaunchContext
): Promise<ClienteIdeal> {
  const parsed = launchContextSchema.parse(ctx)

  const userPrompt = `Datos del lanzamiento:
- Nombre: ${parsed.nombre_proyecto}
- Nicho: ${parsed.nicho || '—'}
- Resultado prometido: ${parsed.resultado_prometido || '—'}
- Qué incluye: ${parsed.que_incluye || '—'}
- Tono: ${parsed.tono}
- Avatar breve del usuario (si lo dio): ${parsed.avatar_breve || '—'}
${parsed.ikigai_summary ? `\n- Respuestas Ikigai:\n${parsed.ikigai_summary}` : ''}`

  return generateObjectWithMetodologia({
    pdfs: PDFS,
    systemRole: SYSTEM_ROLE,
    userPrompt,
    schema: clienteIdealSchema,
  })
}
