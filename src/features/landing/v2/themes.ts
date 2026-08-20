// Tema por defecto para cada tipo de bloque V2.
// Los bloques freeform usan 'cream' como base; los metodológicos heredan
// del tema que ya tenían en V1 para no romper la coherencia visual.

import type { BlockType } from './schema'
import type { SectionTheme } from '../components/landingTheme'

export const BLOCK_DEFAULT_THEME: Record<BlockType, SectionTheme> = {
  // Freeform → cream salvo casos puntuales
  heading: 'cream',
  paragraph: 'cream',
  bullets: 'cream',
  spacer: 'cream',
  divider: 'cream',
  quote: 'feature-light',
  image: 'cream',
  video: 'cream',
  button: 'cream',
  form: 'feature-light',
  countdown: 'inverse-deep',

  // Captación
  hero_captacion: 'hero-dark',
  casos_exito: 'cream',
  cta_intermedio: 'salvaje-band',
  pregunta_transicion: 'inverse-deep',
  problema: 'cream',
  solucion: 'feature-light',
  que_aprenderas: 'cream',
  sobre_mi: 'accent-band',
  garantia: 'salvaje-band',
  faq: 'cream',
  cta_final: 'hero-dark',

  // Venta
  hero_venta: 'hero-dark',
  transformacion: 'feature-light',
  incluye: 'cream',
  modulos_programa: 'feature-light',
  bonus: 'accent-band',
  testimonios_venta: 'cream',
  sobre_mi_venta: 'inverse-deep',
  pricing: 'salvaje-band',
  garantia_venta: 'cream',
  faq_venta: 'feature-light',
  cta_final_venta: 'hero-dark',
}
