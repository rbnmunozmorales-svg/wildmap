/**
 * AGENTE: content-calendar-strategist
 *
 * Diseña el CALENDARIO de publicaciones según los días que falten al
 * evento. Aplica:
 *   - Arco PLF de Jeff Walker (Walker × Brunson × Hormozi)
 *   - Mezcla TOFU / MOFU / BOFU 50 / 30 / 20
 *   - SOLO 2 formatos: REELS (80%) y CARRUSELES (20%)
 *   - Día sí / día no: se publica DÍAS ALTERNOS (los días no hay
 *     publicación, son de descanso)
 *   - Progresión psicológica (validar dolor → mostrar solución →
 *     posicionar autoridad → presentar evento → urgencia)
 *
 * Adaptativo: total_days = ventana TOTAL (7-21). Las publicaciones
 * caen en días alternos = ceil(total_days / 2) piezas.
 */

import { z } from 'zod'
import { generateObjectWithMetodologia } from '@/features/ai/services/callWithMetodologia'
import type { LaunchContext } from '@/features/ai/types'
import { buildPromiseFormulaConstraint } from '@/features/launch/prompts/promiseFormula'
import { loadCaptacionMethodology } from './captacionMethodology'

export const FUNNEL_STAGES = ['tofu', 'mofu', 'bofu'] as const
export type FunnelStage = (typeof FUNNEL_STAGES)[number]

export const FORMATS = ['reel', 'carrusel'] as const
export type ContentFormat = (typeof FORMATS)[number]

export const calendarDaySchema = z.object({
  day: z
    .number()
    .describe(
      'Número de día de PUBLICACIÓN dentro de la ventana (1 = primer día desde hoy, 3 = dentro de 3 días, etc.). Como se publica día sí / día no, son números IMPARES o pares pero saltando: 1, 3, 5, 7… (o 2, 4, 6…).'
    ),
  days_to_event: z
    .number()
    .describe('Cuántos días faltan al evento ese día concreto (0 = día del evento).'),
  funnel_stage: z
    .string()
    .describe('Etapa del funnel — uno de: "tofu", "mofu" o "bofu".'),
  format: z
    .string()
    .describe('Formato — SOLO "reel" o "carrusel". 80% reels, 20% carruseles.'),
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
      'Sugerencia de hook (≤ 12 palabras). El agente reel-architect o carousel-architect puede luego refinar.'
    ),
  body_outline: z
    .string()
    .describe(
      'Estructura del cuerpo del post — 3-5 beats en una frase cada uno. NO es el copy final; solo el outline.'
    ),
  cta: z
    .string()
    .describe(
      'CTA específico del día. En BOFU últimas 48h usan urgencia explícita ("Mañana se cierra inscripción").'
    ),
})

export const contentCalendarSchema = z.object({
  total_days: z
    .number()
    .describe('Ventana TOTAL de días desde hoy hasta el evento (7-21).'),
  event_date_iso: z
    .string()
    .describe('Fecha del evento en ISO (yyyy-mm-dd).'),
  tofu_count: z.number().describe('Nº de piezas TOFU en el calendario.'),
  mofu_count: z.number().describe('Nº de piezas MOFU.'),
  bofu_count: z.number().describe('Nº de piezas BOFU.'),
  reels_count: z
    .number()
    .describe('Nº de piezas formato REEL (debe ser aproximadamente 80% del total).'),
  carruseles_count: z
    .number()
    .describe('Nº de piezas formato CARRUSEL (debe ser aproximadamente 20% del total).'),
  days: z
    .array(calendarDaySchema)
    .describe(
      'Una entrada por DÍA DE PUBLICACIÓN. NO hay entradas para los días de descanso. Total = ceil(total_days / 2).'
    ),
})
export type ContentCalendar = z.infer<typeof contentCalendarSchema>

export interface BuildCalendarInput {
  ctx: LaunchContext
  /** Ventana total de días (7-21). Por defecto 14. */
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
  const publishCount = Math.ceil(totalDays / 2)
  const reelsTarget = Math.round(publishCount * 0.8)
  const carruselesTarget = publishCount - reelsTarget

