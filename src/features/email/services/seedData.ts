// Datos predeterminados de los 23 emails del flujo "El Método".
//
// Subjects y previews son EXACTAMENTE los aprobados por el equipo y deben
// permanecer así por defecto al crear un lanzamiento. El cuerpo (body_html)
// es un placeholder bien estructurado con la variable {{nombre_evento}} y
// una nota de qué debe decir el email — el usuario puede editarlo o pulsar
// "✦ Generar con IA" para reescribirlo con datos reales del lanzamiento.
//
// Convención: las variables {{nombre_evento}}, {{fecha_evento}}, {{precio}}
// se RENDERIZAN en tiempo de envío (emailSender.renderTemplate). En esta
// definición se dejan literalmente como placeholders.

import type { EmailPhase } from '../types'

export interface SeedSendNode {
  /** Posición secuencial dentro del flow (1-indexed, desde después del trigger). */
  subject: string
  preview_text: string
  /** Indica de qué debe ir el email — útil para el usuario al editar. */
  body_html: string
}

export interface SeedWaitNode {
  day_offset: number
  hour: number
  minute: number
}

export interface SeedFlow {
  phase: EmailPhase
  /** Pares ordenados [wait, send, wait, send, …] */
  pairs: Array<{ wait: SeedWaitNode; send: SeedSendNode }>
}

// ─── Helper para body placeholder estructurado ─────────────────────────────

function placeholderBody(opts: {
  intent: string
  cta?: { label: string; href: string }
  pd?: string
}): string {
  const cta = opts.cta
    ? `\n  <p style="margin:24px 0;text-align:center;">
    <a href="${opts.cta.href}" style="display:inline-block;background:#7A1F2B;color:#FDFAF7;padding:12px 28px;border-radius:8px;text-decoration:none;font-weight:700;">${opts.cta.label}</a>
  </p>`
    : ''
  const pd = opts.pd ? `\n  <p style="margin-top:18px;color:#4A3038;"><strong>PD:</strong> ${opts.pd}</p>` : ''
  return `<div style="font-family:Lato,system-ui,sans-serif;color:#2A1A1E;line-height:1.6;">
  <p>Hola {{nombre_lead}},</p>

  <!-- ${opts.intent} -->
  <p>[Editable] Aquí desarrollas la idea principal del email siguiendo el guion: ${opts.intent}</p>

  <p>Habla en primera persona, párrafos cortos (1-3 líneas), una historia que conecte con tu avatar, y cierra con la CTA.</p>${cta}

  <p>Un abrazo,<br />— [Tu firma]</p>${pd}
</div>`
}

// ─── FASE 1 — Calentamiento pre-evento (2 emails) ──────────────────────────

const phase1: SeedFlow = {
  phase: 'pre_event',
  pairs: [
    {
      wait: { day_offset: -3, hour: 10, minute: 0 },
      send: {
        subject: 'La última vez que te lo perdiste... ¿recuerdas?',
        preview_text:
          'Algo importante sobre {{nombre_evento}} que necesitas saber antes del {{fecha_evento}}',
        body_html: placeholderBody({
          intent:
            'Atacar la objeción "veré la grabación después". Cuenta que la última vez la grabación falló y solo quien estuvo en directo aprendió. Diferenciación: no es el taller más grande pero tratan a las personas como personas.',
          cta: { label: 'Apuntarme a {{nombre_evento}}', href: '{{enlace_inscripcion}}' },
          pd: 'El evento es el {{fecha_evento}} a las {{hora_evento}}. Ponlo en el calendario.',
        }),
      },
    },
    {
      wait: { day_offset: -1, hour: 10, minute: 0 },
      send: {
        subject: 'Solo para quienes vengan en directo a {{nombre_evento}}',
        preview_text: 'Te desvelo el regalo que he preparado exclusivamente para ti',
        body_html: placeholderBody({
          intent:
            'Anuncia el {{nombre_regalo}} bloqueado con contraseña. La contraseña SOLO se desvela en directo durante {{nombre_evento}}. Crea fricción que fuerce la asistencia en vivo.',
          cta: { label: 'Confirmar mi asistencia', href: '{{enlace_inscripcion}}' },
        }),
      },
    },
  ],
}

