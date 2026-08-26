'use server'

import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { generateObject, type LanguageModel } from 'ai'
import { createClient } from '@/lib/supabase/server'
import { pickModel } from '@/features/ai/services/aiClient'
import { planWhatsAppMessages, type PlannedMessage } from './messagePlanner'

// ─── Schema del output IA ──────────────────────────────────────────────────

const messageOutputSchema = z.object({
  messages: z
    .array(
      z.object({
        kind: z.string(),
        title: z.string().describe('3-5 palabras, lo que se ve en la pastilla del calendario'),
        body: z
          .string()
          .describe(
            'TEXTO introductorio del mensaje. Va al grupo SIN encuesta — son mensajes SEPARADOS en WhatsApp. Max 4 líneas. Sin {{nombre}} (es grupo, no DM). Tono cercano sin personalización 1-a-1.'
          ),
        poll_question: z
          .string()
          .nullable()
          .describe(
            'Pregunta de la encuesta (poll de WhatsApp). NULL si el mensaje no es una encuesta. La fase CALENTAMIENTO SIEMPRE tiene poll. Acaba en "?".'
          ),
        poll_options: z
          .array(z.string())
          .nullable()
          .describe(
            'Opciones de la encuesta: entre 2 y 4 strings concretos y excluyentes. NULL si el mensaje no es una encuesta. SIN emojis numéricos (1️⃣ 2️⃣) porque la app pone los números sola.'
          ),
      })
    )
    .describe('Lista paralela a los slots planificados, en el mismo orden'),
})

// ─── Prompt ────────────────────────────────────────────────────────────────