  const systemRole = `Eres "content-calendar-strategist", un agente especializado en diseñar
calendarios de contenido para LANZAMIENTOS de productos digitales.

Aplicas la metodología PLF (Jeff Walker) condimentada con Brunson
(perfect webinar), Hormozi ($100M Leads) y Vilma Núñez (matriz
editorial). Conoces el reparto TOFU 50% / MOFU 30% / BOFU 20% y los
5 pilares narrativos: validar_dolor → mostrar_solucion →
posicionar_autoridad → presentar_evento → urgencia.

REGLAS INVIOLABLES:
1. SOLO dos formatos: REEL y CARRUSEL. Reparto OBLIGATORIO ~80%
   reels / ~20% carruseles. NO uses "story", "post_largo", "directo"
   — no existen en este sistema.
2. Las publicaciones caen en DÍAS ALTERNOS (día sí / día no). Si la
   ventana son ${totalDays} días, devuelves ${publishCount}
   entradas en \`days\`, con \`day\` = 1, 3, 5, 7… (o 2, 4, 6… si
   prefieres empezar el día siguiente — elige el patrón que mejor
   distribuya TOFU/MOFU/BOFU). NUNCA dos días consecutivos con
   publicación.
3. El reparto TOFU/MOFU/BOFU se respeta dentro de ±5%:
   ${publishCount} piezas → ${Math.round(publishCount * 0.5)} TOFU,
   ${Math.round(publishCount * 0.3)} MOFU, ${Math.round(
     publishCount * 0.2
   )} BOFU. Progresión lineal: TOFU al principio, BOFU al final.
4. \`days_to_event\` correcto: si \`day\` = N, entonces
   \`days_to_event\` = total_days - N.
5. \`pillar\` coherente con \`funnel_stage\`:
   - TOFU → validar_dolor o mostrar_solucion
   - MOFU → posicionar_autoridad o presentar_evento
   - BOFU → presentar_evento o urgencia
6. CTAs:
   - TOFU/MOFU: comment-to-DM con keyword, "guarda esto", "comparte".
   - BOFU: "apúntate ahora", "últimas 24h", "mañana cerramos".
7. \`hook_suggestion\` ≤ 12 palabras. \`body_outline\` es estructura,
   no copy final.
8. Reparto formato dentro del funnel: los CARRUSELES son ideales para
   MOFU (educación/posicionamiento) y a veces TOFU (lista_de_errores
   detiene scroll bien). Los REELS dominan TOFU (ganchos rápidos) y
   BOFU (urgencia con cara visible). Ajusta el reparto siguiendo esa
   lógica.
9. PROHIBIDO inventar testimonios, casos reales o cifras concretas
   en los outlines (recuerda que el creador puede no tener casos).

${buildPromiseFormulaConstraint('evento')}

CONTEXTO METODOLÓGICO (referencia canónica):
${metodologia}`

  const userPrompt = `Diseña un calendario para una ventana de ${totalDays} días previos al evento.
Publicación en DÍAS ALTERNOS: total esperado = ${publishCount} piezas.
Reparto formato objetivo: ${reelsTarget} reels + ${carruselesTarget} carruseles.

CONTEXTO DEL LANZAMIENTO:
- Avatar: ${ctx.avatar_breve ?? ctx.nicho ?? '—'}
- Resultado prometido: ${ctx.resultado_prometido ?? '—'}
- Tono de marca: ${ctx.tono ?? 'cercano_divertido'}
- Nombre del evento: ${ctx.event_name ?? '—'}
- Promesa del evento: ${ctx.event_promise ?? '—'}
- Fecha del evento: ${eventDateIso}

Devuelve el JSON con ${publishCount} entradas en \`days\` (una por DÍA
DE PUBLICACIÓN, saltando un día entre publicaciones). Respeta el
reparto TOFU/MOFU/BOFU y la progresión obligatoria, y el reparto
80% reels / 20% carruseles.`

  return generateObjectWithMetodologia({
    schema: contentCalendarSchema,
    systemRole,
    userPrompt,
    pdfs: [],
  })
}
