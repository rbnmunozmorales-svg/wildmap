// Tipos del módulo Slides del Evento.
// Schema en supabase/migrations/20260428000000_slides.sql

import { z } from 'zod'

export const slidePhaseSchema = z.enum(['despegue', 'vuelo', 'aterrizaje', 'cierre'])
export type SlidePhase = z.infer<typeof slidePhaseSchema>

export const slideTemplateSchema = z.enum([
  'minimalist_light',
  'dark_accent',
  'corporate',
  'modern_geometric',
  'warm_textured',
  'bold_impact',
])
export type SlideTemplate = z.infer<typeof slideTemplateSchema>

export const imageModeSchema = z.enum(['ai', 'manual', 'none'])
export type ImageMode = z.infer<typeof imageModeSchema>

/**
 * Layouts visuales del slide — varían según la función narrativa, igual
 * que hace Gamma. NO todos los slides reciben imagen.
 *   · hero_image_side    — texto izq 60% + imagen dcha 40%
 *   · text_only          — sin imagen, tipografía grande
 *   · image_full_overlay — imagen full-bg + overlay oscuro (solo Bienvenida y Cierre)
 *   · image_inline       — texto arriba + imagen debajo/inline
 *   · data_metrics       — grid de tarjetas con números
 */
export const slideLayoutSchema = z.enum([
  'hero_image_side',
  'text_only',
  'image_full_overlay',
  'image_inline',
  'data_metrics',
  // V5 (2026-04-30) — layouts inteligentes basados en contenido:
  /** Frase potente o cita centrada con comillas decorativas grandes. */
  'quote',
  /** Comparación dos columnas (antes/después, mito/realidad). */
  'compare',
  /** Pregunta al público — texto centrado XL con interrogantes. */
  'question',
  /** Intro de módulo/sección — título grande + línea + subtítulo. */
  'module_intro',
])
export type SlideLayout = z.infer<typeof slideLayoutSchema>

export const deckStatusSchema = z.enum(['generating', 'ready', 'error'])
export type DeckStatus = z.infer<typeof deckStatusSchema>

// ─── Deck ───────────────────────────────────────────────────────────────────

export const slideDeckSchema = z.object({
  id: z.string().uuid(),
  launch_id: z.string().uuid(),
  template: slideTemplateSchema,
  /** V6 (2026-04-30) — id del nuevo sistema de temas. NULL para decks
   *  pre-V6; el renderer cae al template legacy. */
  theme_id: z
    .enum([
      'elegante_calido',
      'dark_luxury',
      'natural_sereno',
      'minimal_ethereal',
      'bold_pop',
      'corporativo_suave',
    ])
    .nullable()
    .optional(),
  image_mode: imageModeSchema,
  status: deckStatusSchema,
  created_at: z.string(),
  updated_at: z.string(),
})
export type SlideDeck = z.infer<typeof slideDeckSchema>

// ─── Slide ──────────────────────────────────────────────────────────────────

/**
 * Editor in-place (Canva-style). Overrides opcionales por elemento.
 * Si `editor` o sus subcampos no existen, se aplica el layout default.
 *
 * Coordenadas en sistema 1280×720 (mismo que SlideCanvas). El componente
 * de edición las escala al contenedor real con `transform: scale`.
 */
