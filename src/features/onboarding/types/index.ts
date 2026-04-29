import { z } from 'zod'

// Cuestionario Ikigai (Soñador) — V3: 4 preguntas, una por área
//
// Histórico:
//   V1: 8 preguntas (2 por área) — demasiado pesado para novatos.
//   V2: refactor con prompts mejorados pero mismo nº.
//   V3 (2026-04-29): condensado a UNA pregunta por área. Cada pregunta
//   tiene un color de barra distinto (rojo / amarillo / verde / azul)
//   para reforzar visualmente las 4 áreas del Ikigai.
//
// IMPORTANTE: los keys (`pasion_tema`, `habilidad_problema_propio`,
// `mision_yo_pasado`, `mercado_resultado_30_90`) se mantienen idénticos
// a la V1 para que `propuestasNegocio.ts` y `submitIkigai` sigan
// leyéndolos sin migrar BD ni romper lanzamientos antiguos.
export const ikigaiSchema = z.object({
  pasion_tema: z.string().min(10, 'Cuéntanos un poco más').max(2000),
  habilidad_problema_propio: z.string().min(10).max(2000),
  mision_yo_pasado: z.string().min(10).max(2000),
  mercado_resultado_30_90: z.string().min(10).max(2000),
})

export type IkigaiAnswersV3 = z.infer<typeof ikigaiSchema>

/**
 * Forma "ancha" de las respuestas Ikigai. Análogo a `LanzadorAnswers`:
 * el form V3 escribe solo 4 campos, pero servicios como
 * `generateLaunchAssets`, `landingService`, `avatarService` y
 * `ofertaService` leen todavía los campos V1 con fallback `?? ''`.
 *
 * Lanzamientos creados antes del 2026-04-29 tienen los 8 campos V1 en
 * `onboarding_answers.answers`. Los nuevos solo tienen 4 — los V1 leen
 * `undefined` y el `?? ''` cubre la diferencia.
 */
export interface IkigaiAnswersLegacy {
  pasion_consumo?: string
  habilidad_piden_ayuda?: string
  mision_frustracion?: string
  mercado_pagaste_antes?: string
}

export type IkigaiAnswers = IkigaiAnswersV3 & IkigaiAnswersLegacy

/**
 * `barColor` se usa como `style.background` en la barra de progreso —
 * por eso son hex literales en vez de clases Tailwind: framer-motion no
 * recolora animando entre clases, sí entre props de style.
 */
export const ikigaiQuestions = [
  {
    key: 'pasion_tema' as const,
    area: 'PASIÓN',
    label: 'Pasión',
    emoji: '🔴',
    barColor: '#EF4444', // red-500
    question: '¿De qué tema hablarías sin parar aunque nadie te pagara?',
    helper:
      'Piensa en lo que te obsesiona: lo que lees, ves, investigas y no puedes dejar de hablar sobre ello.',
  },
  {
    key: 'habilidad_problema_propio' as const,
    area: 'HABILIDAD',
    label: 'Habilidad',
    emoji: '🟡',
    barColor: '#EAB308', // yellow-500
    question: '¿Qué problema has resuelto para ti que ves que otros siguen teniendo?',
    helper: 'Algo que tú ya dominas pero a otros les cuesta. Ahí está tu superpoder.',
  },
  {
    key: 'mision_yo_pasado' as const,
    area: 'MISIÓN',
    label: 'Misión',
    emoji: '🟢',
    barColor: '#22C55E', // green-500
    question: '¿Quién eras tú hace 3-5 años que hoy necesitaría lo que tú ya sabes?',
    helper: 'Describe a tu yo del pasado — será tu cliente ideal.',
  },
  {
    key: 'mercado_resultado_30_90' as const,
    area: 'MERCADO',
    label: 'Mercado',
    emoji: '🔵',
    barColor: '#3B82F6', // blue-500
    question:
      'Si alguien aplicara lo que tú sabes, ¿qué resultado concreto conseguiría en 30-90 días?',
    helper: 'Ponle números si puedes. Eso es lo que venderás.',
  },
] as const

// ─── Lanzador ───

export const tiposProducto = [
  { value: 'formacion_curso', label: 'Formación o curso', emoji: '📚' },
  { value: 'masterclass_taller', label: 'Masterclass o taller', emoji: '🎓' },
  { value: 'membresia_suscripcion', label: 'Membresía o suscripción', emoji: '🔁' },
  { value: 'mentoria_consultoria', label: 'Mentoría o consultoría', emoji: '🤝' },
  { value: 'descargable', label: 'Producto digital descargable', emoji: '📦' },
  { value: 'programa_resultados', label: 'Programa de resultados', emoji: '🎯' },
  { value: 'comunidad_privada', label: 'Comunidad privada', emoji: '🌐' },
] as const

export const tonos = [
  { value: 'cercano_divertido', label: 'Cercano y divertido' },
  { value: 'profesional_directo', label: 'Profesional y directo' },
  { value: 'inspirador_motivador', label: 'Inspirador y motivador' },
  { value: 'mistico', label: 'Místico' },
  { value: 'agresivo', label: 'Agresivo / Salvaje' },
] as const

