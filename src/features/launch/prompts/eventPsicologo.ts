/**
 * AGENTE: Estructura Psicológica de Eventos ("event-psicologo")
 *
 * Este agente es el ÚNICO responsable de generar el guion del evento
 * gratuito de un lanzamiento. Conoce la metodología "El Método"
 * (oportunidad → posibilidad → oferta) y la adapta a 1, 2 o 3 días.
 *
 * Lo invocan:
 *   - /mi-lanzamiento/evento (para rellenar los módulos por día)
 *   - /slides (para generar el deck de cada día con el guion correcto)
 *   - /mi-lanzamiento/calentamiento (para enlazar pre-mensajes con el guion)
 *
 * Fuente de verdad: docs/Metodologia/EL_METODO_EVENTO/METODOLOGIA_EVENTO.md
 */

import fs from 'node:fs/promises'
import path from 'node:path'
import { z } from 'zod'
import { generateObjectWithMetodologia } from '@/features/ai/services/callWithMetodologia'
import type { LaunchContext } from '@/features/ai/types'
import { buildPromiseFormulaConstraint } from './promiseFormula'

/**
 * La biblia del agente. Está en docs/Metodologia/EL_METODO_EVENTO.
 * La cargamos en memoria una vez por proceso para reutilizar el cache
 * de Anthropic (5 min) en todas las llamadas posteriores.
 */
let _metodologiaCache: string | null = null
async function loadMetodologia(): Promise<string> {
  if (_metodologiaCache) return _metodologiaCache
  const filepath = path.join(
    process.cwd(),
    'docs',
    'Metodologia',
    'EL_METODO_EVENTO',
    'METODOLOGIA_EVENTO.md'
  )
  try {
    _metodologiaCache = await fs.readFile(filepath, 'utf8')
  } catch {
    // En producción si no encuentra el fichero, no rompemos — solo
    // perdemos el grounding canónico (el system prompt sigue dando
    // la estructura mínima).
    _metodologiaCache = ''
  }
  return _metodologiaCache
}

// ─────────────────────────────────────────────────────────────────────
// Tipos públicos
// ─────────────────────────────────────────────────────────────────────

export type DayPsychFunction =
  | 'oportunidad'
  | 'posibilidad'
  | 'oferta'

export type EventDayBlockKind =
  // Día 1 — Oportunidad
  | 'calibracion'
  | 'bienvenida_ritual'
  | 'promesa_techo'
  | 'mapa_dias'
  | 'diagnostico_chat'
  | 'dolores_emocionales'
  | 'filtro_inverso'
  | 'promesa_dia'
  | 'mantra'
  | 'bloque_oportunidad'
  | 'bloque_vehiculo'
  | 'bloque_idea'
  | 'bloque_metodologia'
  | 'cierre_dia'
  // Día 2 — Posibilidad
  | 'recap_ancla'
  | 'reframe_oportunidad'
  | 'nueva_identidad'
  | 'metodo_propio'
  | 'casos_espejo'
  | 'demo_accionable'
  | 'demolicion_objeciones'
  | 'pre_suasion'
  // Día 3 — Oferta
  | 'recap_journey'
  | 'reframe_decidir'
  | 'dicotomia_identidad'
  | 'revelacion_framework'
  | 'prueba_social_cifras'
  | 'pitch_frase'
  | 'promesas_pilares'
  | 'stack_valor'
  | 'bonos_escalonados'
  | 'ancla_precio'
  | 'garantia'
  | 'triple_escasez'
  | 'objeciones_socraticas'
  | 'cta_llamada'
  | 'cierre_mantra'

/** Un bloque dentro de un día del evento. */
export const eventBlockSchema = z.object({
  kind: z.string().describe('Identificador del tipo de bloque (de la metodología)'),
  title: z.string().describe('Título visible del bloque, max 8 palabras'),
  function_psychological: z
    .string()
    .describe('Función psicológica que cumple ESTE bloque (1 frase)'),
  script: z
    .string()
    .describe(
      'Guion textual del bloque listo para slide o para que el lanzador diga en vivo. 60-180 palabras según importancia. Tono cercano-directo.'
    ),
  slides_count_suggested: z
    .number()
    .int()
    .min(1)
    .max(8)
    .describe('Cuántas slides cubren este bloque'),
})

export type EventBlock = z.infer<typeof eventBlockSchema>

