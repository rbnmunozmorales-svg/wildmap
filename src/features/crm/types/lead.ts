// CRM · Tipos de Lead, Pipeline, Stage y Activity
//
// Schema en supabase/migrations/20260425000000_leads.sql + 20260426000000_crm_full.sql

export type LegacyLeadStatus = 'NEW' | 'CONFIRMED' | 'PURCHASED' | 'CHURNED'
export type LeadSource = 'landing' | 'crm-manual' | 'import' | 'api'

/** Color de etapa, mapeado a la paleta de status del brandbook. */
export type StageColor =
  | 'neutral'
  | 'blue'
  | 'green'
  | 'orange'
  | 'red'
  | 'salvaje'
  // El granate lo escribe la función que crea el pipeline por defecto,
  // en la etapa "Oferta enviada". Faltaba aquí, así que el tablero
  // buscaba sus clases, no las encontraba y reventaba entero.
  | 'garnet'

export interface Lead {
  id: string
  launch_id: string
  full_name: string
  email: string
  phone: string | null
  source: LeadSource | string  // permite 'landing-<slug>' tras migración
  status: LegacyLeadStatus
  notes: string | null
  pipeline_id: string | null
  stage_id: string | null
  value: number | null
  tags: string[]
  last_activity_at: string | null
  created_at: string
  updated_at: string
}

export interface Pipeline {
  id: string
  launch_id: string
  name: string
  position: number
  is_default: boolean
  created_at: string
  updated_at: string
}

export interface PipelineStage {
  id: string
  pipeline_id: string
  name: string
  position: number
  color: StageColor
  created_at: string
  updated_at: string
}

export type ActivityKind =
  | 'created'
  | 'form_submit'
  | 'stage_change'
  | 'tag_added'
  | 'tag_removed'
  | 'note'
  | 'email_sent'
  | 'email_opened'
  | 'email_clicked'
  | 'call_logged'
  | 'whatsapp_sent'
  | 'whatsapp_received'
  | 'value_changed'
  | 'imported'

export interface LeadActivity {
  id: string
  lead_id: string
  kind: ActivityKind
  payload: Record<string, unknown>
  created_by: string | null
  created_at: string
}

/** Métricas agregadas que muestra el header de la tabla de leads. */
export interface LeadsKpis {
  total: number
  purchased: number
  conversionPct: number
  avgTicket: number | null
}

/** Etiquetas legibles del estado legacy (compat con captureLead actual). */
export const LEAD_STATUS_LABELS: Record<LegacyLeadStatus, string> = {
  NEW: 'Registrado',
  CONFIRMED: 'Confirmó',
  PURCHASED: 'Compró',
  CHURNED: 'Bajó',
}

/** Para mostrar source en la UI ("Landing · El Reto Diosas"). */
export function formatSource(src: string | null | undefined): string {
  if (!src) return 'Sin origen'
  if (src === 'landing') return 'Landing'
  if (src.startsWith('landing-')) {
    const slug = src.slice('landing-'.length)
    return `Landing · ${slug}`
  }
  if (src === 'crm-manual') return 'Añadido manual'
  if (src === 'import') return 'Importación CSV'
  if (src === 'api') return 'API'
  return src
}

/** Configuración visual para etiquetas de stage según color. */
/**
 * LAS CLASES DE UN COLOR DE ETAPA, SIN REVENTAR NUNCA.
 *
 * Un color que no esté en la tabla devuelve el neutro. Parece una
 * tontería y no lo es: la base de datos guarda el color como texto
 * libre, así que basta con que alguien escriba uno nuevo para que el
 * tablero entero deje de pintarse. Y no falla suave: se lleva por
 * delante la pestaña.
 */
export function clasesDeEtapa(color: string | null | undefined) {
  return STAGE_COLOR_CLASSES[(color ?? 'neutral') as StageColor] ?? STAGE_COLOR_CLASSES.neutral
}

export const STAGE_COLOR_CLASSES: Record<StageColor, { bar: string; pill: string }> = {
  neutral: {
    bar: 'bg-neutral-200',
    pill: 'border-neutral-200 bg-sand text-neutral-700',
  },
  blue: {
    bar: 'bg-status-blue',
    pill: 'border-status-blue/30 bg-status-blue-bg text-status-blue',
  },
  green: {
    bar: 'bg-status-green',
    pill: 'border-status-green/40 bg-status-green-bg text-status-green',
  },
  orange: {
    bar: 'bg-status-orange',
    pill: 'border-status-orange/40 bg-status-orange-bg text-status-orange',
  },
  red: {
    bar: 'bg-status-red',
    pill: 'border-status-red/30 bg-status-red-bg text-status-red',
  },
  garnet: {
    bar: 'bg-status-red',
    pill: 'border-status-red/30 bg-status-red-bg text-status-red',
  },
  salvaje: {
    bar: 'bg-salvaje-deep',
    pill: 'border-salvaje-pale bg-salvaje-faint text-salvaje-deep',
  },
}

/** Días en stage = días desde last_activity_at hasta hoy. */
export function daysInStage(lead: Pick<Lead, 'last_activity_at' | 'updated_at'>): number {
  const ref = lead.last_activity_at ?? lead.updated_at
  if (!ref) return 0
  const ms = Date.now() - new Date(ref).getTime()
  return Math.max(0, Math.floor(ms / 86_400_000))
}