// ─── FASE 2 — Días del evento (9 emails) ────────────────────────────────────

const phase2: SeedFlow = {
  phase: 'event',
  pairs: [
    {
      wait: { day_offset: 0, hour: 8, minute: 0 },
      send: {
        subject: 'Hoy es el día. {{nombre_evento}} empieza en unas horas',
        preview_text: 'Esto es lo que vas a conseguir hoy',
        body_html: placeholderBody({
          intent:
            'Priming emocional del Día 1. Recordatorio de la hora exacta. Qué van a aprender hoy. Qué impacto tendrá. Tono confesional.',
          cta: { label: 'Acceder al directo', href: '{{enlace_inscripcion}}' },
        }),
      },
    },
    {
      wait: { day_offset: 0, hour: 20, minute: 0 },
      send: {
        subject: 'Lo que pasó hoy en {{nombre_evento}} me dejó sin palabras',
        preview_text: 'Y mañana va a ser incluso mejor. Te cuento por qué',
        body_html: placeholderBody({
          intent:
            'Cliffhanger del Día 1. Comparte un momento real que pasó. Vende el Día 2 con un teaser de la transformación que viene.',
          cta: { label: 'Reservar mi sitio para mañana', href: '{{enlace_inscripcion}}' },
        }),
      },
    },
    {
      wait: { day_offset: 1, hour: 8, minute: 0 },
      send: {
        subject: '¿Pudiste estar ayer? Lo que te perdiste fue esto',
        preview_text: 'Hoy en {{nombre_evento}} vamos un nivel más arriba',
        body_html: placeholderBody({
          intent:
            'Priming del Día 2. Resume brevemente lo que pasó ayer (1-2 líneas) y promete que hoy vamos más profundo.',
          cta: { label: 'Acceder al Día 2', href: '{{enlace_inscripcion}}' },
        }),
      },
    },
    {
      wait: { day_offset: 1, hour: 18, minute: 0 },
      send: {
        subject: 'La grabación del día 1 de {{nombre_evento}} ya está disponible',
        preview_text: 'Pero desaparece esta noche a las 23:59h',
        body_html: placeholderBody({
          intent:
            'Para quienes no pudieron asistir al Día 1. Caducidad explícita: 23:59h. Crea urgencia real.',
          cta: { label: 'Ver la grabación del Día 1', href: '{{enlace_grabacion}}' },
        }),
      },
    },
    {
      wait: { day_offset: 1, hour: 21, minute: 0 },
      send: {
        subject: 'Mañana en {{nombre_evento}} llega lo más importante',
        preview_text: 'Prepárate. Lo que voy a revelar cambia todo',
        body_html: placeholderBody({
          intent:
            'Cliffhanger del Día 2 cerrando. Mañana es el día clave. Mantén el hype.',
          cta: { label: 'Confirmar mi asistencia mañana', href: '{{enlace_inscripcion}}' },
        }),
      },
    },
    {
      wait: { day_offset: 2, hour: 8, minute: 0 },
      send: {
        subject: 'Último día de {{nombre_evento}}. El más importante.',
        preview_text: 'Hoy es cuando todo encaja. No faltes',
        body_html: placeholderBody({
          intent:
            'Priming del Día 3 (último). Última oportunidad de estar en directo. Promesa de que hoy se desbloquea todo.',
          cta: { label: 'Reservar mi plaza al directo', href: '{{enlace_inscripcion}}' },
        }),
      },
    },
    {
      wait: { day_offset: 2, hour: 15, minute: 0 },
      send: {
        subject: 'La grabación del día 2 expira hoy',
        preview_text: 'Tienes hasta las 23:59h para verla',
        body_html: placeholderBody({
          intent:
            'Urgencia: caducidad real de la grabación del Día 2. Recordatorio de que el evento se acaba hoy.',
          cta: { label: 'Ver grabación Día 2', href: '{{enlace_grabacion}}' },
        }),
      },
    },
    {
      wait: { day_offset: 2, hour: 18, minute: 0 },
      send: {
        subject: '{{nombre_evento}} ha terminado. Y ahora viene lo bueno.',
        preview_text: 'Las puertas acaban de abrirse. Solo por 5 días.',
        body_html: placeholderBody({
          intent:
            'Apertura de carrito (primer anuncio formal). Aún en tono de evento. "Hoy se desvela todo": precio, programa, garantía. Solo por 5 días.',
          cta: { label: 'Ver el programa completo', href: '{{enlace_checkout}}' },
        }),
      },
    },
    {
      wait: { day_offset: 2, hour: 21, minute: 0 },
      send: {
        subject:
          'Lo que construimos juntos en {{nombre_evento}} merece un siguiente paso',
        preview_text: 'Este es el camino para quienes quieren seguir',
        body_html: placeholderBody({
          intent:
            'Cierre narrativo del evento + CTA emocional al programa. Resumen de la transformación + invitación a continuar el viaje.',
          cta: { label: 'Quiero continuar', href: '{{enlace_checkout}}' },
        }),
      },
    },
  ],
}

