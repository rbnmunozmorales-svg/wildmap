// Planificador de la secuencia de WhatsApp — calcula fechas absolutas para
// cada tipo de mensaje a partir del event_date, duración y cart_open_days.
//
// Nota: el "Día del registro" (mensaje de bienvenida cuando un lead entra)
// queda FUERA de este planner — depende del momento de captación de cada
// lead, no es schedule-based. En el MVP el calendario solo muestra los
// mensajes con fecha absoluta. El de bienvenida se generaría en otro flujo
// (CRM) más adelante.

import type { WhatsAppPhase, WhatsAppSendWindow } from '../types'

export interface PlannedMessage {
  position: number
  kind: string
  phase: WhatsAppPhase
  /** YYYY-MM-DD */
  scheduled_date: string
  send_window: WhatsAppSendWindow
  /** Hint en español que la IA usa para redactar este mensaje concreto. */
  intent: string
}

export interface PlanInput {
  /** event_date como string YYYY-MM-DD o ISO. */
  eventDate: string
  /** Días que dura el evento (1-14). */
  eventDurationDays: number
  /** Días que el carrito permanece abierto tras el evento (1-30). */
  cartOpenDays: number
}

// ─── Helpers de fechas ─────────────────────────────────────────────────────

function toDate(s: string): Date {
  // Aceptamos tanto 'YYYY-MM-DD' como ISO completo.
  const d = new Date(s.length === 10 ? s + 'T12:00:00Z' : s)
  return d
}

function addDays(d: Date, n: number): Date {
  const out = new Date(d)
  out.setUTCDate(out.getUTCDate() + n)
  return out
}

function ymd(d: Date): string {
  return d.toISOString().slice(0, 10)
}

/**
 * Devuelve la lista completa de mensajes WhatsApp programados para el
 * lanzamiento. Cada item tiene fecha + send_window + intent (descripción
 * para la IA, no copy real).
 *
 * Convenciones:
 *   · `evento_d1` = primer día del evento (event_date)
 *   · El carrito ABRE el último día del evento (alineado con el flujo de
 *     emails — coherente con la "subida emocional" del cierre).
 *   · El carrito CIERRA = (último día evento) + cart_open_days - 1.
 */