export const elementOverrideSchema = z.object({
  /**
   * Texto plano (legacy V1 del editor in-place). Si está, se renderiza
   * como contenido inicial pero al primer cambio se promueve a `html`.
   */
  text: z.string().optional(),
  /**
   * HTML rich-text con estilos inline por selección. Generado por el
   * <div contentEditable> + execCommand. Permite estilos parciales —
   * p.ej. solo una palabra en otro color.
   */
  html: z.string().optional(),
  // Posición (top-left) — undefined => usa el layout default
  x: z.number().optional(),
  y: z.number().optional(),
  w: z.number().optional(),
  h: z.number().optional(),
  /** Z-index. 0 = base. Bring to front incrementa, send back decrementa. */
  z: z.number().optional(),
  // Estilos a nivel de elemento (defaults; los spans inline en `html` los
  // sobreescriben por carácter)
  color: z.string().optional(),
  bg: z.string().optional(),
  fontFamily: z.string().optional(),
  fontSize: z.number().optional(),
  bold: z.boolean().optional(),
  italic: z.boolean().optional(),
  underline: z.boolean().optional(),
  /** V2: tachado. */
  strike: z.boolean().optional(),
  align: z.enum(['left', 'center', 'right', 'justify']).optional(),
  case: z.enum(['none', 'upper', 'lower', 'capitalize']).optional(),
  /** Espaciado entre líneas. 1.0 - 2.5. */
  lineHeight: z.number().optional(),
  /** Listas. */
  listStyle: z.enum(['none', 'bullet', 'number']).optional(),
  /** Efectos visuales sobre el texto. */
  shadow: z.boolean().optional(),
  outline: z.string().optional(),
})
export type ElementOverride = z.infer<typeof elementOverrideSchema>

export const imageOverrideSchema = z.object({
  x: z.number().optional(),
  y: z.number().optional(),
  w: z.number().optional(),
  h: z.number().optional(),
  z: z.number().optional(),
})
export type ImageOverride = z.infer<typeof imageOverrideSchema>

/**
 * Elementos extra añadidos por el usuario con el botón "+". Tipos:
 *   - 'text'  → bloque de texto independiente
 *   - 'image' → imagen subida o de stock (URL en `src`)
 *   - 'shape' → forma SVG (rect, circle, line, arrow) con fill/stroke
 *   - 'video' → iframe embebido de YouTube o Vimeo (URL en `videoUrl`)
 *
 * Cada uno tiene `id` único para selección/duplicar/borrar.
 */
export const extraElementSchema = z.object({
  id: z.string(),
  kind: z.enum(['text', 'image', 'shape', 'video']),
  x: z.number(),
  y: z.number(),
  w: z.number(),
  h: z.number(),
  z: z.number().default(0),
  /** Opacidad 0-1, aplicable a todos los kinds. */
  opacity: z.number().min(0).max(1).optional(),
  /** Rotación en grados. */
  rotation: z.number().optional(),
  // ─── text ───
  html: z.string().optional(),
  color: z.string().optional(),
  bg: z.string().optional(),
  fontFamily: z.string().optional(),
  fontSize: z.number().optional(),
  bold: z.boolean().optional(),
  italic: z.boolean().optional(),
  underline: z.boolean().optional(),
  strike: z.boolean().optional(),
  align: z.enum(['left', 'center', 'right', 'justify']).optional(),
  case: z.enum(['none', 'upper', 'lower', 'capitalize']).optional(),
  lineHeight: z.number().optional(),
  listStyle: z.enum(['none', 'bullet', 'number']).optional(),
  shadow: z.boolean().optional(),
  outline: z.string().optional(),
  // ─── image ───
  src: z.string().optional(),
  /** Crédito (autor) para imágenes de Unsplash/Pexels. */
  credit: z.string().optional(),
  /**
   * Recorte opcional en porcentajes 0-100 desde cada borde. Aplicado
   * como `clip-path: inset(t% r% b% l%)` sobre el <img>. NO modifica
   * el bounding box del extra — solo la zona VISIBLE de la imagen.
   * Usado por el modo "Recortar" del toolbar.
   */
  cropInset: z
    .object({
      top: z.number().min(0).max(100).default(0),
      right: z.number().min(0).max(100).default(0),
      bottom: z.number().min(0).max(100).default(0),
      left: z.number().min(0).max(100).default(0),
    })
    .optional(),
  // ─── shape ───
  shapeKind: z.enum(['rect', 'circle', 'line', 'arrow', 'star']).optional(),
  fillColor: z.string().optional(),
  strokeColor: z.string().optional(),
  strokeWidth: z.number().optional(),
  cornerRadius: z.number().optional(),
  // ─── video ───
  videoUrl: z.string().optional(),
})
export type ExtraElement = z.infer<typeof extraElementSchema>