export type TipoProducto =
  | 'formacion_curso'
  | 'masterclass_taller'
  | 'membresia_suscripcion'
  | 'mentoria_consultoria'
  | 'descargable'
  | 'programa_resultados'
  | 'comunidad_privada'

/** Devuelve qué variante de estructura comercial aplicar según el tipo. */
export type PricingVariant =
  | 'fixed-duration' // curso, programa intensivo
  | 'single-event' // masterclass, taller puntual
  | 'recurring' // membresía, comunidad
  | 'sessions' // mentoría, consultoría
  | 'download' // ebook, plantillas

export function getPricingVariant(tipo: TipoProducto): PricingVariant {
  switch (tipo) {
    case 'formacion_curso':
    case 'programa_resultados':
      return 'fixed-duration'
    case 'masterclass_taller':
      return 'single-event'
    case 'membresia_suscripcion':
    case 'comunidad_privada':
      return 'recurring'
    case 'mentoria_consultoria':
      return 'sessions'
    case 'descargable':
      return 'download'
  }
}

// ─── Paleta de colores para el bloque Branding ───

export const coloresMarca = [
  // Rojos / granates
  { hex: '#8B1A2B', nombre: 'Granate WildsLaunch' },
  { hex: '#B91C1C', nombre: 'Rojo intenso' },
  { hex: '#DC2626', nombre: 'Rojo vivo' },
  { hex: '#E11D48', nombre: 'Carmín' },
  { hex: '#EC4899', nombre: 'Rosa fucsia' },
  // Naranjas / ámbar
  { hex: '#EA580C', nombre: 'Naranja' },
  { hex: '#F59E0B', nombre: 'Ámbar' },
  { hex: '#FBBF24', nombre: 'Amarillo dorado' },
  // Verdes
  { hex: '#16A34A', nombre: 'Verde bosque' },
  { hex: '#059669', nombre: 'Esmeralda' },
  { hex: '#0D9488', nombre: 'Verde azulado' },
  { hex: '#65A30D', nombre: 'Verde lima' },
  // Azules / cian
  { hex: '#0891B2', nombre: 'Cian' },
  { hex: '#0284C7', nombre: 'Azul cielo' },
  { hex: '#2563EB', nombre: 'Azul royal' },
  { hex: '#1E40AF', nombre: 'Azul marino' },
  { hex: '#4F46E5', nombre: 'Índigo' },
  // Morados
  { hex: '#7C3AED', nombre: 'Morado' },
  { hex: '#A855F7', nombre: 'Lavanda' },
  { hex: '#6B21A8', nombre: 'Púrpura profundo' },
  // Neutros premium
  { hex: '#1C1917', nombre: 'Negro carbón' },
  { hex: '#44403C', nombre: 'Gris piedra' },
  { hex: '#78716C', nombre: 'Gris cálido' },
  { hex: '#A8A29E', nombre: 'Gris claro' },
  // Marrones / tierra
  { hex: '#78350F', nombre: 'Marrón tierra' },
  { hex: '#92400E', nombre: 'Caoba' },
  { hex: '#B45309', nombre: 'Cobre' },
  { hex: '#D97706', nombre: 'Bronce' },
] as const

export const tipografias = [
  { value: 'Playfair Display', label: 'Playfair Display', tipo: 'Serif editorial', preview: 'font-["Playfair_Display"]' },
  { value: 'Lato', label: 'Lato', tipo: 'Sans neutral', preview: 'font-sans' },
  { value: 'Inter', label: 'Inter', tipo: 'Sans moderna', preview: 'font-["Inter"]' },
  { value: 'Montserrat', label: 'Montserrat', tipo: 'Sans geométrica', preview: 'font-["Montserrat"]' },
  { value: 'DM Sans', label: 'DM Sans', tipo: 'Sans tech', preview: 'font-["DM_Sans"]' },
  { value: 'Poppins', label: 'Poppins', tipo: 'Sans amigable', preview: 'font-["Poppins"]' },
  { value: 'Merriweather', label: 'Merriweather', tipo: 'Serif clásica', preview: 'font-["Merriweather"]' },
  { value: 'Space Grotesk', label: 'Space Grotesk', tipo: 'Sans tech futurista', preview: 'font-["Space_Grotesk"]' },
] as const

// ─── Schema Lanzador V3 (2026-04-29) ───
//
// El Lanzador YA tiene negocio — se salta el Ikigai y va directo a 5
// preguntas concretas sobre su negocio. El branding completo (colores,
// logo, fotos, slides, tipografía, tono) se hace luego en /finalizar
// (Fase 3 — Branding común con el Soñador).
//
// IMPORTANTE: el schema mantiene como OPCIONALES los campos antiguos
// (event_name, resultado_prometido, etc.) para no romper consumidores
// — `submitLanzador` los rellena con valores vacíos o derivados.

