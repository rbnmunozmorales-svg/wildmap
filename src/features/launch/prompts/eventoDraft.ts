import { z } from 'zod'
import { generateObjectWithMetodologia } from '@/features/ai/services/callWithMetodologia'
import type { LaunchContext } from '@/features/ai/types'
import { buildPromiseFormulaConstraint } from './promiseFormula'

const PDFS = [
  '15_📜 Como Escribir anuncios ganadores.pdf',
  '18_M3 - PROPUESTA UNICA DE VALOR.pdf',
] as const

export const eventoDraftSchema = z.object({
  event_promise: z
    .string()
    .describe(
      'Frase clara que dice qué se llevará el asistente DEL EVENTO gratuito (no del producto). 1-2 frases.'
    ),
  event_transformation: z
    .string()
    .describe(
      'Antes/después del asistente al terminar el evento. Concreto, no vago. 60-100 palabras.'
    ),
  event_why_attend: z
    .string()
    .describe(
      'Argumento único de por qué venir AHORA. Sin precios. Sin programa. 50-90 palabras.'
    ),
  event_takeaways: z
    .array(z.string())
    .describe(
      '5-7 cosas concretas que el asistente se LLEVA del evento. Cada una empieza con sustantivo accionable o verbo. NO menciona el producto que vendrás luego.'
    ),
  event_modules: z
    .array(
      z.object({
        day: z.number().describe('Número del día/sesión, empezando en 1'),
        title: z.string().describe('Título corto del día/sesión (3-7 palabras)'),
        description: z
          .string()
          .describe(
            'Una frase de qué verá el asistente ese día. Concreto, sin marketing.'
          ),
      })
    )
    .describe(
      'Lista de días/sesiones del evento. Tantos items como event_duration_days. Cada item es lo que se enseña ese día EN EL EVENTO (no del programa).'
    ),
})

export type EventoDraft = z.infer<typeof eventoDraftSchema>

const SYSTEM_ROLE = `Eres el generador del contenido del EVENTO GRATUITO de Emprendimiento Salvaje.

Tu trabajo es producir el material que el creador usará para describir su evento gratuito de captación: la promesa, la transformación que da el evento, los takeaways concretos del evento y el contenido por día/sesión.

⚠️ REGLA INVIOLABLE — EVENTO ≠ PRODUCTO
Solo hablas DEL EVENTO GRATUITO. JAMÁS del programa, mentoría, membresía, curso o producto que se venderá DESPUÉS del evento.

PALABRAS PROHIBIDAS:
- "membresía", "mensual", "cuota", "suscripción", "cancela cuando quieras"
- "ciclo", "puertas cerradas", "cohorte", "carrito", "5 días para inscribirte"
- "programa", "curso", "mentoría", "acceso al programa"
- precios numéricos del producto (€, $), financiación, early bird, descuento
- "garantía de devolución", "30 días para probar"
- "módulos del programa", "duración del programa"

CONCEPTOS PERMITIDOS:
- "Sesión 1", "Día 2", "lo que verás en el directo"
- "Te llevas X del evento", "Aprenderás Y en este taller"
- "100% gratuito", "sin tarjeta", "sin compromiso"

REGLAS DE CONTENIDO:
- 1ª persona del creador.
- Concreto, sin humo. Cada frase nombra una cosa específica.
- Si el evento dura N días, devuelve EXACTAMENTE N items en event_modules con day=1..N.
- Los takeaways son cosas que el asistente se lleva DEL EVENTO en sí, no del programa que vendrás luego.
- La transformación es realista: lo que cambia con asistir 1-3 días a un evento gratuito, no lo que cambia con un programa de meses.
- Español neutro hispanohablante.

${buildPromiseFormulaConstraint('evento')}`

export async function generateEventoDraft(
  ctx: LaunchContext,
  partial: {
    event_name: string
    event_format?: string | null
    event_duration_days: number
  }
): Promise<EventoDraft> {
  const formatLabel: Record<string, string> = {
    taller_live: 'Taller en directo',
    masterclass: 'Masterclass',
    reto: 'Reto',
    webinar: 'Webinar',
    workshop: 'Workshop',
    sesion_live: 'Sesión live',
  }

  const adnLines: string[] = []
  if (ctx.proposito) adnLines.push(`Propósito: ${ctx.proposito}`)
  if (ctx.valores && ctx.valores.length)
    adnLines.push(`Valores: ${ctx.valores.join(', ')}`)
  if (ctx.enemigo_comun) adnLines.push(`Enemigo común: ${ctx.enemigo_comun}`)
  if (ctx.factor_x) adnLines.push(`Factor X: ${ctx.factor_x}`)

  const userPrompt = `Genera el contenido del evento gratuito.

═══ EVENTO ═══
Nombre del evento: ${partial.event_name}
Formato: ${partial.event_format ? formatLabel[partial.event_format] ?? partial.event_format : 'taller en directo'}
Duración: ${partial.event_duration_days} día(s) — devuelve event_modules con EXACTAMENTE ${partial.event_duration_days} items

═══ AVATAR ═══
Para quién: ${ctx.para_quien || ctx.avatar_breve || '—'}

${adnLines.length ? `═══ ADN DE LA MARCA ═══\n${adnLines.join('\n')}\n` : ''}
${ctx.ikigai_summary ? `═══ IKIGAI DEL CREADOR ═══\n${ctx.ikigai_summary}\n` : ''}
⚠️ Recordatorio final: este es el contenido del EVENTO GRATUITO. NO menciones precios, programas, mensualidades, "cancela cuando quieras", carrito, ni nada que pertenezca al producto que se venderá DESPUÉS del evento.`

  return generateObjectWithMetodologia({
    pdfs: PDFS,
    systemRole: SYSTEM_ROLE,
    userPrompt,
    schema: eventoDraftSchema,
  })
}
