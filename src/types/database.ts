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
  // Polar subscription state (cache local)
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

export type EventFormat =
  | 'taller_live'
  | 'masterclass'
  | 'reto'
  | 'webinar'
  | 'workshop'
  | 'sesion_live'

export interface EventModule {
  day: number
  title: string
  description: string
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
  event_duration_days: number | null
  event_format: EventFormat | null
  event_transformation: string | null
  event_takeaways: string[]
  event_why_attend: string | null
  event_modules: EventModule[]
  // Datos del PRODUCTO/OFERTA (alimentan landing de venta)
  cart_open_days: number | null
  price_final: number | null
  price_early_bird: number | null
  // Logística añadida en el onboarding V2
  event_time?: string | null
  event_modality?: 'presencial' | 'online' | 'hibrido' | null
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
