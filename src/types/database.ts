export type ProfileType = 'sonador' | 'lanzador'

export type LaunchStatus =
  | 'DRAFT'
  | 'CALENTAMIENTO'
  | 'EVENTO'
  | 'CARRITO'
  | 'CERRADO'

export type Plan = 'starter' | 'professional'

export type SubscriptionStatus =
  | 'trialing'
  | 'active'
  | 'past_due'
  | 'canceled'
  | 'unpaid'
  | 'incomplete'

export type CancelReason =
  | 'precio'
  | 'funcionalidad'
  | 'poco_uso'
  | 'competidor'
  | 'otro'

export interface Profile {
  id: string
  email: string
  full_name: string | null
  avatar_url: string | null
  profile_type: ProfileType | null
  onboarded_at: string | null
  plan: Plan
  active_launch_id: string | null
  // Columnas heredadas de Polar (retirado el 24 nov 2026). Siguen en la
  // base de datos, ya no las escribe nadie.
  polar_customer_id: string | null
  polar_subscription_id: string | null
  subscription_status: SubscriptionStatus | null
  trial_ends_at: string | null
  current_period_end: string | null
  cancel_at_period_end: boolean
  cancelled_at: string | null
  cancel_reason: CancelReason | null
  cancel_feedback: string | null
  created_at: string
  updated_at: string
}

/**
 * @deprecated `EventFormat` ya no se usa. El "formato" del evento ahora
 * es solo `event_duration_days` ∈ {1, 2, 3}. Mantenido como tipo solo
 * para retrocompatibilidad de columna histórica.
 */
export type EventFormat =
  | 'taller_live'
  | 'masterclass'
  | 'reto'
  | 'webinar'
  | 'workshop'
  | 'sesion_live'

/** Duración válida del evento: 1, 2 o 3 días. */
export type EventDurationDays = 1 | 2 | 3

/**
 * Un bloque dentro de un día del evento — la unidad de la estructura
 * psicológica generada por el agente `event-psicologo`.
 */
export interface EventBlock {
  /** Identificador semántico del bloque (calibracion, mantra, stack_valor, …) */
  kind: string
  /** Título visible del bloque. */
  title: string
  /** Función psicológica que cumple este bloque (1 frase). */
  function_psychological: string
  /** Guion textual del bloque listo para slide o presentación en vivo. */
  script: string
  /** Cuántas slides cubren este bloque (1-8). */
  slides_count_suggested: number
}

/**
 * Un módulo (día) del evento — ahora incluye la estructura psicológica
 * completa, no solo title+description. Sigue la metodología "El Método".
 */
export interface EventModule {
  /** Número de día dentro del evento (1, 2 o 3). */
  day: number
  /** Título legible del día ("Día 1 — La Oportunidad"). */
  title: string
  /** Función psicológica del día. */
  psych_function?: 'oportunidad' | 'posibilidad' | 'oferta'
  /** Resumen corto editable. Se mantiene por compat con la UI antigua. */
  description: string
  /** Promesa específica del día (lo que se llevará el asistente). */
  promise?: string
  /** Bloques en orden secuencial. Pueden ser 3-16. */
  blocks?: EventBlock[]
  /** Gancho de cierre que enlaza con el día siguiente. */
  closing_hook?: string
}

export interface Launch {
  id: string
  owner_id: string
  name: string
  slug: string | null
  profile_type: ProfileType
  status: LaunchStatus
  // Datos del EVENTO (alimentan landing de captación)
  event_name: string | null
  event_promise: string | null
  event_date: string | null
  event_duration_days: EventDurationDays | null
  /** @deprecated dejado solo por retrocompat — ya no se usa. */
  event_format: EventFormat | null
  /** @deprecated migrado a `calentamiento_transformation`. */
  event_transformation: string | null
  event_takeaways: string[]
  /** @deprecated migrado a `calentamiento_why_now`. */
  event_why_attend: string | null
  event_modules: EventModule[]
  // Bloque MIGRADO al calentamiento (jun 2026)
  calentamiento_transformation: string | null
  calentamiento_why_now: string | null
  // Datos del PRODUCTO/OFERTA (alimentan landing de venta)
  cart_open_days: number | null
  price_final: number | null
  price_early_bird: number | null
  // Logística añadida en el onboarding V2
  event_time?: string | null
  /** Decisión de producto jun 2026: todos los eventos son online. */
  event_modality?: 'online' | null
  event_seats?: number | null
  // Fotos del creador (subidas en el onboarding compartido)
  creator_photo_close_url?: string | null
  creator_photo_medium_url?: string | null
  creator_photo_full_url?: string | null
  // Estilo visual de slides elegido en el onboarding
  slide_template?: string | null
  // Snapshot de la propuesta elegida tras el Ikigai (Soñador)
  selected_proposal?: Record<string, unknown> | null
  created_at: string
  updated_at: string
}

export interface BrandIdentity {
  id: string
  launch_id: string
  colors: Record<string, unknown>
  logo_url: string | null
  fonts: Record<string, unknown>
  tone: string | null
  created_at: string
  updated_at: string
}

export interface Oferta {
  id: string
  launch_id: string
  headline: string | null
  problema: string | null
  solucion: string | null
  incluye: unknown[]
  escasez_urgencia_garantia: string | null
  nombre_evento: string | null
  cta: string | null
  validacion: string | null
  created_at: string
  updated_at: string
}

export interface Avatar {
  id: string
  launch_id: string
  cliente_ideal: Record<string, unknown>
  tu_autoridad: Record<string, unknown>
  created_at: string
  updated_at: string
}

export interface OnboardingAnswers {
  id: string
  launch_id: string
  profile_type: ProfileType
  answers: Record<string, unknown>
  created_at: string
}

export type LandingStatus = 'DRAFT' | 'PUBLISHED'

export interface Landing {
  id: string
  launch_id: string
  slug: string | null
  status: LandingStatus
  published_at: string | null
  color_primary: string | null
  color_bg: string | null
  countdown_to: string | null
  hero: Record<string, unknown>
  casos_exito: unknown[]
  cta_intermedio: Record<string, unknown>
  pregunta_transicion: Record<string, unknown>
  problema: Record<string, unknown>
  solucion: Record<string, unknown>
  que_aprenderas: Record<string, unknown>
  sobre_mi: Record<string, unknown>
  garantia: Record<string, unknown>
  faq: unknown[]
  cta_final: Record<string, unknown>
  global_directives: string | null
  custom_domain: string | null
  created_at: string
  updated_at: string
}

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile
        Insert: Omit<Profile, 'created_at' | 'updated_at'>
        Update: Partial<Omit<Profile, 'id' | 'created_at'>>
      }
      launches: {
        Row: Launch
        Insert: Omit<Launch, 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<Launch, 'id' | 'owner_id' | 'created_at'>>
      }
      brand_identity: {
        Row: BrandIdentity
        Insert: Omit<BrandIdentity, 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<BrandIdentity, 'id' | 'launch_id' | 'created_at'>>
      }
      ofertas: {
        Row: Oferta
        Insert: Omit<Oferta, 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<Oferta, 'id' | 'launch_id' | 'created_at'>>
      }
      avatars: {
        Row: Avatar
        Insert: Omit<Avatar, 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<Avatar, 'id' | 'launch_id' | 'created_at'>>
      }
      onboarding_answers: {
        Row: OnboardingAnswers
        Insert: Omit<OnboardingAnswers, 'id' | 'created_at'>
        Update: Partial<Omit<OnboardingAnswers, 'id' | 'launch_id' | 'created_at'>>
      }
    }
  }
}
