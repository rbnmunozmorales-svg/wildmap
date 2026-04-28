// v2.0 — 2026-04-24: refactor a wrapper con caching

import { z } from 'zod'
import { generateObjectWithMetodologia } from '@/features/ai/services/callWithMetodologia'
import { launchContextSchema, type LaunchContext } from '@/features/ai/types'

const PDFS = [
  '10_📜 Profesionaliza Tu Perfil.pdf',
  '1_📜 Como Recopilar Casos de éxito.pdf',
] as const

export const tuAutoridadSchema = z.object({
  posicionamiento_una_linea: z.string().describe('Frase que explica por qué eres TÚ quien enseña esto'),
  historia_origen: z.string().describe('Por qué el creador resolvió este problema primero para sí mismo (80-150 palabras)'),
  pruebas: z.array(z.string()).describe('3-6 resultados medibles propios o de alumnos'),
  preguntas_para_recopilar_testimonios: z.array(z.string()).describe('3-5 preguntas para extraer testimonios con números'),
  señales_visibles: z.array(z.string()).describe('3-5 elementos a mostrar en bio/landing: años, clientes, menciones...'),
})

export type TuAutoridad = z.infer<typeof tuAutoridadSchema>

const SYSTEM_ROLE = `Eres el generador del bloque "Tu Autoridad" — el posicionamiento del creador.

REGLAS:
- No inventes cifras. Si no las tienes, escribe los huecos como "[X alumnos]", "[Y años]" para que el creador los rellene.
- La historia de origen nunca es perfecta. Debe incluir el momento de fracaso o el dolor que llevó al creador a construir su método.
- Las pruebas son medibles (números, resultados, tiempos). Sin "transformaciones profundas".
- Las preguntas para testimonios están orientadas a extraer números concretos de los alumnos.`

export async function generateTuAutoridad(
  ctx: LaunchContext & { nombre_creador?: string; años_experiencia?: number }
): Promise<TuAutoridad> {
  const parsed = launchContextSchema.parse({
    profile_type: ctx.profile_type,
    nombre_proyecto: ctx.nombre_proyecto,
    nicho: ctx.nicho,
    avatar_breve: ctx.avatar_breve,
    resultado_prometido: ctx.resultado_prometido,
    que_incluye: ctx.que_incluye,
    tono: ctx.tono,
    ikigai_summary: ctx.ikigai_summary,
  })

  const userPrompt = `Lanzamiento:
- Nombre: ${parsed.nombre_proyecto}
- Nicho: ${parsed.nicho || '—'}
- Resultado prometido: ${parsed.resultado_prometido || '—'}
- Nombre del creador (si se conoce): ${ctx.nombre_creador ?? '—'}
- Años de experiencia (si se conoce): ${ctx.años_experiencia ?? '—'}
- Tono: ${parsed.tono}
${parsed.ikigai_summary ? `\n- Respuestas Ikigai del creador:\n${parsed.ikigai_summary}` : ''}`

  return generateObjectWithMetodologia({
    pdfs: PDFS,
    systemRole: SYSTEM_ROLE,
    userPrompt,
    schema: tuAutoridadSchema,
  })
}