/**
 * Fondo de la slide. Tres modos:
 *   - solid    → color sólido
 *   - gradient → from + to + ángulo (linear-gradient)
 *   - image    → URL pública (subida a Storage)
 */
export const slideBackgroundSchema = z.object({
  type: z.enum(['solid', 'gradient', 'image']).optional(),
  color: z.string().optional(),
  gradientFrom: z.string().optional(),
  gradientTo: z.string().optional(),
  gradientAngle: z.number().optional(),
  imageUrl: z.string().optional(),
})
export type SlideBackground = z.infer<typeof slideBackgroundSchema>

export const slideEditorSchema = z.object({
  bg: slideBackgroundSchema.optional(),
  title: elementOverrideSchema.optional(),
  body: elementOverrideSchema.optional(),
  image: imageOverrideSchema.optional(),
  extras: z.array(extraElementSchema).optional(),
})
export type SlideEditorOverrides = z.infer<typeof slideEditorSchema>

export const slideSchema = z.object({
  id: z.string().uuid(),
  deck_id: z.string().uuid(),
  position: z.number().int(),
  phase: slidePhaseSchema,
  function_label: z.string(),
  layout: slideLayoutSchema.default('text_only'),
  audience_text: z.string(),
  script_text: z.string(),
  duration_estimate: z.string().nullable().optional(),
  direction_notes: z.string().nullable().optional(),
  image_url: z.string().nullable().optional(),
  /** Zoom 1.0..4.0 aplicado a la imagen dentro del contenedor. */
  image_scale: z.number().default(1),
  /** Pan horizontal en % (-100..100, 0 = centro). */
  image_position_x: z.number().default(0),
  /** Pan vertical en % (-100..100, 0 = centro). */
  image_position_y: z.number().default(0),
  /** Overrides del editor in-place (posiciones, estilos, texto por elemento). */
  editor: slideEditorSchema.optional().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
})
export type Slide = z.infer<typeof slideSchema>

/**
 * Helper: estilo CSS del <img> dentro del contenedor, aplicando el
 * encuadre persistido. MODELO unificado con ImageEditor:
 *   · `transform: translate(X%, Y%) scale(S)` — GPU-accelerated
 *   · X/Y son % del contenedor, clamped a ±50*(S-1) para que la imagen
 *     SIEMPRE cubra (sin bandas)
 *   · `will-change: transform` para que el navegador promueva a capa propia
 *
 * Coerce a Number() — Supabase devuelve `numeric` como string, y la aritmética
 * sobre string daría coordenadas bonitas pero ningún update se aplicaría.
 */
export function imageTransformStyle(slide: Pick<Slide, 'image_scale' | 'image_position_x' | 'image_position_y'>): React.CSSProperties {
  const s = Math.max(1, Math.min(4, Number(slide.image_scale ?? 1) || 1))
  const limit = Math.max(0, 50 * (s - 1))
  const x = clamp(Number(slide.image_position_x ?? 0) || 0, -limit, limit)
  const y = clamp(Number(slide.image_position_y ?? 0) || 0, -limit, limit)
  return {
    display: 'block',
    transform: `translate(${x}%, ${y}%) scale(${s})`,
    transformOrigin: 'center center',
    willChange: 'transform',
    backfaceVisibility: 'hidden',
  }
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v))
}

// ─── Constantes UI ──────────────────────────────────────────────────────────

export const PHASE_LABELS: Record<SlidePhase, string> = {
  despegue: 'Despegue',
  vuelo: 'Vuelo',
  aterrizaje: 'Aterrizaje',
  cierre: 'Cierre',
}

