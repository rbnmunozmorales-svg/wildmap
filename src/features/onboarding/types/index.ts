import { z } from 'zod'

// Cuestionario Ikigai (Soñador) — 8 preguntas en 4 áreas
export const ikigaiSchema = z.object({
  pasion_tema: z.string().min(10, 'Cuéntanos un poco más').max(2000),
  pasion_consumo: z.string().min(10, 'Cuéntanos un poco más').max(2000),
  habilidad_problema_propio: z.string().min(10).max(2000),
  habilidad_piden_ayuda: z.string().min(10).max(2000),
  mision_yo_pasado: z.string().min(10).max(2000),
  mision_frustracion: z.string().min(10).max(2000),
  mercado_pagaste_antes: z.string().min(10).max(2000),
  mercado_resultado_30_90: z.string().min(10).max(2000),
})

export type IkigaiAnswers = z.infer<typeof ikigaiSchema>

export const ikigaiQuestions = [
  { key: 'pasion_tema' as const, area: 'AMAS', color: 'bg-red-500', emoji: '🔴', label: 'Pasión',
    question: '¿De qué tema hablarías sin parar aunque nadie te pagara?',
    helper: 'Y cuéntanos desde cuándo estás obsesionado/a con él.' },
  { key: 'pasion_consumo' as const, area: 'AMAS', color: 'bg-red-500', emoji: '🔴', label: 'Pasión',
    question: '¿Qué contenido consumes compulsivamente?',
    helper: '¿Qué formato te engancha más: vídeos, libros, comunidades, retos?' },
  { key: 'habilidad_problema_propio' as const, area: 'SE TE DA BIEN', color: 'bg-yellow-500', emoji: '🟡', label: 'Habilidades',
    question: '¿Qué problema has resuelto para ti mismo/a que ves que otros siguen teniendo?',
    helper: 'Piensa en algo que tú ya dominas pero a otros les cuesta.' },
  { key: 'habilidad_piden_ayuda' as const, area: 'SE TE DA BIEN', color: 'bg-yellow-500', emoji: '🟡', label: 'Habilidades',
    question: '¿Con qué te piden ayuda más a menudo?',
    helper: 'Incluso cuando a ti te parece "algo obvio".' },
  { key: 'mision_yo_pasado' as const, area: 'EL MUNDO NECESITA', color: 'bg-green-500', emoji: '🟢', label: 'Misión',
    question: '¿Quién eras tú hace 3-5 años que hoy necesitaría lo que tú ya sabes?',
    helper: 'Describe a tu yo del pasado — será tu cliente ideal.' },
  { key: 'mision_frustracion' as const, area: 'EL MUNDO NECESITA', color: 'bg-green-500', emoji: '🟢', label: 'Misión',
    question: '¿Qué te frustra ver que se enseña mal o que nadie está enseñando todavía?',
    helper: 'Ahí hay hueco de mercado.' },
  { key: 'mercado_pagaste_antes' as const, area: 'TE PAGARÍAN', color: 'bg-blue-500', emoji: '🔵', label: 'Mercado',
    question: '¿Has pagado tú por aprender algo parecido a lo que sabes?',
    helper: '¿Cuánto y por qué valió la pena?' },
  { key: 'mercado_resultado_30_90' as const, area: 'TE PAGARÍAN', color: 'bg-blue-500', emoji: '🔵', label: 'Mercado',
    question: 'Si alguien aplicara lo que tú sabes, ¿qué resultado concreto conseguiría en 30-90 días?',
    helper: 'Ponle números si puedes.' },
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

// ─── Schema Lanzador ───

export const lanzadorSchema = z.object({
  // Bloque 1 — Marca del creador
  nombre_proyecto: z.string().min(2, 'Nombre muy corto').max(80),

  // Bloque 2 — El evento/lanzamiento (captación gratuita)
  event_name: z.string().min(3).max(120),
  event_promise: z.string().min(10).max(2000),
  event_duration_days: z.coerce.number().int().min(1).max(14).default(3),
  event_date: z.string().optional().default(''),

  // Bloque 3 — El producto que venderás
  tipo_producto: z.enum([
    'formacion_curso',
    'masterclass_taller',
    'membresia_suscripcion',
    'mentoria_consultoria',
    'descargable',
    'programa_resultados',
    'comunidad_privada',
  ]),
  product_name: z.string().min(2).max(120),

  // Bloque 4 — Detalles del producto
  resultado_prometido: z.string().min(10).max(2000),
  para_quien: z.string().min(10).max(2000),
  que_incluye: z.string().min(10).max(2000),

  // Bloque 5 — Precio (según pricing variant)
  duracion_programa: z.string().optional().default(''),
  duracion_horas: z.coerce.number().optional(),
  periodicidad: z.enum(['semanal', 'quincenal', 'mensual']).optional(),
  num_sesiones: z.coerce.number().int().min(1).optional(),
  modalidad: z.enum(['individual', 'grupo']).optional(),
  num_plazas: z.coerce.number().int().min(1).optional(),
  cart_open_days: z.coerce.number().int().min(1).max(30).optional().default(5),
  precio_final: z.coerce.number().min(0).default(0),
  precio_mensual: z.coerce.number().min(0).optional(),
  precio_anual: z.coerce.number().min(0).optional(),
  precio_early_bird: z.coerce.number().min(0).optional(),

  // Bloque 6 — Tono
  tono: z.enum([
    'cercano_divertido',
    'profesional_directo',
    'inspirador_motivador',
    'mistico',
    'agresivo',
  ]),
  referentes: z.string().max(300).optional().default(''),

  // Bloque 7 — ADN de Marca (extraído del Brand Book Salvaje)
  proposito: z.string().min(10).max(2000).optional().default(''),
  valores: z.array(z.string()).optional().default([]),
  enemigo_comun: z.string().max(2000).optional().default(''),
  factor_x: z.string().max(2000).optional().default(''),

  // Bloque 8 — Branding visual
  color_primario: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default('#8B1A2B'),
  color_secundario: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default('#F7E8EA'),
  tipografia: z.string().default('Lato'),
})

export type LanzadorAnswers = z.infer<typeof lanzadorSchema>