const SYSTEM_ROLE = `Eres el copywriter de WhatsApp de Emprendimiento Salvaje.

TU TRABAJO: redactar la secuencia COMPLETA de mensajes que el creador
enviará por WhatsApp a los leads de su lanzamiento. Cada mensaje es un
slot fijo en el calendario (fecha + momento del día); tú escribes el TEXTO
real que el creador copiará y pegará a WhatsApp.

CONTEXTO CRÍTICO: estos mensajes se envían a un GRUPO o COMUNIDAD
de WhatsApp (no a contactos individuales). NUNCA uses {{nombre}}
ni hables como si te dirigieras a una persona específica. Habla al
grupo entero — "tú" colectivo, "los que estáis", "quien quiera".

ESTRUCTURA TÉCNICA DE CADA MENSAJE:
- WhatsApp envía el texto y la encuesta (poll) en MENSAJES SEPARADOS.
- Tú devuelves DOS campos:
  * "body" = el texto introductorio que va PRIMERO.
  * "poll_question" + "poll_options" = la encuesta que va DESPUÉS.
- Si el mensaje NO necesita encuesta (recordatorios, evento, carrito,
  cierre), poll_question y poll_options son NULL.
- Si el mensaje ES una encuesta (toda la fase calentamiento), TIENES
  QUE rellenar poll_question (acaba en "?") y poll_options (2-4
  opciones excluyentes, SIN emojis numéricos porque WhatsApp los pone
  solo).

REGLAS INVIOLABLES DE CADA MENSAJE:
1. body MÁXIMO 4 líneas (formato WhatsApp real, NO email).
2. NUNCA uses {{nombre}} — es un grupo.
3. Si el mensaje requiere link al evento usa {{link_evento}}.
4. Si el mensaje requiere link a la oferta/checkout usa {{link_oferta}}.
5. Emojis NATURALES (1-2 por mensaje, no más). Nunca emojis vacíos de
   sentido al inicio/final.
6. Cero formalidades ("Estimado/a", "saludos cordiales").
7. Cada mensaje en español neutro hispanohablante.
8. Tono que coincida con el del creador (te lo paso).
9. NO repitas el contenido entre mensajes — cada uno aporta algo nuevo
   (un detalle, un giro, un dato distinto).
10. PROHIBIDO inventar testimonios, citas, casos reales, cifras de
    resultados, nombres de personas o frases entrecomilladas atribuidas
    a alumnos/clientes. El creador puede NO tener todavía casos reales
    y no queremos meterle palabras en boca de gente que no existe. Si
    necesitas reforzar credibilidad, hazlo con: tu propia experiencia
    como creador, datos verificables del nicho, principios del método,
    promesas concretas — NUNCA con un testimonio inventado, ni siquiera
    "anónimo" o "un alumno me dijo…".

REGLAS DE LA SECUENCIA:

[FILOSOFÍA INTERNA — uso obligatorio en todos los copies]
Cada mensaje debe tener implícita una de estas dos energías, según
encaje con la fase. NO citas estos conceptos al usuario final ni los
nombras como "transformación" o "por qué venir AHORA" — los tejes
en el copy de forma natural:

  1. TRANSFORMACIÓN DEL ASISTENTE: la diferencia concreta entre cómo
     llega el suscriptor (estado actual, dolor implícito) y cómo sale
     tras asistir al evento (estado deseado, capacidad nueva). La
     deduces del contexto: event_promise, avatar/para_quien, resultado
     prometido del evento. La usas sobre todo en pre_evento,
     recordatorio_3d, recordatorio_1d, manana_evento y los mensajes
     del propio evento.

  2. POR QUÉ AHORA: la razón concreta por la que el suscriptor debería
     asistir ESTA SEMANA y no "en otro momento". La deduces del
     contexto: timing (oferta finita, plazas, momento del año, dolor
     que se acumula). La usas sobre todo en recordatorios urgentes,
     carrito y cierre.

Si tienes el dato, úsalo con naturalidad ("antes del viernes",
"cuando lleves años intentándolo"). Si no, asume la razón más
plausible para el avatar (ej. "cada semana que pasa el problema se
hace más grande", "no te lo van a contar mejor en ningún sitio").
NUNCA digas "te traigo la transformación" o "este es el momento ideal"
— eso suena a vendedor barato. Habla como una persona real.

- La fase CALENTAMIENTO (kind = encuesta_dia_minus_*): es la semana
  ANTES del evento (-7 a -1 días) — 7 encuestas WhatsApp para grupo.
  Para CADA mensaje de esta fase:
    * body = texto introductorio breve (2-3 líneas) que prepara la
      encuesta. NO contiene la pregunta ni las opciones — solo invita
      al grupo a participar, conecta con su realidad o introduce el
      tema. Ej. "Esta semana arrancamos. Antes de meternos en faena,
      necesito entender mejor con qué estáis lidiando. Os dejo una
      pregunta clave 👇"
    * poll_question = la pregunta en sí (≤ 18 palabras, acaba en "?").
    * poll_options = array de 2 a 4 strings excluyentes, SIN números
      ni emojis (WhatsApp los pone solo). Ej. ["Falta de tiempo",
      "Falta de dinero", "No sé por dónde empezar", "Miedo o
      inseguridad"].
  NO hay link en estos mensajes, NO hay CTA al evento todavía — solo
  participación y micro-compromiso del grupo.
- La pre-evento construye anticipación SIN spoilear el evento entero.
- El evento mantiene energía y refuerza compromiso.
- El carrito vende sin ser cargante: valor concreto → objeción → escasez
  (NUNCA con testimonios inventados — el creador puede no tener casos).
- El cierre crea urgencia REAL (no falsa) — siempre hay una hora concreta
  de cierre.

Responde con el array "messages" en el MISMO orden que recibiste los
slots — uno por slot. Cada item tiene: kind (copia exacta del slot),
title (3-5 palabras para el calendario) y body (el mensaje real para
WhatsApp).`

interface LaunchContext {
  event_name: string
  event_promise: string
  event_format: string | null
  product_name: string | null
  resultado_prometido: string | null
  para_quien: string | null
  tono: string
  ai_model: 'sonnet' | 'haiku'
}

