// Emprendimiento Salvaje — Sales Landing Blocks
// Equivalente a blocks.ts pero para la landing de venta. Reusa los tipos
// genéricos de blocks.ts y solo aporta la lista de secciones venta.

import {
  reconcileLayoutGeneric,
  type LandingBlock,
} from './blocks'
import type { VentaSection } from './prompts/venta'

export const VENTA_SECTIONS_ORDER: readonly VentaSection[] = [
  'hero_venta',
  'transformacion',
  'incluye',
  'modulos_programa',
  'bonus',
  'testimonios_venta',
  'sobre_mi_venta',
  'pricing',
  'garantia_venta',
  'faq_venta',
  'cta_final_venta',
] as const

export const VENTA_SECTION_TITLES: Record<VentaSection, string> = {
  hero_venta: 'Hero de venta',
  transformacion: 'Antes / Después',
  incluye: 'Lo que incluye',
  modulos_programa: 'Módulos del programa',
  bonus: 'Bonus',
  testimonios_venta: 'Testimonios',
  sobre_mi_venta: 'Sobre mí',
  pricing: 'Precio',
  garantia_venta: 'Garantía',
  faq_venta: 'FAQ',
  cta_final_venta: 'CTA final',
}

export type VentaBlock = LandingBlock<VentaSection>

export function reconcileVentaLayout(saved: unknown): VentaBlock[] {
  return reconcileLayoutGeneric(saved, VENTA_SECTIONS_ORDER)
}
