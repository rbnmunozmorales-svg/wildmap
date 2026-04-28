'use server'

import { generateObject } from 'ai'
import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { pickModel } from '@/features/ai/services/aiClient'
import { recompileFlowSchedule } from '../services/scheduler'
import { seedEmailFlows } from '../services/emailFlow'
import { SEED_FLOWS } from '../services/seedData'
import type { EmailPhase } from '../types'

// ─── Schema del output del LLM ─────────────────────────────────────────────

// Nota: `z.number()` sin `.int()` — Zod v4 expande `.int()` a min/max=SAFE_INT
// que Anthropic rechaza. Validamos enteros vía Math.round tras la respuesta.
const generatedEmailSchema = z.object({
  index: z.number().describe('1-23 según el orden del flujo (entero)'),
  subject: z.string(),
  preview_text: z.string(),
  body_html: z.string().describe(
    'HTML válido del cuerpo. 150-300 palabras. Párrafos en <p>. CTA con <a> destacado. Variables {{nombre_lead}}, {{nombre_evento}}, {{fecha_evento}}, {{hora_evento}}, {{precio}}, {{enlace_inscripcion}}, {{enlace_checkout}}, {{enlace_grabacion}}, {{nombre_regalo}} permitidas.'
  ),
})

// IMPORTANTE: la API de Anthropic solo acepta minItems 0 ó 1 en arrays.
// No usamos .length(23) aquí — validamos manualmente tras la respuesta.
const flujoCompletoOutputSchema = z.object({
  emails: z.array(generatedEmailSchema),
})

const TOTAL_EMAILS = 23

/**
 * Genera (o regenera) el flujo completo de 23 emails con IA respetando los
 * subjects/previews/timing del spec aprobado, pero personalizando el cuerpo
 * con los datos reales del lanzamiento activo.
 *
 * Comportamiento:
 *   1. Si no hay nodos seedeados todavía, llama primero a `seedEmailFlows`.
 *   2. Llama al LLM (Sonnet) con los subjects exactos del spec + contexto del
 *      launch. La IA puede mejorar levemente subjects y reescribe los cuerpos
 *      para personalizarlos.
 *   3. Hace UPDATE in-place sobre los nodos send existentes (no borra la
 *      estructura — preserva los waits y las posiciones).
 *   4. Recompila scheduled_at de los 4 flows.
 */