export function planWhatsAppMessages(input: PlanInput): PlannedMessage[] {
  const E = toDate(input.eventDate)
  const D = Math.max(1, Math.min(14, input.eventDurationDays))
  const C = Math.max(1, Math.min(30, input.cartOpenDays))

  const lastEventDay = addDays(E, D - 1)
  const cartOpenDay = lastEventDay
  const cartCloseDay = addDays(cartOpenDay, C - 1)

  const out: PlannedMessage[] = []
  let position = 0

  // ─── Fase CALENTAMIENTO (V4 — jun 2026) ────────────────────────────
  // 7 días de encuestas participativas ANTES del pre-evento. La
  // audiencia vota en encuestas tipo poll de WhatsApp para sentirse
  // parte del proceso, y el creador descubre los dolores reales del
  // avatar antes del evento.
  //
  // Cambio jun 2026: ahora EMPIEZAN 1 SEMANA antes del evento
  // (día -7 a día -1). Antes empezaban día -10, pero la usuaria pidió
  // arrancar con una semana exacta de antelación para evitar fatigar
  // a la lista demasiado pronto.
  const calentamientoPolls: Array<{
    kind: string
    intent: string
    window: WhatsAppSendWindow
  }> = [
    {
      kind: 'encuesta_dia_minus_7_dolor',
      window: 'morning',
      intent:
        'Encuesta WhatsApp tipo POLL con 4 opciones — el dolor más común que tiene tu avatar HOY. La audiencia vota cuál es el suyo. Objetivo: validar y segmentar mentalmente.',
    },
    {
      kind: 'encuesta_dia_minus_6_intentos',
      window: 'morning',
      intent:
        'Encuesta POLL de 4 opciones — qué han probado ya para resolver ese dolor (ej. cursos, libros, profesionales, nada). Objetivo: detectar nivel de consciencia y compromiso.',
    },
    {
      kind: 'encuesta_dia_minus_5_objecion',
      window: 'morning',
      intent:
        'Encuesta POLL de 4 opciones — qué creen que les impide conseguir el resultado (tiempo, dinero, no saber, miedo). Objetivo: mapear objeciones reales.',
    },
    {
      kind: 'encuesta_dia_minus_4_resultado',
      window: 'morning',
      intent:
        'Encuesta POLL de 4 opciones — qué resultado les cambiaría más la vida si lo consiguieran en 60 días. Objetivo: anclar el deseo concreto en su mente.',
    },
    {
      kind: 'encuesta_dia_minus_3_formato',
      window: 'morning',
      intent:
        'Encuesta POLL de 4 opciones — qué formato de aprendizaje prefieren (vídeo en directo, grabado, leer, en grupo). Objetivo: posicionar el evento como su formato favorito.',
    },
    {
      kind: 'encuesta_dia_minus_2_creencia',
      window: 'morning',
      intent:
        'Encuesta POLL de 2-3 opciones — pregunta polémica/contraintuitiva del nicho que rompa una creencia común. Objetivo: generar conversación y abrir la mente al cambio.',
    },
    {
      kind: 'encuesta_dia_minus_1_compromiso',
      window: 'morning',
      intent:
        'Encuesta POLL SÍ/NO/QUIZÁS — "¿estarías dispuesto a dedicar X tiempo durante Y días para conseguir [resultado]?". Objetivo: micro-compromiso público antes del evento.',
    },
  ]

  calentamientoPolls.forEach((p, idx) => {
    out.push({
      position: position++,
      kind: p.kind,
      phase: 'calentamiento',
      // -7, -6, -5, -4, -3, -2, -1 días antes del evento
      // (1 semana exacta de calentamiento)
      scheduled_date: ymd(addDays(E, -7 + idx)),
      send_window: p.window,
      intent: p.intent,
    })
  })

  // ─── Fase pre-evento ────────────────────────────────────────────────
  // recordatorio_3d en 'evening' (jun 2026): la poll de día -3 ocupa
  // la franja morning, así que el recordatorio se va a la tarde y los
  // suscriptores reciben 2 mensajes ese día (poll + recordatorio) que
  // se refuerzan psicológicamente.
  out.push({
    position: position++,
    kind: 'recordatorio_3d',
    phase: 'pre_evento',
    scheduled_date: ymd(addDays(E, -3)),
    send_window: 'evening',
    intent:
      'Recordatorio 3 días antes — anticipa qué van a vivir en el evento, sembrar curiosidad y compromiso. NO repetir la promesa, contar UN detalle concreto.',
  })
  out.push({
    position: position++,
    kind: 'recordatorio_1d',
    phase: 'pre_evento',
    scheduled_date: ymd(addDays(E, -1)),
    send_window: 'evening',
    intent:
      'Recordatorio urgente la noche antes — repite hora exacta, link de acceso, pide que pongan alarma. Tono cercano de "te espero".',
  })
  out.push({
    position: position++,
    kind: 'manana_evento',
    phase: 'pre_evento',
    scheduled_date: ymd(E),
    send_window: 'morning',
    intent:
      'Mañana del primer día del evento — "hoy es el día", energía alta, link de acceso destacado, pequeño teaser del valor.',
  })

  // ─── Fase evento (mañana + tarde por día) ───────────────────────────
  for (let i = 0; i < D; i++) {
    const dayDate = ymd(addDays(E, i))
    const dayNum = i + 1
    out.push({
      position: position++,
      kind: `evento_dia_${dayNum}_manana`,
      phase: 'evento',
      scheduled_date: dayDate,
      send_window: 'morning',
      intent: `Mañana del día ${dayNum} de ${D} del evento — energía + qué van a ver hoy específicamente. Crear hype del contenido del día.`,
    })
    if (i < D - 1) {
      out.push({
        position: position++,
        kind: `evento_dia_${dayNum}_tarde`,
        phase: 'evento',
        scheduled_date: dayDate,
        send_window: 'evening',
        intent: `Tarde/noche del día ${dayNum} de ${D} — resumen de lo visto + anticipo del día ${dayNum + 1}. Crear continuidad.`,
      })
    }
  }

  // ─── Fase carrito ───────────────────────────────────────────────────
  // Día apertura: mismo día que el último día del evento (después del
  // último mensaje de mañana). Lo ponemos en send_window 'afternoon' para
  // que NO colisione si solo hay 1 día de evento.
  out.push({
    position: position++,
    kind: 'carrito_apertura',
    phase: 'carrito',
    scheduled_date: ymd(cartOpenDay),
    send_window: 'afternoon',
    intent:
      'Apertura del carrito — anuncia la oferta principal con link, descuento early bird si lo hay, escasez si hay plazas limitadas. Tono celebratorio + práctico.',
  })

  // Días intermedios del carrito (entre +1 y penúltimo): 3 mensajes clave.
  // Si C es muy corto (3 días) algunos colapsan en el mismo día.
  const cartLen = C
  if (cartLen >= 2) {
    out.push({
      position: position++,
      kind: 'carrito_valor_concreto',
      phase: 'carrito',
      scheduled_date: ymd(addDays(cartOpenDay, 1)),
      send_window: 'morning',
      intent:
        'Día 2 del carrito — refuerza el VALOR del programa con UN beneficio concreto + ejemplo de uso o pequeña victoria realista que cualquiera podría conseguir. PROHIBIDO inventarse testimonios, citas, nombres de personas o cifras de resultados — el creador puede no tener casos aún. Termina con link y CTA.',
    })
  }
  if (cartLen >= 3) {
    out.push({
      position: position++,
      kind: 'carrito_objecion',
      phase: 'carrito',
      scheduled_date: ymd(addDays(cartOpenDay, 2)),
      send_window: 'morning',
      intent:
        'Día 3 del carrito — resuelve LA objeción principal del avatar (precio / tiempo / "ya lo intenté"). Una frase con la objeción + una con la respuesta + link.',
    })
  }
  if (cartLen >= 4) {
    out.push({
      position: position++,
      kind: 'carrito_escasez',
      phase: 'carrito',
      scheduled_date: ymd(addDays(cartCloseDay, -1)),
      send_window: 'morning',
      intent:
        'Penúltimo día del carrito — escasez real (plazas si hay) + urgencia de fecha de cierre. Tono firme sin agresividad.',
    })
  }

  // ─── Fase cierre (último día) ───────────────────────────────────────
  out.push({
    position: position++,
    kind: 'cierre_manana',
    phase: 'cierre',
    scheduled_date: ymd(cartCloseDay),
    send_window: 'morning',
    intent:
      'Mañana del último día — "hoy cierra el carrito", recordatorio de la hora exacta de cierre, link grande, sin rodeos.',
  })
  out.push({
    position: position++,
    kind: 'cierre_horas',
    phase: 'cierre',
    scheduled_date: ymd(cartCloseDay),
    send_window: 'afternoon',
    intent:
      'Tarde del último día — "quedan X horas", urgencia real con cuenta atrás mental. Link.',
  })
  out.push({
    position: position++,
    kind: 'cierre_final',
    phase: 'cierre',
    scheduled_date: ymd(cartCloseDay),
    send_window: 'evening',
    intent:
      'Última hora del último día — mensaje final, despedida emocional, "última llamada", link. Si pasa la hora se cerró de verdad.',
  })

  return out
}