/** Un día completo del evento. */
export const eventDaySchema = z.object({
  day_number: z.number().int().min(1).max(3),
  psych_function: z.enum(['oportunidad', 'posibilidad', 'oferta']),
  title: z
    .string()
    .describe(
      'Título visible del día (ej. "Día 1 — La Oportunidad"). Max 10 palabras.'
    ),
  promise: z
    .string()
    .describe(
      'Una sola frase: qué se llevará el asistente al terminar ESTE día (no el evento). Sin mencionar producto en Día 1/2.'
    ),
  blocks: z
    .array(eventBlockSchema)
    .min(3)
    .max(16)
    .describe('Bloques en orden secuencial siguiendo la metodología'),
  closing_hook: z
    .string()
    .describe('Gancho final que enlaza con el día siguiente (o el cierre si es el último). 30-50 palabras.'),
})

export type EventDay = z.infer<typeof eventDaySchema>

// ─────────────────────────────────────────────────────────────────────
// Helper: distribución de funciones psicológicas según duración
// ─────────────────────────────────────────────────────────────────────

export function getDayFunctions(
  durationDays: 1 | 2 | 3
): DayPsychFunction[] {
  if (durationDays === 3) return ['oportunidad', 'posibilidad', 'oferta']
  if (durationDays === 2) {
    // Día 1 fusiona oportunidad+posibilidad. Día 2 = oferta.
    return ['posibilidad', 'oferta'] // "posibilidad" implica también oportunidad
  }
  // 1 día — todo comprimido, etiquetamos como "oferta" porque acaba en venta
  return ['oferta']
}

// ─────────────────────────────────────────────────────────────────────
// PROMPT
// ─────────────────────────────────────────────────────────────────────

function buildSystemPrompt(durationDays: 1 | 2 | 3, dayNumber: number, fn: DayPsychFunction): string {
  return `
Eres "event-psicologo", un agente especializado EXCLUSIVAMENTE en
diseñar la estructura psicológica de eventos gratuitos de lanzamiento
de productos digitales.

Tu biblia es la metodología "El Método":
  DÍA 1 — LA OPORTUNIDAD (que sea VIABLE)
  DÍA 2 — LA POSIBILIDAD (que ÉL pueda)
  DÍA 3 — LA OFERTA       (que DECIDA comprar)

REGLAS INVIOLABLES:
1. El evento es GRATUITO. NUNCA menciones precio en Día 1 ni Día 2.
   El precio solo aparece en el bloque "ancla_precio" del Día 3.
2. El asistente es protagonista — usa "tú", no "hay gente que…".
3. Cada bloque cumple UNA función psicológica clara, no mezclar.
4. El mantra de la marca debe aparecer mínimo 3 veces por día.
5. Cada bloque conceptual debe llevar al menos UNA mención de caso real
   (puede ser placeholder "[Caso de Aurora — XXk€ en N meses]" si la
   marca aún no tiene casos).
6. Vocabulario propietario: si el contexto da términos jergales
   ("Salvaje", "Ofensivo Amor"), úsalos ritualmente.
7. El último bloque siempre debe enlazar con el siguiente día (o cierre).

ESTE DÍA EN CONCRETO:
- Duración total del evento: ${durationDays} día(s)
- Día número: ${dayNumber}
- Función psicológica: ${fn.toUpperCase()}

${
  fn === 'oportunidad'
    ? `
ESTRUCTURA OBLIGATORIA (14 bloques en este orden):
  1. calibracion · 2. bienvenida_ritual · 3. promesa_techo
  4. mapa_dias · 5. diagnostico_chat · 6. dolores_emocionales
  7. filtro_inverso · 8. promesa_dia · 9. mantra
  10. bloque_oportunidad · 11. bloque_vehiculo · 12. bloque_idea
  13. bloque_metodologia · 14. cierre_dia

  La idea es que el asistente termine el día CREYENDO que es viable
  vivir de su conocimiento ahora mismo. Sin mencionar el producto.
`
    : fn === 'posibilidad'
      ? `
ESTRUCTURA OBLIGATORIA (8 bloques en este orden):
  1. recap_ancla · 2. reframe_oportunidad · 3. nueva_identidad
  4. metodo_propio · 5. casos_espejo · 6. demo_accionable
  7. demolicion_objeciones · 8. pre_suasion

  La idea es que el asistente termine el día CREYENDO que ÉL es capaz
  de hacerlo. Demuéstrale el método con un caso aplicable a él.
  Siembra (sin precio) la oferta de mañana.
${
  durationDays === 2
    ? '  IMPORTANTE: este día también debe incluir los CONCEPTOS de OPORTUNIDAD comprimidos (datos de mercado, "es viable") porque solo hay 2 días totales.'
    : ''
}
`
      : `
ESTRUCTURA OBLIGATORIA (15 bloques en este orden):
  1. recap_journey · 2. reframe_decidir · 3. dicotomia_identidad
  4. revelacion_framework · 5. prueba_social_cifras · 6. pitch_frase
  7. promesas_pilares · 8. stack_valor · 9. bonos_escalonados
  10. ancla_precio · 11. garantia · 12. triple_escasez
  13. objeciones_socraticas · 14. cta_llamada · 15. cierre_mantra

  La idea es que el asistente DECIDA hoy. Aquí SÍ aparece el producto,
  precio, bonos. Reframe: "hoy no aprendes, decides".
${
  durationDays === 1
    ? '  IMPORTANTE: este es el ÚNICO día. Debe abrir con calibración/bienvenida y comprimir OPORTUNIDAD + POSIBILIDAD antes de la oferta (3 secciones internas).'
    : ''
}
`
}

FORMATO DE SALIDA: Devuelve el JSON conforme al schema. El "script" de
cada bloque es texto listo para slide (60-180 palabras, tono directo).
`
}