function formatPlanForPrompt(plan: PlannedMessage[]): string {
  return plan
    .map(
      (p) =>
        `${p.position + 1}. [${p.phase}] kind=${p.kind} · ${p.scheduled_date} ${p.send_window}\n   intent: ${p.intent}`
    )
    .join('\n')
}

// ─── Server action ─────────────────────────────────────────────────────────

export interface SeedResult {
  success: boolean
  insertedCount: number
  error?: string
}

/**
 * Genera los mensajes WhatsApp del lanzamiento si aún no existen.
 *
 * Idempotente: si ya hay mensajes para el launchId, NO regenera (devuelve
 * `insertedCount: 0`, success true). Para regenerar, borrar primero los
 * existentes manualmente.
 *
 * El plan de slots se calcula con `planWhatsAppMessages` (fechas absolutas
 * desde event_date, duration y cart_open_days). La IA solo redacta el
 * copy de cada slot — no decide ni fechas ni cantidad.
 */
export async function seedWhatsappMessages(
  launchId: string
): Promise<SeedResult> {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return { success: false, insertedCount: 0, error: 'No autenticado' }

    // 1. Cargar launch + product + brand
    const { data: launch } = await supabase
      .from('launches')
      .select(
        'id, owner_id, name, event_name, event_promise, event_format, event_date, event_duration_days, cart_open_days'
      )
      .eq('id', launchId)
      .single()
    if (!launch || launch.owner_id !== user.id) {
      return { success: false, insertedCount: 0, error: 'Lanzamiento no encontrado' }
    }
    if (!launch.event_date) {
      return {
        success: false,
        insertedCount: 0,
        error: 'El lanzamiento no tiene fecha de evento. Configúrala en Mi Lanzamiento → Evento.',
      }
    }

    // 2. Idempotencia + patch de fase calentamiento (V3 2026-05-08)
    // Si ya hay mensajes pero NINGUNO de fase 'calentamiento', metemos
    // solo los slots de calentamiento (los 7 nuevos) sin tocar el resto.
    // Si no hay mensajes, generamos todo desde cero (caso más común).
    const { data: existing } = await supabase
      .from('whatsapp_messages')
      .select('phase')
      .eq('launch_id', launchId)
    const existingPhases = new Set((existing ?? []).map((m) => m.phase))
    const hasAny = (existing ?? []).length > 0
    const hasCalentamiento = existingPhases.has('calentamiento')
    if (hasAny && hasCalentamiento) {
      console.log(
        `[seedWhatsappMessages] ya hay mensajes con fase calentamiento — skip total`
      )
      return { success: true, insertedCount: 0 }
    }
    // Si hay mensajes pero falta calentamiento, marcamos el modo "patch"
    // — solo insertaremos los slots de fase calentamiento.
    const onlyCalentamientoPatch = hasAny && !hasCalentamiento

    // 3. Cargar product + brand para enriquecer el contexto
    const [{ data: product }, { data: brand }] = await Promise.all([
      supabase.from('products').select('nombre, resultado_prometido, para_quien').eq('launch_id', launchId).maybeSingle(),
      supabase.from('brand_identity').select('tone').eq('launch_id', launchId).maybeSingle(),
    ])

    const ctx: LaunchContext = {
      event_name: (launch.event_name as string | null) ?? launch.name ?? 'Evento',
      event_promise: (launch.event_promise as string | null) ?? '',
      event_format: launch.event_format as string | null,
      product_name: (product?.nombre as string | null) ?? null,
      resultado_prometido: (product?.resultado_prometido as string | null) ?? null,
      para_quien: (product?.para_quien as string | null) ?? null,
      tono: (brand?.tone as string | null) ?? 'cercano_divertido',
      ai_model: 'sonnet',
    }

    // 4. Plan de slots
    const fullPlan = planWhatsAppMessages({
      eventDate: launch.event_date as string,
      eventDurationDays: (launch.event_duration_days as number | null) ?? 3,
      cartOpenDays: (launch.cart_open_days as number | null) ?? 5,
    })
    // Si estamos en modo patch (lanzamiento legacy sin calentamiento),
    // solo metemos los slots nuevos. Si no, plan completo.
    const plan = onlyCalentamientoPatch
      ? fullPlan.filter((p) => p.phase === 'calentamiento')
      : fullPlan

    // 5. Llamada a la IA
    const userPrompt = `Lanzamiento:
- Evento: ${ctx.event_name}
- Promesa del evento: ${ctx.event_promise || '—'}
- Formato: ${ctx.event_format ?? '—'}
- Producto que se vende tras el evento: ${ctx.product_name ?? '—'}
- Resultado prometido del producto: ${ctx.resultado_prometido ?? '—'}
- Para quién: ${ctx.para_quien ?? '—'}
- Tono de marca: ${ctx.tono}

SLOTS A REDACTAR (en este orden, uno por mensaje en tu output):

${formatPlanForPrompt(plan)}

Responde SOLO con el JSON: { "messages": [...] } con ${plan.length} items
en el MISMO orden que los slots. Cada item: { kind, title, body }.`

    // 5. Llamada a la IA (separada en su propio try/catch para que un
    //    fallo de IA NO bloquee la inserción — los slots se persisten
    //    igual con plantillas por defecto y el usuario los edita).
    const aiByKind = new Map<
      string,
      {
        title: string
        body: string
        poll_question: string | null
        poll_options: string[] | null
      }
    >()
    let aiFailed = false
    let aiErrorMsg: string | null = null
    try {
      const model = pickModel(ctx.ai_model) as LanguageModel
      const { object } = await generateObject({
        model,
        schema: messageOutputSchema,
        messages: [
          { role: 'system', content: SYSTEM_ROLE },
          { role: 'user', content: userPrompt },
        ],
      })
      for (const m of object.messages ?? []) {
        if (m.kind && m.title && m.body) {
          // Validamos poll si viene: question + al menos 2 options.
          const pq = m.poll_question?.trim() || null
          const po =
            Array.isArray(m.poll_options) && m.poll_options.length >= 2
              ? m.poll_options.map((s) => String(s).trim()).filter(Boolean)
              : null
          aiByKind.set(m.kind, {
            title: m.title.trim(),
            body: m.body.trim(),
            poll_question: pq,
            poll_options: po,
          })
        }
      }
    } catch (aiError) {
      aiFailed = true
      aiErrorMsg =
        aiError instanceof Error
          ? aiError.message
          : typeof aiError === 'object' &&
              aiError !== null &&
              'message' in aiError
            ? String((aiError as { message: unknown }).message)
            : 'Error desconocido en la IA'
      console.error(
        '[seedWhatsappMessages] IA falló — usando plantillas por defecto',
        aiErrorMsg
      )
    }

    // 6. Construimos las filas. Si la IA falló los slots usan
    //    defaultBodyFor (plantillas placeholder específicas por kind).
    const rows = plan.map((p) => {
      const ai = aiByKind.get(p.kind)
      // Para los kinds que SON encuesta (todos los de fase calentamiento)
      // tenemos fallback templates de poll. Para el resto, null.
      const fallbackPoll = defaultPollFor(p.kind)
      return {
        launch_id: launchId,
        position: p.position,
        phase: p.phase,
        kind: p.kind,
        scheduled_date: p.scheduled_date,
        send_window: p.send_window,
        title: ai?.title ?? defaultTitleFor(p.kind),
        body: ai?.body ?? defaultBodyFor(p.kind, ctx.event_name),
        poll_question: ai?.poll_question ?? fallbackPoll?.question ?? null,
        poll_options: ai?.poll_options ?? fallbackPoll?.options ?? null,
      }
    })

    const { error: insertErr } = await supabase.from('whatsapp_messages').insert(rows)
    if (insertErr) throw insertErr

    revalidatePath('/whatsapp')
    revalidatePath('/mi-lanzamiento/calentamiento')
    return {
      success: true,
      insertedCount: rows.length,
      // Si la IA falló pero los slots se insertaron, lo señalamos para
      // que la UI pueda mostrar un banner sugerente — el usuario sabe
      // que tiene que editar los textos placeholder.
      error: aiFailed
        ? `IA no disponible (${aiErrorMsg}). Mensajes creados con plantillas por defecto — pulsa cada uno para editarlo.`
        : undefined,
    }
  } catch (e) {
    // Serialización robusta — antes hacía String(e) y devolvía
    // "[object Object]" para errores de la AI SDK que no son Error.
    let msg: string
    if (e instanceof Error) {
      msg = e.message
    } else if (typeof e === 'object' && e !== null && 'message' in e) {
      msg = String((e as { message: unknown }).message)
    } else if (typeof e === 'string') {
      msg = e
    } else {
      try {
        msg = JSON.stringify(e)
      } catch {
        msg = 'Error desconocido'
      }
    }
    console.error('[seedWhatsappMessages] excepción', msg, e)
    return { success: false, insertedCount: 0, error: msg }
  }
}

