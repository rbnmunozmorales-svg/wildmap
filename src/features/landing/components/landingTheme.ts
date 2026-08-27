import type { LandingSection, VentaSection } from '../types'

export type SectionTheme =
  | 'hero-dark'      // gradient brand → tinta, cream text
  | 'inverse-deep'   // tinta sólido, cream text
  | 'salvaje-band'    // brand-primary sólido, cream text
  | 'cream'          // beige b1, ink text
  | 'feature-light'  // cream wh, ink text, leve diferencia con cream
  | 'accent-band'    // brand-secondary tono, brand-primary text

export interface BrandColors {
  primary: string
  secondary: string
  font: string
}

export interface ResolvedTheme {
  bg: string
  text: string
  textMuted: string
  capsLabel: string
  accentDot: string
  cardBg: string
  cardBorder: string
  ctaBg: string
  ctaText: string
  formBg: string
  formBorder: string
  formInputBg: string
  formInputText: string
  formInputBorder: string
  formInputPlaceholder: string
  formMicrocopy: string
  isDark: boolean
}

/** Asignación fija de tema por sección — alterna luz/oscuro/acento. */
export const SECTION_THEMES: Record<LandingSection, SectionTheme> = {
  hero: 'hero-dark',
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
}

/** Temas para la landing de venta — alterna también pero distinto ritmo. */
export const VENTA_SECTION_THEMES: Record<VentaSection, SectionTheme> = {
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

const TINTA = '#0D1514'
const CREAM = '#FDFAF7'
const BEIGE_B1 = '#F7F3ED'
const SAND = '#EDE7DE'
const SAND_BORDER = '#D9CFBF'
const INK = '#2A1A1E'
const INK_MUT = '#5A4A47'

export function resolveTheme(
  theme: SectionTheme,
  brand: BrandColors
): ResolvedTheme {
  switch (theme) {
    case 'hero-dark':
      return {
        bg: `linear-gradient(165deg, ${brand.primary} 0%, ${TINTA} 100%)`,
        text: CREAM,
        textMuted: 'rgba(253,250,247,0.85)',
        capsLabel: brand.secondary,
        accentDot: brand.secondary,
        cardBg: 'rgba(253,250,247,0.06)',
        cardBorder: 'rgba(253,250,247,0.18)',
        ctaBg: brand.secondary,
        ctaText: brand.primary,
        formBg: 'rgba(253,250,247,0.10)',
        formBorder: 'rgba(253,250,247,0.20)',
        formInputBg: 'rgba(253,250,247,0.95)',
        formInputText: INK,
        formInputBorder: 'rgba(253,250,247,0.8)',
        formInputPlaceholder: INK_MUT,
        formMicrocopy: 'rgba(253,250,247,0.65)',
        isDark: true,
      }
    case 'inverse-deep':
      return {
        bg: TINTA,
        text: CREAM,
        textMuted: 'rgba(253,250,247,0.85)',
        capsLabel: brand.secondary,
        accentDot: brand.secondary,
        cardBg: 'rgba(253,250,247,0.05)',
        cardBorder: 'rgba(253,250,247,0.14)',
        ctaBg: brand.secondary,
        ctaText: brand.primary,
        formBg: 'rgba(253,250,247,0.08)',
        formBorder: 'rgba(253,250,247,0.18)',
        formInputBg: CREAM,
        formInputText: INK,
        formInputBorder: 'transparent',
        formInputPlaceholder: INK_MUT,
        formMicrocopy: 'rgba(253,250,247,0.6)',
        isDark: true,
      }
    case 'salvaje-band':
      return {
        bg: brand.primary,
        text: CREAM,
        textMuted: 'rgba(253,250,247,0.92)',
        capsLabel: brand.secondary,
        accentDot: brand.secondary,
        cardBg: 'rgba(253,250,247,0.10)',
        cardBorder: 'rgba(253,250,247,0.22)',
        ctaBg: CREAM,
        ctaText: brand.primary,
        formBg: 'rgba(253,250,247,0.12)',
        formBorder: 'rgba(253,250,247,0.22)',
        formInputBg: CREAM,
        formInputText: INK,
        formInputBorder: 'transparent',
        formInputPlaceholder: INK_MUT,
        formMicrocopy: 'rgba(253,250,247,0.7)',
        isDark: true,
      }
    case 'cream':
      return {
        bg: BEIGE_B1,
        text: INK,
        textMuted: INK_MUT,
        capsLabel: brand.primary,
        accentDot: brand.primary,
        cardBg: CREAM,
        cardBorder: SAND_BORDER,
        ctaBg: brand.primary,
        ctaText: CREAM,
        formBg: CREAM,
        formBorder: SAND_BORDER,
        formInputBg: BEIGE_B1,
        formInputText: INK,
        formInputBorder: SAND_BORDER,
        formInputPlaceholder: '#9C8F88',
        formMicrocopy: '#7A6E68',
        isDark: false,
      }
    case 'feature-light':
      return {
        bg: CREAM,
        text: INK,
        textMuted: INK_MUT,
        capsLabel: brand.primary,
        accentDot: brand.primary,
        cardBg: BEIGE_B1,
        cardBorder: SAND,
        ctaBg: brand.primary,
        ctaText: CREAM,
        formBg: BEIGE_B1,
        formBorder: SAND_BORDER,
        formInputBg: CREAM,
        formInputText: INK,
        formInputBorder: SAND_BORDER,
        formInputPlaceholder: '#9C8F88',
        formMicrocopy: '#7A6E68',
        isDark: false,
      }
    case 'accent-band':
      // Banda de acento: usamos brand.secondary como tinte de fondo si es claro,
      // si no, fallback a un tono crema pálido salvaje.
      return {
        bg: brand.secondary,
        text: brand.primary,
        textMuted: '#4A3038',
        capsLabel: brand.primary,
        accentDot: brand.primary,
        cardBg: CREAM,
        cardBorder: brand.primary,
        ctaBg: brand.primary,
        ctaText: CREAM,
        formBg: CREAM,
        formBorder: brand.primary,
        formInputBg: CREAM,
        formInputText: INK,
        formInputBorder: SAND_BORDER,
        formInputPlaceholder: '#9C8F88',
        formMicrocopy: '#4A3038',
        isDark: false,
      }
  }
}
