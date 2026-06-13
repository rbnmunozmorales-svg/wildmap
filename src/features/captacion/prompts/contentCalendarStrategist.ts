/**
 * AGENTE: content-calendar-strategist
 *
 * Diseña el CALENDARIO de publicaciones según los días que falten al
 * evento. Aplica:
 *   - Arco PLF de Jeff Walker (Walker × Brunson × Hormozi)
 *   - Mezcla TOFU / MOFU / BOFU 50 / 30 / 20
 *   - Variedad de formatos (Reel, Carrusel, Story, Post largo, Directo)
 *   - Progresión psicológica (validar dolor → mostrar solución
 *     → posicionar autoridad → presentar evento → urgencia)
 *
 * Adaptativo: 7, 10, 14 o 21 días.
 */

import { z } from 'zod'
import { generateObjectWithMetodologia } from '@/features/ai/services/callWithMetodologia'
import type { LaunchContext } from '@/features/ai/types'
import { buildPromiseFormulaConstraint } from '@/features/launch/prompts/promiseFormula'
import { loadCaptacionMethodology } from './captacionMethodology'

export const FUNNEL_STAGES = ['tofu', 'mofu', 'bofu'] as const
export type FunnelStage = (typeof FUNNEL_STAGES)[number]

export const FORMATS = [
  'reel',
  'carrusel',
  'story',
  'post_largo',
  'directo',
] as const
export type ContentFormat = (typeof FORMATS)[number]

export const calendarDaySchema = z.object({
  day: z
    .number()
    .int()
    .describe('Número de día del calendario (mínimo 1 = primer día desde hoy).'),
  days_to_event: z
    .number()
    .int()
    .describe('Cuántos días faltan al evento ese día (0 = día del evento).'),
  funnel_stage: z
    .string()
    .describe('Etapa del funnel (FUNNEL_STAGES).'),
  format: z.string().describe('Formato del contenido (FORMATS).'),
  pillar: z
    .string()
    .describe(
      'Pilar narrativo del PLF: validar_dolor, mostrar_solucion, posicionar_autoridad, presentar_evento, urgencia.'
    ),
  topic: z
    .string()
    .describe('Tema del post — frase corta (≤ 12 palabras).'),
  objective: z
    .string()
    .describe('Qué se quiere conseguir ese día (≤ 14 palabras).'),
  hook_suggestion: z
    .string()
    .describe(
      'Sugerencia de hook (≤ 12 palabras). El agente reel-architect o hook-master puede luego refinar.'
    ),
  body_outline: z
    .string()
    .describe(
      'Estructura del cuerpo del post — 3-5 beats en una frase cada uno. NO el copy final; solo el outline.'
    ),
  cta: z
    .string()
    .describe(
      'CTA específico del día. En BOFU las últimas 48h usan urgencia explícita ("Mañana se cierra inscripción").'
    ),
})

export const contentCalendarSchema = z.object({
  total_days: z
    .number()
    .int()
    .describe('Total de días del calendario (entre 7 y 21).'),
  event_date_iso: z
    .string()
    .describe('Fecha del evento en ISO (yyyy-mm-dd).'),
  tofu_count: z.number().int().describe('Nº de piezas TOFU en el calendario.'),
  mofu_count: z.number().int().describe('Nº de piezas MOFU.'),
  bofu_count: z.number().int().describe('Nº de piezas BOFU.'),
  days: z
    .array(calendarDaySchema)
    .describe('Una entrada por día del calendario.'),
})
export type ContentCalendar = z.infer<typeof contentCalendarSchema>

export interface BuildCalendarInput {
  ctx: LaunchContext
  /** Total de días del calendario (7-21). Por defecto 14. */
  totalDays?: 7 | 10 | 14 | 21
  /** Fecha del evento ISO. Por defecto, lee de ctx.event_date. */
  eventDateIso?: string
}

export async function buildContentCalendar(
  input: BuildCalendarInput
): Promise<ContentCalendar> {
  const { ctx, totalDays = 14 } = input
  const eventDateIso =
    input.eventDateIso ??
    ctx.event_date ??
    new Date(Date.now() + totalDays * 86400000).toISOString().slice(0, 10)

  const metodologia = await loadCaptacionMethodology()

  const systemRole = `Eres "content-calendar-strategist", un agente especializado en diseñar
calendarios de contenido para LANZAMIENTOS de productos digitales.

Aplicas la metodología PLF (Jeff Walker) condimentada con Brunson
(perfect webinar), Hormozi ($100M Leads) y Vilma Núñez (matriz
editorial). Conoces el reparto TOFU 50% / MOFU 30% / BOFU 20% y los
5 pilares narrativos: validar_dolor → mostrar_solucion →
posicionar_autoridad → presentar_evento → urgencia.

REGLAS INVIOLABLES:
1. El reparto TOFU/MOFU/BOFU se respeta dentro de ±5%. Si el total es
   14 días: 7 TOFU, 4 MOFU, 3 BOFU.
2. La progresión es lineal: TOFU primero, BOFU al final. NUNCA mezclar
   un BOFU al inicio o un TOFU el día del evento.
3. Mezcla de formatos: máximo 2 días seguidos con el mismo formato.
   Reels predominan (60%), pero hay carruseles, stories, posts largos
   y al menos 1 directo en los últimos 5 días.
4. \`days_to_event\` correcto: día 1 = total_days, ..., último día = 0.
5. \`pillar\` coherente con \`funnel_stage\`:
   - TOFU → validar_dolor o mostrar_solucion
   - MOFU → posicionar_autoridad o presentar_evento
   - BOFU → presentar_evento o urgencia
6. CTAs:
   - TOFU/MOFU: comment-to-DM con keyword, "guarda esto", "comparte".
   - BOFU: "apúntate ahora", "últimas 24h", "mañana cerramos".
7. \`hook_suggestion\` ≤ 12 palabras. \`body_outline\` es estructura,
   no copy final.

${buildPromiseFormulaConstraint('evento')}

CONTEXTO METODOLÓGICO (referencia canónica):
${metodologia}`

  const userPrompt = `Diseña un calendario de ${totalDays} días previos al evento.

CONTEXTO DEL LANZAMIENTO:
- Avatar: ${ctx.avatar_breve ?? ctx.nicho ?? '—'}
- Resultado prometido: ${ctx.resultado_prometido ?? '—'}
- Tono de marca: ${ctx.tono ?? 'cercano_divertido'}
- Nombre del evento: ${ctx.event_name ?? '—'}
- Promesa del evento: ${ctx.event_promise ?? '—'}
- Fecha del evento: ${eventDateIso}

Devuelve el JSON con ${totalDays} entradas en \`days\`. Respeta el
reparto TOFU/MOFU/BOFU y la progresión obligatoria.`

  return generateObjectWithMetodologia({
    schema: contentCalendarSchema,
    systemRole,
    userPrompt,
    pdfs: [],
  })
}