/**
 * Regenera los mensajes (los borra y los vuelve a crear). Útil si el
 * usuario edita la fecha del evento o el tono de marca.
 */
export async function regenerateWhatsappMessages(
  launchId: string
): Promise<SeedResult> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { success: false, insertedCount: 0, error: 'No autenticado' }

  // Verificar ownership antes de borrar
  const { data: launch } = await supabase
    .from('launches')
    .select('owner_id')
    .eq('id', launchId)
    .single()
  if (!launch || launch.owner_id !== user.id) {
    return { success: false, insertedCount: 0, error: 'No autorizado' }
  }

  await supabase.from('whatsapp_messages').delete().eq('launch_id', launchId)
  return seedWhatsappMessages(launchId)
}

// ─── Marca el mensaje como copiado (analytics ligero) ─────────────────────

export async function markWhatsappMessageCopied(
  messageId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient()
    const { error } = await supabase
      .from('whatsapp_messages')
      .update({ copied_at: new Date().toISOString() })
      .eq('id', messageId)
    if (error) return { success: false, error: error.message }
    return { success: true }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Error' }
  }
}

// ─── Defaults por si la IA falla — placeholder que el usuario edita ──────

function defaultTitleFor(kind: string): string {
  // Títulos amigables por slot (3-5 palabras para la pastilla del calendario).
  const titles: Record<string, string> = {
    encuesta_dia_minus_7_dolor: 'Encuesta · tu mayor reto',
    encuesta_dia_minus_6_intentos: 'Encuesta · qué probaste',
    encuesta_dia_minus_5_objecion: 'Encuesta · qué te frena',
    encuesta_dia_minus_4_resultado: 'Encuesta · resultado deseado',
    encuesta_dia_minus_3_formato: 'Encuesta · formato preferido',
    encuesta_dia_minus_2_creencia: 'Encuesta · ¿mito o realidad?',
    encuesta_dia_minus_1_compromiso: 'Encuesta · ¿estás dispuesto?',
  }
  if (titles[kind]) return titles[kind]
  return kind.replace(/_/g, ' ')
}