// ─── FASE 3 — Carrito abierto (6 emails) ────────────────────────────────────

const phase3: SeedFlow = {
  phase: 'cart_open',
  pairs: [
    {
      wait: { day_offset: 3, hour: 10, minute: 0 },
      send: {
        subject:
          'Por qué {{precio}}€ es la inversión más pequeña que puedes hacer hoy',
        preview_text:
          'Y por qué la mayoría de la gente espera hasta que es demasiado tarde',
        body_html: placeholderBody({
          intent:
            'Venta directa con objeciones trabajadas. Marco de ROI: ¿cuánto vale resolver el problema vs. el precio del programa? Sin presión, lógica clara.',
          cta: { label: 'Ver detalle del programa', href: '{{enlace_checkout}}' },
        }),
      },
    },
    {
      wait: { day_offset: 4, hour: 10, minute: 0 },
      send: {
        subject: 'Esto me dijo alguien que estuvo donde tú estás ahora',
        preview_text: 'Su historia me parece la más honesta que he escuchado',
        body_html: placeholderBody({
          intent:
            'Prueba social con nombres y cifras concretas. Testimonial completo: situación inicial → proceso → resultado con números. Mín. 1, ideal 3.',
          cta: { label: 'Quiero entrar', href: '{{enlace_checkout}}' },
        }),
      },
    },
    {
      wait: { day_offset: 5, hour: 10, minute: 0 },
      send: {
        subject: 'No iba a enviarte esto',
        preview_text: 'Pero creo que necesitas verlo antes de decidir',
        body_html: placeholderBody({
          intent:
            'Video o mensaje "no planeado" que rompe el guion comercial. Habla directamente, con honestidad, casi confesional. Sin pitch.',
          cta: { label: 'Ver el programa', href: '{{enlace_checkout}}' },
        }),
      },
    },
    {
      wait: { day_offset: 5, hour: 18, minute: 0 },
      send: {
        subject: 'Sobre la garantía de {{nombre_evento}}. Quiero que lo tengas claro.',
        preview_text: 'Sin preguntas incómodas. Sin letra pequeña.',
        body_html: placeholderBody({
          intent:
            'Recordatorio de garantía. Reduce riesgo. Explicación clara de cómo funciona la devolución. "Si no funciona, te devolvemos cada euro."',
          cta: { label: 'Entrar con garantía', href: '{{enlace_checkout}}' },
        }),
      },
    },
    {
      wait: { day_offset: 6, hour: 10, minute: 0 },
      send: {
        subject: 'Las grabaciones de {{nombre_evento}} desaparecen mañana',
        preview_text: 'Después de eso no habrá forma de recuperarlas',
        body_html: placeholderBody({
          intent:
            'Escasez real: las grabaciones del evento desaparecen mañana. Aprovecha o pierdes acceso para siempre. Es REAL — solo aplica si efectivamente las quitas.',
          cta: { label: 'Acceder antes del cierre', href: '{{enlace_checkout}}' },
        }),
      },
    },
    {
      wait: { day_offset: 7, hour: 10, minute: 0 },
      send: {
        subject: 'Quedan menos de 48 horas. Luego esto se cierra.',
        preview_text: 'No es presión. Es la realidad del proceso.',
        body_html: placeholderBody({
          intent:
            'Recordatorio honesto. Quedan 48h. Sin trucos: explicar por qué se cierra (cohorte, calendario, calidad de atención).',
          cta: { label: 'Quiero mi sitio', href: '{{enlace_checkout}}' },
        }),
      },
    },
  ],
}