// ─────────────────────────────────────────────────────────────────────
// API pública
// ─────────────────────────────────────────────────────────────────────

export interface GenerateDayInput {
  ctx: LaunchContext
  durationDays: 1 | 2 | 3
  dayNumber: 1 | 2 | 3
  /** Mantra/eslogan repetido (opcional). */
  mantra?: string
  /** Historia breve de la creadora (opcional). */
  creadoraHistoriaBreve?: string
}

export async function generateEventDay(
  input: GenerateDayInput
): Promise<EventDay> {
  const { ctx, durationDays, dayNumber } = input

  // Validación: día solicitado coherente con duración
  if (dayNumber > durationDays) {
    throw new Error(
      `Día ${dayNumber} no existe en evento de ${durationDays} día(s)`
    )
  }

  const fn = getDayFunctions(durationDays)[dayNumber - 1]
  if (!fn) throw new Error(`Sin función psicológica para día ${dayNumber}`)

  const metodologia = await loadMetodologia()
  // En Día 1/2 la promesa habla del EVENTO gratuito. En Día 3
  // (función "oferta") la promesa habla del PROGRAMA de pago.
  const promiseAudience: 'evento' | 'formacion' =
    fn === 'oferta' ? 'formacion' : 'evento'
  const systemRole = `${buildSystemPrompt(durationDays, dayNumber, fn)}

${buildPromiseFormulaConstraint(promiseAudience)}

CONTEXTO ESTRUCTURAL (referencia canónica — esto es tu biblia):
${metodologia}`

  const userPrompt = `
Contexto del lanzamiento:
- Nombre del evento: ${ctx.event_name ?? '(sin nombre aún)'}
- Promesa del evento: ${ctx.event_promise ?? '(no definida)'}
- Nicho / avatar breve: ${ctx.avatar_breve ?? ctx.nicho ?? ''}
- Resultado prometido: ${ctx.resultado_prometido ?? ''}
- Tono: ${ctx.tono ?? 'cercano_divertido'}
- Producto que se vende (solo usar en Día 3): ${ctx.producto_nombre ?? ''}
- Precio final del producto (solo Día 3): ${ctx.precio_final ?? ''}
- Mantra/eslogan repetido: ${input.mantra ?? ''}
- Historia breve de la creadora: ${input.creadoraHistoriaBreve ?? ''}

Genera AHORA el día ${dayNumber} completo siguiendo la estructura
obligatoria y las reglas inviolables. No omitas bloques.`

  return await generateObjectWithMetodologia({
    schema: eventDaySchema,
    systemRole,
    userPrompt,
    pdfs: [],
  })
}

/**
 * Genera TODO el evento de N días en paralelo.
 *
 * Útil para la pantalla `/onboarding/generando` donde queremos producir
 * el guion completo de los N días de una vez.
 */
export async function generateFullEvent(
  ctx: LaunchContext,
  durationDays: 1 | 2 | 3,
  options?: { mantra?: string; creadoraHistoriaBreve?: string }
): Promise<EventDay[]> {
  const days = Array.from({ length: durationDays }, (_, i) => (i + 1) as 1 | 2 | 3)
  return await Promise.all(
    days.map((dayNumber) =>
      generateEventDay({
        ctx,
        durationDays,
        dayNumber,
        mantra: options?.mantra,
        creadoraHistoriaBreve: options?.creadoraHistoriaBreve,
      })
    )
  )
}
