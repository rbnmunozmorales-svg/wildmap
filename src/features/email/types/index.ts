// Tipos del módulo Email Marketing.
// Schema en supabase/migrations/20260427000000_email_marketing.sql

import { z } from 'zod'

export const emailPhaseSchema = z.enum([
  'pre_event',
  'event',
  'cart_open',
  'close',
])
export type EmailPhase = z.infer<typeof emailPhaseSchema>

export const flowStatusSchema = z.enum(['active', 'paused'])
export type FlowStatus = z.infer<typeof flowStatusSchema>

export const PHASE_LABELS: Record<EmailPhase, string> = {
  pre_event: 'Calentamiento pre-evento',
  event:     'Días del evento',
  cart_open: 'Carrito abierto',
  close:     'Cierre de carrito',
}

export const PHASE_ORDER: EmailPhase[] = ['pre_event', 'event', 'cart_open', 'close']

// ─── Flow ───────────────────────────────────────────────────────────────────

export const emailFlowSchema = z.object({
  id: z.string().uuid(),
  launch_id: z.string().uuid(),
  phase: emailPhaseSchema,
  name: z.string(),
  status: flowStatusSchema,
  created_at: z.string(),
  updated_at: z.string(),
})
export type EmailFlow = z.infer<typeof emailFlowSchema>

// ─── Node ───────────────────────────────────────────────────────────────────

export const nodeTypeSchema = z.enum(['trigger', 'wait', 'send'])
export type NodeType = z.infer<typeof nodeTypeSchema>

export const triggerKindSchema = z.enum(['lead_registered', 'tag_assigned'])
export type TriggerKind = z.infer<typeof triggerKindSchema>

export const sendStatusSchema = z.enum(['pending', 'queued', 'sent', 'failed'])
export type SendStatus = z.infer<typeof sendStatusSchema>

export const emailNodeSchema = z.object({
  id: z.string().uuid(),
  flow_id: z.string().uuid(),
  position: z.number().int(),
  type: nodeTypeSchema,
  // Trigger
  trigger_kind: triggerKindSchema.nullable().optional(),
  trigger_tag: z.string().nullable().optional(),
  // Wait offsets (relativos a launch.event_date)
  day_offset: z.number().int().nullable().optional(),
  hour: z.number().int().min(0).max(23).nullable().optional(),
  minute: z.number().int().min(0).max(59).nullable().optional(),
  // Send
  subject: z.string().nullable().optional(),
  preview_text: z.string().nullable().optional(),
  body_html: z.string().nullable().optional(),
  from_name: z.string().nullable().optional(),
  from_email: z.string().nullable().optional(),
  // Estado de envío
  status: sendStatusSchema,
  scheduled_at: z.string().nullable().optional(),
  created_at: z.string(),
  updated_at: z.string(),
})
export type EmailNode = z.infer<typeof emailNodeSchema>

// ─── Variables disponibles para personalización ─────────────────────────────

export const EMAIL_VARIABLES = [
  { key: 'nombre_lead',          label: 'Nombre del lead' },
  { key: 'nombre_evento',        label: 'Nombre del evento' },
  { key: 'fecha_evento',         label: 'Fecha del evento' },
  { key: 'hora_evento',          label: 'Hora del evento' },
  { key: 'precio',               label: 'Precio del producto' },
  { key: 'plazas_disponibles',   label: 'Plazas disponibles' },
  { key: 'enlace_inscripcion',   label: 'Enlace de inscripción' },
  { key: 'enlace_checkout',      label: 'Enlace de checkout' },
  { key: 'enlace_grabacion',     label: 'Enlace de grabación' },
  { key: 'nombre_regalo',        label: 'Nombre del regalo bloqueado' },
] as const

export type EmailVariableKey = (typeof EMAIL_VARIABLES)[number]['key']

// ─── Sender config ─────────────────────────────────────────────────────────

export const senderProviderSchema = z.enum(['platform', 'resend'])
export type SenderProvider = z.infer<typeof senderProviderSchema>

export const emailSenderConfigSchema = z.object({
  id: z.string().uuid(),
  launch_id: z.string().uuid(),
  sender_name: z.string(),
  sender_email: z.string().email(),
  reply_to: z.string().nullable().optional(),
  provider: senderProviderSchema,
  resend_api_key: z.string().nullable().optional(),
  verified: z.boolean(),
  verified_at: z.string().nullable().optional(),
  created_at: z.string(),
  updated_at: z.string(),
})
export type EmailSenderConfig = z.infer<typeof emailSenderConfigSchema>

// ─── Flow + nodes (composite) ──────────────────────────────────────────────

export interface FlowWithNodes {
  flow: EmailFlow
  nodes: EmailNode[]
}

// ─── Métricas agregadas por flow ───────────────────────────────────────────

export interface FlowMetrics {
  flow_id: string
  total_sent: number
  total_opened: number
  total_clicked: number
  open_rate: number      // 0..100
  click_rate: number     // 0..100
}
