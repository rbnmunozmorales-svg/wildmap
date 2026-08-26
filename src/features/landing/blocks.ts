// Emprendimiento Salvaje — Landing Blocks
// Contrato del layout libre encima del esqueleto AI fijo.
// El array de blocks vive en `landings.blocks` o `sales_landings.blocks` (jsonb).
// - kind: 'core'   → renderiza la sección AI ya generada (hero, problema...)
// - kind: 'custom' → renderiza un bloque añadido manualmente por el usuario
//
// `CoreBlock` es genérico en el tipo de section para que sirva tanto al landing
// de captación (LandingSection) como al de venta (VentaSection).

import type { LandingSection } from './types'

export type CustomBlockKind =
  | 'text'
  | 'image'
  | 'spacer'
  | 'cta'
  | 'quote'
  | 'video'
  | 'bullets'

export interface CoreBlock<TSection extends string = string> {
  id: string
  kind: 'core'
  section: TSection
  hidden: boolean
}

export interface CustomTextBlock {
  id: string
  kind: 'custom'
  type: 'text'
  hidden: boolean
  data: { content: string; align: 'left' | 'center' }
}

export interface CustomImageBlock {
  id: string
  kind: 'custom'
  type: 'image'
  hidden: boolean
  data: { url: string; alt: string; caption?: string }
}

export interface CustomSpacerBlock {
  id: string
  kind: 'custom'
  type: 'spacer'
  hidden: boolean
  data: { size: 'sm' | 'md' | 'lg' | 'xl' }
}

export interface CustomCtaBlock {
  id: string
  kind: 'custom'
  type: 'cta'
  hidden: boolean
  data: { headline: string; subcopy?: string; cta_text: string }
}

export interface CustomQuoteBlock {
  id: string
  kind: 'custom'
  type: 'quote'
  hidden: boolean
  data: { quote: string; author?: string }
}

export interface CustomVideoBlock {
  id: string
  kind: 'custom'
  type: 'video'
  hidden: boolean
  data: { url: string; caption?: string }
}

export interface CustomBulletsBlock {
  id: string
  kind: 'custom'
  type: 'bullets'
  hidden: boolean
  data: { title?: string; items: string[] }
}

export type CustomBlock =
  | CustomTextBlock
  | CustomImageBlock
  | CustomSpacerBlock
  | CustomCtaBlock
  | CustomQuoteBlock
  | CustomVideoBlock
  | CustomBulletsBlock

export type LandingBlock<TSection extends string = string> =
  | CoreBlock<TSection>
  | CustomBlock

export const CORE_SECTIONS_ORDER: LandingSection[] = [
  'hero',
  'casos_exito',
  'cta_intermedio',
  'pregunta_transicion',
  'problema',
  'solucion',
  'que_aprenderas',
  'sobre_mi',
  'garantia',
  'faq',
  'cta_final',
]

export const CORE_SECTION_TITLES: Record<LandingSection, string> = {
  hero: 'Hero',
  casos_exito: 'Casos de éxito',
  cta_intermedio: 'CTA intermedio',
  pregunta_transicion: 'Pregunta transición',
  problema: 'Problema',
  solucion: 'Solución',
  que_aprenderas: 'Qué aprenderás',
  sobre_mi: 'Sobre mí',
  garantia: 'Garantía',
  faq: 'FAQ',
  cta_final: 'CTA final',
}

export const CUSTOM_BLOCK_LABELS: Record<CustomBlockKind, { title: string; hint: string; icon: string }> = {
  text: { title: 'Texto libre', hint: 'Párrafo o titular adicional', icon: '¶' },
  image: { title: 'Imagen', hint: 'Foto o ilustración', icon: '⬚' },
  spacer: { title: 'Espaciador', hint: 'Aire vertical entre bloques', icon: '↕' },
  cta: { title: 'CTA personalizado', hint: 'Llamada a la acción extra', icon: '◆' },
  quote: { title: 'Cita destacada', hint: 'Frase grande con autor', icon: '"' },
  video: { title: 'Vídeo', hint: 'YouTube, Vimeo, etc.', icon: '▶' },
  bullets: { title: 'Lista de bullets', hint: 'Puntos rápidos', icon: '≡' },
}

function uid(): string {
  return `b_${Math.random().toString(36).slice(2, 10)}`
}

export function defaultLayout(): CoreBlock<LandingSection>[] {
  return CORE_SECTIONS_ORDER.map((s) => ({
    id: `core_${s}`,
    kind: 'core' as const,
    section: s,
    hidden: false,
  }))
}

/**
 * Reconcilia el layout guardado con las core sections que recibe como
 * parámetro (captacion o venta).
 * - Si no hay layout guardado → devuelve el orden por defecto.
 * - Si faltan core sections → las añade al final, no ocultas.
 * - Si hay items con `section` inválida → los descarta.
 */
export function reconcileLayoutGeneric<TSection extends string>(
  saved: unknown,
  coreOrder: readonly TSection[]
): LandingBlock<TSection>[] {
  const buildDefault = (): CoreBlock<TSection>[] =>
    coreOrder.map((s) => ({
      id: `core_${s}`,
      kind: 'core' as const,
      section: s,
      hidden: false,
    }))

  if (!Array.isArray(saved) || saved.length === 0) return buildDefault()

  const blocks: LandingBlock<TSection>[] = []
  const seenCore = new Set<TSection>()

  for (const raw of saved) {
    if (!raw || typeof raw !== 'object') continue
    const r = raw as Record<string, unknown>
    if (r.kind === 'core') {
      const section = r.section as TSection
      if (!coreOrder.includes(section)) continue
      if (seenCore.has(section)) continue
      seenCore.add(section)
      blocks.push({
        id: typeof r.id === 'string' ? r.id : `core_${section}`,
        kind: 'core',
        section,
        hidden: r.hidden === true,
      })
    } else if (r.kind === 'custom') {
      const type = r.type as CustomBlockKind
      if (!type || !(type in CUSTOM_BLOCK_LABELS)) continue
      blocks.push({
        id: typeof r.id === 'string' ? r.id : uid(),
        kind: 'custom',
        type,
        hidden: r.hidden === true,
        data: (r.data as CustomBlock['data']) ?? defaultDataFor(type),
      } as CustomBlock)
    }
  }

  for (const s of coreOrder) {
    if (!seenCore.has(s)) {
      blocks.push({
        id: `core_${s}`,
        kind: 'core',
        section: s,
        hidden: false,
      })
    }
  }

  return blocks
}

/** Helper retrocompatible para captación. */
export function reconcileLayout(saved: unknown): LandingBlock<LandingSection>[] {
  return reconcileLayoutGeneric(saved, CORE_SECTIONS_ORDER)
}

export function newCustomBlock(kind: CustomBlockKind): CustomBlock {
  return {
    id: uid(),
    kind: 'custom',
    type: kind,
    hidden: false,
    data: defaultDataFor(kind),
  } as CustomBlock
}

function defaultDataFor(kind: CustomBlockKind): CustomBlock['data'] {
  switch (kind) {
    case 'text':
      return { content: 'Escribe aquí tu texto', align: 'left' }
    case 'image':
      return { url: '', alt: '' }
    case 'spacer':
      return { size: 'md' }
    case 'cta':
      return { headline: 'Listo para reservar tu plaza', cta_text: 'Reservar mi plaza' }
    case 'quote':
      return { quote: 'Una frase que mueva al lector.', author: '' }
    case 'video':
      return { url: '' }
    case 'bullets':
      return { items: ['Primer punto', 'Segundo punto', 'Tercer punto'] }
  }
}
