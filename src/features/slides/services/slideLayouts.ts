/**
 * Mapping de `function_label` → `layout` visual del slide.
 *
 * Sistema GENÉRICO basado en categorías (`categorizeSlide`). Sin nombres
 * de slides hardcodeados — funciona para cualquier nicho/cliente.
 *
 *   · NO_IMAGE        → `text_only` (o `data_metrics` si el label sugiere
 *                       grids de números: entregables / repaso / métricas).
 *   · CREATOR_SCENE   → `image_full_overlay` para slides de alta carga
 *                       visual (bienvenida / cierre), `hero_image_side`
 *                       para el resto.
 *   · CONTEXTUAL      → `hero_image_side` por defecto.
 *
 * Estilo Gamma: la mayoría de slides son texto puro, solo algunos tienen
 * imagen, y la imagen se coloca de forma diferente según el tipo. Esto
 * evita la sensación de "presentación de stock" donde todos los slides
 * son iguales.
 */

import type { SlideLayout } from '../types'
import { categorizeSlide } from '@/features/images/types/scenes'

/**
 * Devuelve el layout asignado a un slide según su función narrativa.
 * Default: `text_only` — el más limpio y el que cubre la mayoría de tipos.
 */
export function getLayoutForFunction(
  functionLabel: string,
  _position?: number
): SlideLayout {
  const fn = functionLabel.toLowerCase()
  const cat = categorizeSlide(functionLabel)

  if (cat === 'NO_IMAGE') {
    // Slides sin imagen pero con grid de cards/números — siguen siendo
    // visualmente más densos que un text_only puro.
    if (
      /entregables|repaso.*incluid|m[eé]tricas|qu[eé] es y por qu[eé] es diferente/.test(
        fn
      )
    ) {
      return 'data_metrics'
    }
    return 'text_only'
  }

  // Slides con imagen: bienvenida y cierre van full-bleed (image_full_overlay
  // con texto encima). El resto va lateral (hero_image_side).
  if (/^bienvenida\b|cierre/.test(fn)) {
    return 'image_full_overlay'
  }
  return 'hero_image_side'
}

/**
 * Layouts que requieren imagen IA. Los demás (text_only, data_metrics)
 * NO la generan — quedan limpios o con grid de datos.
 */
const LAYOUTS_WITH_IMAGE: SlideLayout[] = [
  'hero_image_side',
  'image_full_overlay',
  'image_inline',
]

export function layoutNeedsImage(layout: SlideLayout): boolean {
  return LAYOUTS_WITH_IMAGE.includes(layout)
}

/**
 * ¿Este slide necesita imagen?
 * Equivalente a `categorizeSlide(label) !== 'NO_IMAGE'`. Lo dejamos como
 * helper porque varios callers prefieren preguntar en términos de imagen
 * antes que en términos de categoría.
 */
export function shouldGenerateImage(
  functionLabel: string,
  _position?: number
): boolean {
  return categorizeSlide(functionLabel) !== 'NO_IMAGE'
}