/** Color del badge de fase (clases Tailwind brandbook). */
export const PHASE_BADGE: Record<SlidePhase, { pill: string; bar: string; hex: string }> = {
  despegue:   { pill: 'border-status-blue/30 bg-status-blue-bg text-status-blue', bar: 'bg-status-blue', hex: '#1A5080' },
  vuelo:      { pill: 'border-status-green/40 bg-status-green-bg text-status-green', bar: 'bg-status-green', hex: '#1A6B4A' },
  aterrizaje: { pill: 'border-status-orange/40 bg-status-orange-bg text-status-orange', bar: 'bg-status-orange', hex: '#A05A00' },
  cierre:     { pill: 'border-salvaje-pale bg-salvaje-faint text-salvaje-deep', bar: 'bg-salvaje-deep', hex: '#244B4B' },
}

export interface TemplateMeta {
  key: SlideTemplate
  label: string
  description: string
  /** Tema visual usado en miniaturas + export PPTX. */
  theme: {
    background: string         // color de fondo
    title: string              // color del título
    body: string               // color del texto
    accent: string             // acento (suele ser brand)
  }
}

/**
 * 6 plantillas de Slides. El `theme.accent` definido aquí es el por-defecto
 * cuando NO hay marca configurada; en runtime se reemplaza con el
 * `brand_identity.colors.primary` del lanzamiento activo (lectura read-only).
 *
 * IMPORTANTE: la plantilla elegida en el wizard se persiste en
 * `slide_decks.template` y SOLO afecta al render de los slides (SlideCard,
 * SlideGrid, TemplateSelector, exportPPTX, exportPDF). NUNCA modifica
 * `brand_identity` ni los colores de las landings — esos son módulos
 * completamente independientes.
 */
export const TEMPLATES: TemplateMeta[] = [
  {
    key: 'minimalist_light',
    label: 'Minimalista claro',
    description: 'Fondo blanco · tipografía limpia · acento de marca',
    theme: { background: '#FFFFFF', title: '#1F1F1F', body: '#3A3A3A', accent: '#2A5757' },
  },
  {
    key: 'dark_accent',
    label: 'Oscuro con acento',
    description: 'Fondo negro · títulos en marca · texto blanco',
    theme: { background: '#0E0608', title: '#2A5757', body: '#F2EDE5', accent: '#2A5757' },
  },
  {
    key: 'corporate',
    label: 'Corporativo',
    description: 'Header de color · grid clásico ordenado',
    theme: { background: '#FAFAFA', title: '#FFFFFF', body: '#222222', accent: '#2A5757' },
  },
  {
    key: 'modern_geometric',
    label: 'Moderno geométrico',
    description: 'Formas abstractas · composición asimétrica',
    theme: { background: '#F4EFE6', title: '#2A5757', body: '#2A1A1E', accent: '#3A7A7A' },
  },
  {
    key: 'warm_textured',
    label: 'Cálido texturizado',
    description: 'Texturas suaves · serif · sensación orgánica',
    theme: { background: '#F1E8DC', title: '#5A2E25', body: '#3A2922', accent: '#2A5757' },
  },
  {
    key: 'bold_impact',
    label: 'Bold impactante',
    description: 'Tipografía enorme · poco texto · máximo impacto',
    theme: { background: '#FDFAF7', title: '#0E0608', body: '#0E0608', accent: '#2A5757' },
  },
]

export const IMAGE_MODES: Array<{ key: ImageMode; label: string; description: string; icon: string }> = [
  {
    key: 'ai',
    label: 'Generar con IA',
    description: 'Cada slide que necesite imagen recibirá una propuesta automática.',
    icon: '✦',
  },
  {
    key: 'manual',
    label: 'Subir las mías',
    description: 'Sube tus imágenes después, slide por slide.',
    icon: '↑',
  },
  {
    key: 'none',
    label: 'Sin imágenes',
    description: 'Solo texto y formas — máxima rapidez para terminar.',
    icon: '○',
  },
]

// ─── Composite ──────────────────────────────────────────────────────────────

export interface DeckWithSlides {
  deck: SlideDeck
  slides: Slide[]
}
