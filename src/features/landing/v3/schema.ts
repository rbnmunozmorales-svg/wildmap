// Emprendimiento Salvaje · Editor V3 (WYSIWYG estilo Systeme)
//
// Estructura jerárquica:
//   Page = (Section | MethodBlock)[]
//   Section { rows: Row[] }
//   Row { columns: Column[] }
//   Column { elements: Element[] }
//   Element = átomo (heading, paragraph, image, button, …)
//
// Los MethodBlock son los 22 bloques metodológicos (hero_captacion, pricing,
// faq, …) que la IA genera con su semántica propia. Pueden vivir directamente
// al top-level del page (atómicos) y a futuro se podrán "ungroup" a Section
// + elementos.
//
// Cada nodo lleva su `style` con padding/margin/bg/etc para edición visual.

import { z } from 'zod'

// ─── Style común ────────────────────────────────────────────────────────────

// Spacing primitivo: cada lado independiente. Si todos vacíos cae al default.
export const spacingSchema = z.object({
  top: z.string().optional(),
  right: z.string().optional(),
  bottom: z.string().optional(),
  left: z.string().optional(),
})
export type Spacing = z.infer<typeof spacingSchema>

// Overrides para viewport móvil (se aplican encima de los valores desktop).
export const mobileOverrideSchema = z.object({
  padding: spacingSchema.optional(),
  margin: spacingSchema.optional(),
  font_size: z.string().optional(),
  align: z.enum(['left', 'center', 'right']).optional(),
  width_pct: z.number().optional(),
  hidden: z.boolean().optional(),
})
export type MobileOverride = z.infer<typeof mobileOverrideSchema>

// Estilos por campo (sub-elemento) dentro de un MethodBlock. Permite editar
// la tipografía, color y spacing de un titular específico de un Hero, por
// ejemplo, sin tener que descomponer el bloque en elementos sueltos.
export const fieldStyleSchema = z.object({
  // Tipografía
  font_size: z.string().optional(),     // ej. '48' (px)
  line_height: z.string().optional(),   // ej. '110' (porcentaje 100=1.0)
  font_family: z.enum(['system', 'custom']).optional(),
  font_name: z.string().optional(),     // nombre de Google Font o custom
  letter_spacing: z.string().optional(),// ej. '0', '-2' (px)
  font_weight: z.enum(['400', '500', '700', '900']).optional(),
  // Color
  color: z.string().optional(),         // hex
  bg_color: z.string().optional(),
  // Spacing
  padding: spacingSchema.optional(),
  margin: spacingSchema.optional(),
  // Alineación
  align: z.enum(['left', 'center', 'right']).optional(),
})
export type FieldStyle = z.infer<typeof fieldStyleSchema>

export const elementStyleSchema = z.object({
  // Spacing 4 lados (preferido)
  padding: spacingSchema.optional(),
  margin: spacingSchema.optional(),
  // Compat / shortcuts (uniformes)
  padding_y: z.string().optional(),
  padding_x: z.string().optional(),
  margin_top: z.string().optional(),
  margin_bottom: z.string().optional(),
  // Estilo
  align: z.enum(['left', 'center', 'right']).optional(),
  text_color: z.string().optional(),  // hex
  bg_color: z.string().optional(),
  font_size: z.string().optional(),
  font_weight: z.enum(['400', '500', '700', '900']).optional(),
  width_pct: z.number().optional(),
  // Borde
  border_kind: z.enum(['none', 'all', 'top', 'bottom']).optional(),
  border_width: z.string().optional(),
  border_color: z.string().optional(),
  border_radius: z.string().optional(),
  // Sombra preset
  shadow: z.enum(['none', 'sm', 'md', 'lg', 'xl']).optional(),
  // Visibilidad responsive
  hide_desktop: z.boolean().optional(),
  hide_mobile: z.boolean().optional(),
  // Overrides para móvil (gana sobre los valores base)
  mobile: mobileOverrideSchema.optional(),
})
export type ElementStyle = z.infer<typeof elementStyleSchema>

export const sectionStyleSchema = z.object({
  // Spacing 4 lados
  padding: spacingSchema.optional(),
  margin: spacingSchema.optional(),
  // Compat
  padding_y: z.string().optional(),
  padding_x: z.string().optional(),
  // Fondo
  bg_kind: z.enum(['theme', 'color', 'gradient', 'image']).optional(),
  bg_color: z.string().optional(),
  bg_gradient_a: z.string().optional(),
  bg_gradient_b: z.string().optional(),
  bg_image_url: z.string().optional(),
  /** Tema preset cuando bg_kind = 'theme'. */
  theme: z.enum(['hero-dark', 'inverse-deep', 'salvaje-band', 'cream', 'feature-light', 'accent-band']).optional(),
  full_width: z.boolean().optional(),
  min_height: z.enum(['auto', 'half', 'full']).optional(),
  // Borde
  border_kind: z.enum(['none', 'all', 'top', 'bottom']).optional(),
  border_width: z.string().optional(),
  border_color: z.string().optional(),
  border_radius: z.string().optional(),
  // Sombra
  shadow: z.enum(['none', 'sm', 'md', 'lg', 'xl']).optional(),
  // Visibilidad responsive
  hide_desktop: z.boolean().optional(),
  hide_mobile: z.boolean().optional(),
  // Overrides para móvil
  mobile: mobileOverrideSchema.optional(),
})
export type SectionStyle = z.infer<typeof sectionStyleSchema>

