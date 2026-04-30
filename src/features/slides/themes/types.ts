/**
 * Sistema de temas visuales para slides — V6 (2026-04-30).
 *
 * 6 estilos base inspirados en presentaciones reales de Canva (Fradel
 * & Spies, Liceria & Co, Estudio Shonos, Elena Paula, Historia de la
 * Moda, Andrea Morales). Cada uno define:
 *
 *   - Colores DERIVADOS de los del usuario (primario + secundario)
 *   - Tipografía: escala, peso, transformaciones
 *   - Decoraciones: elementos visuales que se renderizan como overlay
 *     (asterisco, arco, texto vertical, texto gigante de fondo, etc.)
 *   - Reglas de imagen: border-radius, filtros, fullbleed
 *   - Padding y otras métricas base
 *
 * El renderer de slides (SlideCanvas) lee el tema seleccionado y aplica
 * todo. Los layouts existentes (text_only, hero_image_side, quote, etc.)
 * se temifican vía estas reglas.
 */

export type ThemeId =
  | 'elegante_calido'
  | 'dark_luxury'
  | 'natural_sereno'
  | 'minimal_ethereal'
  | 'bold_pop'
  | 'corporativo_suave'

/**
 * Colores RESUELTOS del tema — incluyen los colores del usuario y los
 * derivados (textos, contrastes, surfaces). Generados por
 * `applyBrand(primary, secondary)`.
 */
export interface ThemeColors {
  /** Fondo principal de la slide. */
  background: string
  /** Fondo de cards/secciones (ligeramente distinto al background). */
  surface: string
  /** Color de texto principal (alto contraste sobre background). */
  text: string
  /** Color de texto secundario (subtitulos, descripciones). */
  textMuted: string
  /** Acento principal — el color primario del usuario. */
  accent: string
  /** Acento secundario — el secundario del usuario. */
  accent2: string
  /** Si el background es oscuro o claro (para decisiones de contraste). */
  isDark: boolean
}

/**
 * Decoración visual que el renderer dibuja como overlay sobre la slide.
 * Cada decoración tiene su propio renderer en `Decorations.tsx`.
 *
 * Discriminated union — añadir nuevos tipos requiere caso en el switch
 * del renderer + entrada en este tipo.
 */
export type Decoration =
  /** Asterisco/flor/símbolo decorativo en una esquina. */
  | { kind: 'asterisk'; position: 'tl' | 'tr' | 'bl' | 'br'; symbol?: string; size?: number }
  /** Texto vertical (rotado 90°) en un lateral — autor, marca o fecha. */
  | { kind: 'verticalText'; side: 'left' | 'right'; tracking?: string }
  /** Texto gigante de fondo con baja opacidad (estilo portfolio). */
  | { kind: 'giantBgText'; opacity?: number; weight?: number }
  /** Arco/círculo de línea fina decorativa. */
  | { kind: 'arc'; corner: 'tl' | 'tr' | 'bl' | 'br'; size?: 'sm' | 'md' | 'lg'; stroke?: number }
  /** Número grande del slide en una esquina. */
  | { kind: 'numberBadge'; position: 'br' | 'tr' | 'bl'; size?: number }
  /** Footer/header con línea decorativa + info del proyecto + número. */
  | { kind: 'footerBar'; lineColor?: 'accent' | 'text'; height?: number }
  /** Barra lateral de color con texto vertical (tipo Corporativo Suave). */
  | { kind: 'sideBar'; side: 'left' | 'right'; widthPct?: number; verticalText?: string }
  /** Línea decorativa accent corta debajo de títulos. */
  | { kind: 'accentLine'; place: 'under-title' | 'top' | 'bottom'; width?: number; thickness?: number }
  /** Logo del usuario en una esquina (si está disponible). */
  | { kind: 'logoCorner'; position: 'tl' | 'tr' | 'bl' | 'br'; maxWidth?: number; opacity?: number }

/**
 * Reglas tipográficas del tema. Multiplicadores sobre los tamaños base
 * (que ya están definidos por layout en el SlideCanvas).
 */
export interface ThemeTypography {
  /** Multiplicador del tamaño de título (1.0 = default, 1.5 = 50% más grande). */
  titleScale: number
  /** Peso del título (400-900). */
  titleWeight: number
  /** Transformación del título. */
  titleTransform: 'none' | 'uppercase'
  /** Estilo del título (normal o italic — útil para themes con script). */
  titleStyle: 'normal' | 'italic'
  /** Multiplicador del subtítulo. */
  subtitleScale: number
  subtitleWeight: number
  subtitleTransform: 'none' | 'uppercase'
  /** Letter-spacing del subtítulo (CSS string, ej '0.18em'). */
  subtitleTracking: string
  /** Multiplicador del cuerpo. */
  bodyScale: number
  /**
   * Si la fuente del título debe ser una "display" diferente a la del
   * cuerpo. Opcional — si no se especifica, se usa la fuente del usuario
   * tanto en título como en cuerpo. Algunos themes (Minimal Ethereal,
   * Elegante Cálido) sugieren fuentes específicas para el título.
   */
  titleFontFamily?: string
}

/**
 * Reglas para imágenes del tema.
 */
export interface ThemeImage {
  /** Border-radius en píxeles aplicado a imágenes (en cards, no fullbleed). */
  borderRadius: number
  /** Filtro CSS aplicado a las imágenes (ej. 'brightness(0.7) contrast(1.1)'). */
  filter?: string
  /** Si las imágenes deberían ir siempre a sangre completa (sin radius/padding). */
  alwaysFullBleed?: boolean
}

/**
 * Recipe completo del tema. Resuelto por `getResolvedTheme(id, primary,
 * secondary)` — el renderer lo recibe y aplica.
 */
export interface SlideTheme {
  id: ThemeId
  /** Etiqueta corta para UI (ej "Elegante Cálido"). */
  label: string
  /** Descripción para UI (ej "Sofisticado y cálido"). */
  description: string
  /** Tono general — usado en la card del selector. */
  vibe: 'warm' | 'dark' | 'natural' | 'ethereal' | 'bold' | 'corporate'
  /**
   * Convierte los colores del usuario (primario, secundario) en la
   * paleta resuelta del tema. Cada theme decide CÓMO los usa: bg=primary
   * (Bold Pop), bg=secondary (Elegante Cálido), bg=#0A0A0A fijo (Dark
   * Luxury), etc.
   */
  applyBrand(primary: string, secondary: string): ThemeColors
  typography: ThemeTypography
  image: ThemeImage
  /**
   * Decoraciones que se dibujan SIEMPRE en cada slide (overlay).
   * Para decoraciones específicas por layout, usar `layoutDecorations`.
   */
  decorations: Decoration[]
  /**
   * Padding general de la slide (px en sistema 1280×720). Cada layout
   * puede modificarlo si necesita.
   */
  padding: number
  /** Border-radius general (cards, contenedores). */
  radius: number
  /** Alineación por defecto de los títulos. */
  titleAlign: 'left' | 'center' | 'right'
}