// ─── FASE 4 — Cierre (6 emails) ─────────────────────────────────────────────

const phase4: SeedFlow = {
  phase: 'close',
  pairs: [
    {
      wait: { day_offset: 8, hour: 10, minute: 0 },
      send: {
        subject: 'Mañana a las 23:59h se cierra {{nombre_evento}}',
        preview_text: 'Última oportunidad real. Sin excepciones.',
        body_html: placeholderBody({
          intent:
            'Urgencia máxima 24h. Asunto rotundo, mensaje breve y directo. Confirma fecha+hora exacta del cierre.',
          cta: { label: 'Entrar antes del cierre', href: '{{enlace_checkout}}' },
        }),
      },
    },
    {
      wait: { day_offset: 8, hour: 18, minute: 0 },
      send: {
        subject: 'Hoy es el último día. Quedan horas.',
        preview_text: 'Si estás leyendo esto todavía puedes entrar',
        body_html: placeholderBody({
          intent: 'Quedan horas. Empuje final tarde. Mensaje muy corto y directo.',
          cta: { label: 'Acceder ahora', href: '{{enlace_checkout}}' },
        }),
      },
    },
    {
      wait: { day_offset: 8, hour: 21, minute: 0 },
      send: {
        subject: 'Son las 9 de la noche. Las puertas se cierran en 3 horas.',
        preview_text: 'Este es el último recordatorio que te voy a enviar esta noche',
        body_html: placeholderBody({
          intent:
            'Último empujón nocturno. Tono casi resignado: "si lo sientes, ven con nosotros". Sin agresividad.',
          cta: { label: 'Reservar mi plaza', href: '{{enlace_checkout}}' },
        }),
      },
    },
    {
      wait: { day_offset: 9, hour: 0, minute: 0 },
      send: {
        subject: 'CERRAMOS en 1 hora.',
        preview_text: 'No hay prórroga. No hay excepción.',
        body_html: placeholderBody({
          intent:
            'Madrugada dramática. "Estamos cerrando ahora. Si quieres entrar, es ahora o nunca." Mensaje brevísimo.',
          cta: { label: 'Entrar antes del cierre', href: '{{enlace_checkout}}' },
        }),
      },
    },
    {
      wait: { day_offset: 9, hour: 9, minute: 0 },
      send: {
        subject: 'Último mensaje sobre {{nombre_evento}}.',
        preview_text: 'Las puertas se han cerrado. Pero quiero decirte algo.',
        body_html: placeholderBody({
          intent:
            'Cierre definitivo. Confirma que el carrito ya cerró o cerrará en minutos. Tono empático con quien no decidió a tiempo.',
        }),
      },
    },
    {
      wait: { day_offset: 10, hour: 10, minute: 0 },
      send: {
        subject: 'Entiendo que no era el momento.',
        preview_text:
          'Y está bien. De verdad. Quiero que sepas algo importante.',
        body_html: placeholderBody({
          intent:
            'Post-cierre para no-compradores. EMPATÍA total. Validar su decisión. Pivotar al próximo funnel: lista de espera, contenido gratis, próximo lanzamiento. Sin culpa.',
          cta: { label: 'Apuntarme a la lista de espera', href: '{{enlace_inscripcion}}' },
        }),
      },
    },
  ],
}

export const SEED_FLOWS: SeedFlow[] = [phase1, phase2, phase3, phase4]

/** Total esperado de emails (sends): 2 + 9 + 6 + 6 = 23. */
export const TOTAL_SEND_NODES = SEED_FLOWS.reduce(
  (acc, f) => acc + f.pairs.length,
  0
)