export const rowStyleSchema = z.object({
  gap: z.string().optional(),
  vertical_align: z.enum(['start', 'center', 'end']).optional(),
  padding: spacingSchema.optional(),
  margin: spacingSchema.optional(),
  hide_desktop: z.boolean().optional(),
  hide_mobile: z.boolean().optional(),
  mobile: mobileOverrideSchema.optional(),
})
export type RowStyle = z.infer<typeof rowStyleSchema>

export const columnStyleSchema = z.object({
  width: z.number().int().min(1).max(12).optional(),
  padding: spacingSchema.optional(),
  vertical_align: z.enum(['start', 'center', 'end']).optional(),
  /** Ancho en grid de 12 cuando se rendera en móvil (default = 12). */
  mobile_width: z.number().int().min(1).max(12).optional(),
})
export type ColumnStyle = z.infer<typeof columnStyleSchema>

// ─── Element data por tipo ──────────────────────────────────────────────────

export const headingDataSchema = z.object({ level: z.enum(['h1', 'h2', 'h3', 'h4']), text: z.string() })
export const paragraphDataSchema = z.object({ text: z.string() })
export const imageDataSchema = z.object({ url: z.string(), alt: z.string(), caption: z.string().optional() })
export const buttonDataSchema = z.object({ label: z.string(), url: z.string(), style: z.enum(['primary', 'ghost', 'outline']) })
export const formDataSchema = z.object({ cta_text: z.string(), microcopy: z.string() })
export const videoDataSchema = z.object({ url: z.string(), caption: z.string().optional() })
export const quoteDataSchema = z.object({ quote: z.string(), author: z.string().optional() })
export const bulletsDataSchema = z.object({ title: z.string().optional(), items: z.array(z.string()) })
export const spacerDataSchema = z.object({ size: z.enum(['sm', 'md', 'lg', 'xl']) })
export const dividerDataSchema = z.object({})
export const countdownDataSchema = z.object({ label: z.string(), target_iso: z.string().optional() })
export const htmlDataSchema = z.object({ html: z.string() })
export const iconDataSchema = z.object({ name: z.string(), size: z.string().optional() })

// ─── Element discriminated union ────────────────────────────────────────────

const baseEl = { id: z.string(), style: elementStyleSchema.optional() }

export const elementSchema = z.discriminatedUnion('type', [
  z.object({ ...baseEl, type: z.literal('heading'), data: headingDataSchema }),
  z.object({ ...baseEl, type: z.literal('paragraph'), data: paragraphDataSchema }),
  z.object({ ...baseEl, type: z.literal('image'), data: imageDataSchema }),
  z.object({ ...baseEl, type: z.literal('button'), data: buttonDataSchema }),
  z.object({ ...baseEl, type: z.literal('form'), data: formDataSchema }),
  z.object({ ...baseEl, type: z.literal('video'), data: videoDataSchema }),
  z.object({ ...baseEl, type: z.literal('quote'), data: quoteDataSchema }),
  z.object({ ...baseEl, type: z.literal('bullets'), data: bulletsDataSchema }),
  z.object({ ...baseEl, type: z.literal('spacer'), data: spacerDataSchema }),
  z.object({ ...baseEl, type: z.literal('divider'), data: dividerDataSchema }),
  z.object({ ...baseEl, type: z.literal('countdown'), data: countdownDataSchema }),
  z.object({ ...baseEl, type: z.literal('html'), data: htmlDataSchema }),
  z.object({ ...baseEl, type: z.literal('icon'), data: iconDataSchema }),
])
export type Element = z.infer<typeof elementSchema>
export type ElementType = Element['type']

// ─── Estructura: Column → Row → Section ─────────────────────────────────────

export const columnSchema = z.object({
  id: z.string(),
  type: z.literal('column'),
  style: columnStyleSchema.optional(),
  elements: z.array(elementSchema),
})
export type Column = z.infer<typeof columnSchema>

export const rowSchema = z.object({
  id: z.string(),
  type: z.literal('row'),
  style: rowStyleSchema.optional(),
  columns: z.array(columnSchema),
})
export type Row = z.infer<typeof rowSchema>

export const sectionSchema = z.object({
  id: z.string(),
  type: z.literal('section'),
  style: sectionStyleSchema.optional(),
  rows: z.array(rowSchema),
})
export type Section = z.infer<typeof sectionSchema>

// ─── MethodBlock (los 22 metodológicos de V2) ───────────────────────────────
//
// Reusa el schema de v2/schema.ts vía import. Wrapeamos en un nodo con
// type 'method' para distinguirlo de Section en el árbol de la página.

import { blockSchema as v2BlockSchema, type Block as V2Block } from '../v2/schema'

export const methodBlockNodeSchema = z.object({
  id: z.string(),
  type: z.literal('method_block'),
  block: v2BlockSchema,
  /** Estilos custom por campo del bloque (key = path del campo, ej. "headline", "subtitulo", "cta_texto") */
  field_styles: z.record(z.string(), fieldStyleSchema).optional(),
})
export type MethodBlockNode = z.infer<typeof methodBlockNodeSchema>

// ─── Page ───────────────────────────────────────────────────────────────────

export const pageNodeSchema = z.discriminatedUnion('type', [
  sectionSchema,
  methodBlockNodeSchema,
])
export type PageNode = z.infer<typeof pageNodeSchema>

export const pageSchema = z.array(pageNodeSchema)
export type Page = z.infer<typeof pageSchema>

// ─── Helpers de identidad ───────────────────────────────────────────────────

let _idCounter = 0
export function uid(prefix = 'n'): string {
  _idCounter++
  return `${prefix}_${Date.now().toString(36)}_${_idCounter}_${Math.random().toString(36).slice(2, 6)}`
}

// ─── Re-export tipos v2 ─────────────────────────────────────────────────────

export type { V2Block }