function defaultBodyFor(kind: string, eventName: string): string {
  // Plantillas específicas para las 7 encuestas semanales (V3
  // 2026-05-08). Si la IA falla, al menos el usuario ve un placeholder
  // útil con la estructura correcta de encuesta WhatsApp y solo tiene
  // que ajustar las opciones a su nicho.
  // Body introductorio para cada encuesta — NO incluye la pregunta
  // ni las opciones (esas van en poll_question / poll_options
  // separados porque WhatsApp manda texto y poll por separado).
  const polls: Record<string, string> = {
    encuesta_dia_minus_7_dolor: `Empezamos la semana fuerte 💪\n\nAntes de meternos en faena necesito entender bien con qué estáis lidiando. Os dejo una encuesta rápida abajo 👇`,
    encuesta_dia_minus_6_intentos: `Vamos con la pregunta del día.\n\nMe interesa saber qué habéis intentado ya — para no repetir lo de siempre en el evento. Encuesta abajo 👇`,
    encuesta_dia_minus_5_objecion: `Hoy quiero que seamos honestos.\n\nLo que viene a continuación es la pregunta que nadie hace en voz alta, pero todos pensamos. Votad abajo 👇`,
    encuesta_dia_minus_4_resultado: `Ejercicio mental rápido.\n\nImaginad que en 60 días conseguís UNA sola cosa. ¿Cuál sería? Vota debajo 👇`,
    encuesta_dia_minus_3_formato: `Quedan 3 días para vernos en directo.\n\nUna pregunta para entender mejor cómo aprendéis vosotros: encuesta abajo 👇`,
    encuesta_dia_minus_2_creencia: `Tema polémico para hoy 🔥\n\nDespués de años en este nicho, esta es la pregunta que más debate genera. ¿Qué opináis? Votad 👇`,
    encuesta_dia_minus_1_compromiso: `Mañana arrancamos. Última encuesta antes del evento.\n\nQuiero saber con quién estoy entrando aquí. Votad debajo 👇`,
  }
  if (polls[kind]) return polls[kind]
  return `[Plantilla — edita este texto]\n\nMensaje para grupo de WhatsApp sobre ${eventName}: ${kind.replace(/_/g, ' ')}.`
}