export const SECTORES_LANZADOR = [
  'Salud',
  'Finanzas',
  'Marketing',
  'Relaciones',
  'Espiritualidad',
  'Desarrollo personal',
  'Negocios',
  'Educación',
  'Creatividad',
  'Otro',
] as const

export const FORMATOS_PRODUCTO = [
  { value: 'curso_online' as const, label: 'Curso online', emoji: '📚' },
  { value: 'mentoria_grupal' as const, label: 'Mentoría grupal', emoji: '👥' },
  { value: 'mentoria_1_1' as const, label: 'Mentoría 1:1', emoji: '🤝' },
  { value: 'membresia' as const, label: 'Membresía', emoji: '🔁' },
  { value: 'taller_workshop' as const, label: 'Taller / Workshop', emoji: '🎓' },
  { value: 'ebook_guia' as const, label: 'Ebook / Guía', emoji: '📖' },
  { value: 'otro' as const, label: 'Otro', emoji: '✨' },
] as const

export const MONEDAS = [
  { value: 'EUR' as const, simbolo: '€' },
  { value: 'USD' as const, simbolo: '$' },
  { value: 'GBP' as const, simbolo: '£' },
  { value: 'MXN' as const, simbolo: 'MX$' },
  { value: 'OTRO' as const, simbolo: '•' },
] as const

export const lanzadorSchema = z.object({
  // P1 — Negocio
  sector: z.enum(SECTORES_LANZADOR),
  especialidad: z.string().min(3, 'Cuéntanos un poco más').max(300),

  // P2 — Cliente + dolor
  cliente_dolor: z.string().min(10, 'Cuéntanos un poco más').max(2000),

  // P3 — Transformación
  transformacion: z.string().min(10, 'Cuéntanos un poco más').max(2000),

  // P4 — Formato del producto (multi-select, al menos 1)
  formatos: z
    .array(
      z.enum([
        'curso_online',
        'mentoria_grupal',
        'mentoria_1_1',
        'membresia',
        'taller_workshop',
        'ebook_guia',
        'otro',
      ])
    )
    .min(1, 'Selecciona al menos un formato'),

  // P5 — Precio
  precio_pendiente: z.boolean().default(false),
  precio_valor: z.coerce.number().min(0).optional(),
  precio_moneda: z.enum(['EUR', 'USD', 'GBP', 'MXN', 'OTRO']).default('EUR'),
})

export type LanzadorAnswersV3 = z.infer<typeof lanzadorSchema>
export type SectorLanzador = (typeof SECTORES_LANZADOR)[number]
export type FormatoProducto = (typeof FORMATOS_PRODUCTO)[number]['value']
export type MonedaLanzador = (typeof MONEDAS)[number]['value']

/**
 * Forma "ancha" de las respuestas del Lanzador. El form V3 escribe solo
 * los campos de `lanzadorSchema`, pero hay cientos de consumidores
 * (landingService, salesLandingService, blocksService, aiV3,
 * avatarService…) que leen `onboarding_answers.answers` esperando los
 * campos antiguos (V1: nombre_proyecto, event_name, tipo_producto,
 * resultado_prometido, etc.) — esos pueden seguir existiendo en
 * lanzamientos creados antes del 2026-04-29.
 *
 * Este tipo es la UNIÓN: V3 (lo que se escribe ahora) + todos los
 * campos legacy como OPCIONALES (lo que un consumidor puede encontrar
 * en BD). Así los lectores no necesitan refactor inmediato — devuelven
 * `undefined` para campos no presentes y siguen funcionando con
 * fallbacks.
 */
export interface LanzadorAnswersLegacy {
  // V1 antiguo
  nombre_proyecto?: string
  event_name?: string
  event_promise?: string
  event_duration_days?: number
  event_date?: string
  tipo_producto?:
    | 'formacion_curso'
    | 'masterclass_taller'
    | 'membresia_suscripcion'
    | 'mentoria_consultoria'
    | 'descargable'
    | 'programa_resultados'
    | 'comunidad_privada'
  product_name?: string
  resultado_prometido?: string
  para_quien?: string
  que_incluye?: string
  duracion_programa?: string
  duracion_horas?: number
  periodicidad?: 'semanal' | 'quincenal' | 'mensual'
  num_sesiones?: number
  modalidad?: 'individual' | 'grupo'
  num_plazas?: number
  cart_open_days?: number
  precio_final?: number
  precio_mensual?: number
  precio_anual?: number
  precio_early_bird?: number
  tono?:
    | 'cercano_divertido'
    | 'profesional_directo'
    | 'inspirador_motivador'
    | 'mistico'
    | 'agresivo'
  referentes?: string
  proposito?: string
  valores?: string[]
  enemigo_comun?: string
  factor_x?: string
  color_primario?: string
  color_secundario?: string
  tipografia?: string
}

/**
 * Tipo "consumido" — V3 + legacy opcional. Lo usan todos los servicios
 * que leen `answers` desde BD. El form V3 sigue exportando solo lo que
 * valida (`LanzadorAnswersV3`).
 */
export type LanzadorAnswers = LanzadorAnswersV3 & LanzadorAnswersLegacy