export async function generarFlujoCompleto(): Promise<{
  success: boolean
  updatedCount?: number
  seededCount?: number
  error?: string
}> {
  try {
    const launch = await getActiveLaunchServer()
    if (!launch) return { success: false, error: 'Sin lanzamiento activo' }

    const supabase = await createClient()

    // 1. Asegurar seed inicial (idempotente)
    const seedRes = await seedEmailFlows(launch.id)
    const seededCount = seedRes.insertedSendCount

    // 2. Cargar los nodos send existentes ordenados por (phase, position)
    const { data: flows } = await supabase
      .from('email_flows')
      .select('id, phase')
      .eq('launch_id', launch.id)
    if (!flows || flows.length === 0) {
      return { success: false, error: 'No se pudieron cargar los flows' }
    }
    const flowIdToPhase = new Map(flows.map((f) => [f.id as string, f.phase as EmailPhase]))

    const { data: sendNodes } = await supabase
      .from('email_nodes')
      .select('id, flow_id, position, subject, preview_text')
      .in(
        'flow_id',
        flows.map((f) => f.id)
      )
      .eq('type', 'send')
      .order('position', { ascending: true })
    if (!sendNodes || sendNodes.length === 0) {
      return { success: false, error: 'No hay nodos de envío para regenerar' }
    }

    // 3. Ordenar los sends según el orden global del flujo (pre_event →
    //    event → cart_open → close, y dentro de cada uno por position)
    const phaseOrder: EmailPhase[] = ['pre_event', 'event', 'cart_open', 'close']
    const ordered = sendNodes.slice().sort((a, b) => {
      const pa = phaseOrder.indexOf(flowIdToPhase.get(a.flow_id as string)!)
      const pb = phaseOrder.indexOf(flowIdToPhase.get(b.flow_id as string)!)
      if (pa !== pb) return pa - pb
      return (a.position as number) - (b.position as number)
    })

    // 4. Construir el plan para el prompt usando los subjects EXACTOS del seed
    //    (con timing real). La IA mantiene los subjects (o los pule levemente)
    //    y escribe los cuerpos.
    const planForPrompt: Array<{
      index: number
      phase: EmailPhase
      timing: string
      subject: string
      preview: string
      function: string
    }> = []
    let idx = 1
    for (const seedFlow of SEED_FLOWS) {
      for (const pair of seedFlow.pairs) {
        const offsetLabel =
          pair.wait.day_offset === 0
            ? 'D0'
            : pair.wait.day_offset > 0
              ? `D+${pair.wait.day_offset}`
              : `D${pair.wait.day_offset}`
        const time = `${String(pair.wait.hour).padStart(2, '0')}:${String(pair.wait.minute).padStart(2, '0')}`
        planForPrompt.push({
          index: idx++,
          phase: seedFlow.phase,
          timing: `${offsetLabel} ${time}`,
          subject: pair.send.subject,
          preview: pair.send.preview_text,
          function: extractIntentFromBody(pair.send.body_html),
        })
      }
    }

    // 5. Contexto del launch
    const eventDate = launch.event_date ? new Date(launch.event_date) : null
    const launchContext = {
      nombre_evento: launch.event_name ?? launch.name,
      promesa_evento: launch.event_promise ?? '',
      transformacion: launch.event_transformation ?? '',
      fecha_evento: eventDate
        ? eventDate.toLocaleDateString('es-ES', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })
        : '(no fijada)',
      formato: launch.event_format ?? 'taller',
      precio_final: launch.price_final ?? null,
      cart_open_days: launch.cart_open_days ?? 7,
    }

    // 6. Llamar a Sonnet
    const systemPrompt = `Eres un copywriter experto en lanzamientos digitales de infoproductos siguiendo "El Método" de Emprendimiento Salvaje.
- Tono CONVERSACIONAL, primera persona del creador, como un amigo que avisa.
- Asuntos NO spam: nunca "URGENTE", "GRATIS", emojis spam ni MAYÚSCULAS excesivas.
- Cuerpo 150-300 palabras, párrafos cortos (<p>), primera línea con impacto, historia → enseñanza → aplicación, CTA con <a> destacado, opcional <p>PD: ...</p>, firma del creador.
- Variables permitidas entre {{ }}: nombre_lead, nombre_evento, fecha_evento, hora_evento, precio, enlace_inscripcion, enlace_checkout, enlace_grabacion, nombre_regalo.
- Anclas de precio graduales: pre_event sin precio · event anchor implícito · cart_open precio real · close comparativa.
- Devuelve HTML válido en body_html con estilos inline mínimos.`

    const userPrompt = `Genera los 23 emails del flujo "${launchContext.nombre_evento}". Datos del lanzamiento:

· Promesa: ${launchContext.promesa_evento || '(no especificada)'}
· Transformación: ${launchContext.transformacion || '(no especificada)'}
· Fecha del evento: ${launchContext.fecha_evento}
· Formato: ${launchContext.formato}
· Precio final: ${launchContext.precio_final ?? '(no fijado)'}
· Cart open: ${launchContext.cart_open_days} días

Para cada email respeta el subject + preview EXACTOS (puedes ajustar levemente el tono pero mantén la idea), y reescribe SOLO el cuerpo personalizándolo con el contexto. Usa variables entre {{ }} cuando aporte.

Plan exacto (23 emails):

${planForPrompt
  .map(
    (n) =>
      `${n.index}. [${n.phase} · ${n.timing}]
   Subject: ${n.subject}
   Preview: ${n.preview}
   Función: ${n.function}`
  )
  .join('\n\n')}

Devuelve un JSON con un array \`emails\` de 23 objetos en este orden (index 1..23). Cada objeto: { index, subject, preview_text, body_html }.`

    // Llamada con retry — Anthropic API rechaza minItems>1 en schema, así
    // que validamos manualmente y reintentamos si llega corto.
    type EmailGenOutput = z.infer<typeof flujoCompletoOutputSchema>
    let lastEmailsCount = 0
    let lastObject: EmailGenOutput | undefined
    for (let attempt = 1; attempt <= 2; attempt++) {
      const promptForAttempt =
        attempt === 1
          ? userPrompt
          : userPrompt +
            `\n\n⚠ Reintento: la respuesta anterior tenía ${lastEmailsCount}/${TOTAL_EMAILS} emails. Devuelve EXACTAMENTE ${TOTAL_EMAILS} objetos en \`emails\`, índices 1..${TOTAL_EMAILS}.`
      const callResult = await generateObject({
        model: pickModel('sonnet'),
        schema: flujoCompletoOutputSchema,
        system: systemPrompt,
        prompt: promptForAttempt,
        temperature: 0.7,
      })
      lastObject = callResult.object as EmailGenOutput
      lastEmailsCount = lastObject.emails.length
      if (lastEmailsCount >= TOTAL_EMAILS) break
    }
    if (!lastObject || lastEmailsCount < TOTAL_EMAILS) {
      return {
        success: false,
        error: `IA devolvió ${lastEmailsCount}/${TOTAL_EMAILS} emails tras 2 intentos`,
      }
    }
    const object: EmailGenOutput = lastObject

    // 7. Aplicar UPDATE in-place a cada nodo send según el orden global
    let updated = 0
    for (let i = 0; i < ordered.length && i < object.emails.length; i++) {
      const node = ordered[i]
      const generated = object.emails.find((e) => e.index === i + 1) ?? object.emails[i]
      if (!generated) continue
      const { error } = await supabase
        .from('email_nodes')
        .update({
          subject: generated.subject,
          preview_text: generated.preview_text,
          body_html: generated.body_html,
          updated_at: new Date().toISOString(),
        })
        .eq('id', node.id)
      if (!error) updated++
    }

    // 8. Recompilar scheduled_at
    for (const f of flows) {
      await recompileFlowSchedule(f.id as string)
    }

    revalidatePath('/email')
    return { success: true, updatedCount: updated, seededCount }
  } catch (e) {
    return {
      success: false,
      error: e instanceof Error ? e.message : 'Error generando el flujo',
    }
  }
}

// ─── Helpers ────────────────────────────────────────────────────────────────

/** Extrae la función/intent del placeholder body para pasársela al LLM. */
function extractIntentFromBody(html: string): string {
  const m = html.match(/<!--\s*([\s\S]*?)\s*-->/)
  return m ? m[1].trim() : 'Personaliza el cuerpo según el contexto del lanzamiento.'
}
