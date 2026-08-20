// Tipos del módulo Calendario WhatsApp.
// Schema en supabase/migrations/20260428020000_whatsapp_messages.sql

// 'calentamiento' es la semana ANTES del pre-evento — encuestas
// participativas para que la audiencia vote y se sienta parte del
// proceso (V3, 2026-05-08).
export type WhatsAppPhase =
  | 'calentamiento'
  | 'pre_evento'
  | 'evento'
  | 'carrito'
  | 'cierre'
export type WhatsAppSendWindow = 'morning' | 'afternoon' | 'evening'

export interface WhatsAppMessage {
  id: string
  launch_id: string
  position: number
  phase: WhatsAppPhase
  /** Slug estable (ej. 'recordatorio_3d', 'energia_dia_1', 'cierre_final'). */
  kind: string
  /** YYYY-MM-DD (date) — calculado desde event_date del lanzamiento. */
  scheduled_date: string
  send_window: WhatsAppSendWindow
  /** Texto corto (3-5 palabras) para la pastilla del calendario. */
  title: string
  /** Texto introductorio (NO incluye la encuesta — WhatsApp manda poll por separado). */
  body: string
  /** Pregunta de la encuesta (poll). Null si el mensaje no es encuesta. */
  poll_question: string | null
  /** Opciones de la encuesta. Null si el mensaje no es encuesta. */
  poll_options: string[] | null
  copied_at: string | null
  created_at: string
  updated_at: string
}

/** Color de la pastilla en el calendario según fase. */
export const PHASE_BADGE: Record<WhatsAppPhase, { bg: string; border: string; text: string; label: string }> = {
  calentamiento: {
    bg: 'bg-status-blue-bg',
    border: 'border-status-blue/40',
    text: 'text-status-blue',
    label: 'Calentamiento',
  },
  pre_evento: {
    bg: 'bg-neutral-200',
    border: 'border-neutral-300',
    text: 'text-neutral-700',
    label: 'Pre-evento',
  },
  evento: {
    bg: 'bg-salvaje-faint',
    border: 'border-salvaje/40',
    text: 'text-salvaje-deep',
    label: 'Evento',
  },
  carrito: {
    bg: 'bg-status-orange-bg',
    border: 'border-status-orange/40',
    text: 'text-status-orange',
    label: 'Carrito',
  },
  cierre: {
    bg: 'bg-status-red-bg',
    border: 'border-status-red/40',
    text: 'text-status-red',
    label: 'Cierre',
  },
}

export const SEND_WINDOW_LABEL: Record<WhatsAppSendWindow, string> = {
  morning: '☀ Mañana',
  afternoon: '🌤 Tarde',
  evening: '🌙 Noche',
}