/**
 * Devuelve la pregunta + opciones por defecto para cada encuesta
 * (placeholder editable). Las polls van SEPARADAS del body porque
 * en WhatsApp el texto y la encuesta son mensajes distintos.
 */
function defaultPollFor(
  kind: string
): { question: string; options: string[] } | null {
  const polls: Record<string, { question: string; options: string[] }> = {
    encuesta_dia_minus_7_dolor: {
      question: '¿Cuál es tu mayor reto ahora mismo?',
      options: [
        '[Reto A]',
        '[Reto B]',
        '[Reto C]',
        '[Otro — cuéntamelo en privado]',
      ],
    },
    encuesta_dia_minus_6_intentos: {
      question: '¿Qué has probado ya para resolverlo?',
      options: [
        'Cursos online',
        'Libros / podcasts',
        'Profesional 1:1',
        'Nada todavía',
      ],
    },
    encuesta_dia_minus_5_objecion: {
      question: '¿Qué crees que te impide conseguirlo?',
      options: [
        'Tiempo',
        'Dinero',
        'No sé por dónde empezar',
        'Miedo o inseguridad',
      ],
    },
    encuesta_dia_minus_4_resultado: {
      question: '¿Qué resultado te cambiaría más la vida?',
      options: ['[Resultado A]', '[Resultado B]', '[Resultado C]', '[Otro]'],
    },
    encuesta_dia_minus_3_formato: {
      question: '¿Cómo aprendes mejor?',
      options: [
        'Vídeo en directo',
        'Vídeo grabado a mi ritmo',
        'Leyendo',
        'En grupo / mastermind',
      ],
    },
    encuesta_dia_minus_2_creencia: {
      question: '¿[Creencia común del nicho]?',
      options: ['Es verdad', 'Es mito', 'Depende del caso'],
    },
    encuesta_dia_minus_1_compromiso: {
      question:
        '¿Estarías dispuesto a dedicarle [tiempo/día] durante [N días]?',
      options: [
        'Sí, sin dudarlo',
        'Quizás según el formato',
        'No me veo capaz ahora',
      ],
    },
  }
  return polls[kind] ?? null
}
