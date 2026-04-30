/**
 * Las 6 definiciones de tema base. Pura data — el renderer las consume
 * para componer la slide.
 *
 * Inspiraciones literales:
 *   1. Elegante Cálido     → Fradel & Spies Brand Guidelines
 *   2. Dark Luxury         → Liceria & Co. Brand Strategy
 *   3. Natural Sereno      → Estudio Shonos (Diseño de Interiores)
 *   4. Minimal Ethereal    → Elena Paula (Presentación de Proyecto)
 *   5. Bold Pop            → Historia de la Moda (Editorial)
 *   6. Corporativo Suave   → Andrea Morales (Portafolio Creativo)
 */

import type { SlideTheme } from './types'
import { contrastText, isDark, mix, mutedText, shade } from './colorUtils'

// ─── 1. ELEGANTE CÁLIDO ────────────────────────────────────────────────

const eleganteCalido: SlideTheme = {
  id: 'elegante_calido',
  label: 'Elegante Cálido',
  description: 'Sofisticado y cálido — beige + serif elegante',
  vibe: 'warm',
  applyBrand(primary, secondary) {
    // Usa el SECUNDARIO del usuario como fondo cálido. Si secondary es
    // muy oscuro (o no aporta calidez), generamos un beige cálido por
    // defecto (#E8DDD3) y dejamos secondary como accent2.
    const bgCandidate = isDark(secondary) ? '#E8DDD3' : secondary
    const text = contrastText(bgCandidate)
    return {
      background: bgCandidate,
      surface: mix(bgCandidate, '#FFFFFF', 0.5),
      text,
      textMuted: mutedText(bgCandidate),
      accent: primary,
      accent2: secondary,
      isDark: isDark(bgCandidate),
    }
  },
  typography: {
    titleScale: 1.4,
    titleWeight: 700,
    titleTransform: 'none',
    titleStyle: 'normal',
    subtitleScale: 0.85,
    subtitleWeight: 700,
    subtitleTransform: 'uppercase',
    subtitleTracking: '0.18em',
    bodyScale: 1.05,
    titleFontFamily: 'Playfair Display',
  },
  image: {
    borderRadius: 16,
  },
  decorations: [
    { kind: 'asterisk', position: 'tr', symbol: '✦', size: 28 },
    // Logo del usuario en TL si está disponible (estilo Fradel & Spies)
    { kind: 'logoCorner', position: 'tl', maxWidth: 90, opacity: 0.7 },
    { kind: 'footerBar', height: 50, lineColor: 'accent' },
  ],
  padding: 80,
  radius: 16,
  titleAlign: 'left',
}

// ─── 2. DARK LUXURY ────────────────────────────────────────────────────

const darkLuxury: SlideTheme = {
  id: 'dark_luxury',
  label: 'Dark Luxury',
  description: 'Oscuro y premium — script elegante + arcos finos',
  vibe: 'dark',
  applyBrand(primary, secondary) {
    // Background SIEMPRE negro premium. Texto crema. Accent del usuario.
    const bg = '#0A0A0A'
    return {
      background: bg,
      surface: '#1A1A1A',
      text: '#F5F0EB',
      textMuted: 'rgba(245,240,235,0.70)',
      accent: primary,
      accent2: secondary,
      isDark: true,
    }
  },
  typography: {
    titleScale: 1.3,
    titleWeight: 600,
    titleTransform: 'none',
    titleStyle: 'italic',
    subtitleScale: 0.85,
    subtitleWeight: 600,
    subtitleTransform: 'uppercase',
    subtitleTracking: '0.32em',
    bodyScale: 1.0,
    titleFontFamily: 'Cormorant Garamond',
  },
  image: {
    borderRadius: 0,
    filter: 'brightness(0.85) contrast(1.05) saturate(1.05)',
  },
  decorations: [
    { kind: 'arc', corner: 'tr', size: 'lg', stroke: 1 },
    { kind: 'verticalText', side: 'right', tracking: '0.4em' },
    { kind: 'accentLine', place: 'under-title', width: 80, thickness: 1 },
  ],
  padding: 96,
  radius: 0,
  titleAlign: 'left',
}

// ─── 3. NATURAL SERENO ─────────────────────────────────────────────────

const naturalSereno: SlideTheme = {
  id: 'natural_sereno',
  label: 'Natural Sereno',
  description: 'Cremoso y orgánico — serif bold + acentos dorados',
  vibe: 'natural',
  applyBrand(primary, secondary) {
    // Background blanco cremoso. Surface gris-verde apagado para slides
    // de impacto. Accent: amarillo dorado/ocre (#D4A853) suave que
    // mezcla con el primario del usuario.
    const bg = '#FAFAF5'
    const surface = '#6B7D7D'
    return {
      background: bg,
      surface,
      text: '#2A2520',
      textMuted: 'rgba(42,37,32,0.65)',
      // Acento principal: el primario del usuario (líneas decorativas).
      accent: primary,
      accent2: secondary,
      isDark: false,
    }
  },
  typography: {
    titleScale: 1.2,
    titleWeight: 700,
    titleTransform: 'none',
    titleStyle: 'normal',
    subtitleScale: 0.8,
    subtitleWeight: 600,
    subtitleTransform: 'uppercase',
    subtitleTracking: '0.22em',
    bodyScale: 1.0,
    titleFontFamily: 'Lora',
  },
  image: {
    borderRadius: 12,
  },
  decorations: [
    { kind: 'accentLine', place: 'under-title', width: 60, thickness: 3 },
    { kind: 'footerBar', height: 40, lineColor: 'accent' },
  ],
  padding: 72,
  radius: 12,
  titleAlign: 'left',
}

// ─── 4. MINIMAL ETHEREAL ───────────────────────────────────────────────

const minimalEthereal: SlideTheme = {
  id: 'minimal_ethereal',
  label: 'Minimal Ethereal',
  description: 'Etéreo y editorial — script caligráfico, mucho aire',
  vibe: 'ethereal',
  applyBrand(primary, secondary) {
    // Background beige-rosado muy suave. Texto carbón (no negro puro).
    const bg = '#F5F0EB'
    return {
      background: bg,
      surface: mix(bg, '#FFFFFF', 0.4),
      text: '#3A3530',
      textMuted: 'rgba(58,53,48,0.55)',
      accent: primary,
      accent2: secondary,
      isDark: false,
    }
  },
  typography: {
    titleScale: 1.5,
    titleWeight: 400,
    titleTransform: 'none',
    titleStyle: 'normal',
    subtitleScale: 0.75,
    subtitleWeight: 500,
    subtitleTransform: 'uppercase',
    subtitleTracking: '0.4em',
    bodyScale: 0.95,
    titleFontFamily: 'Pinyon Script',
  },
  image: {
    borderRadius: 6,
    filter: 'saturate(0.9) brightness(1.02)',
  },
  decorations: [
    { kind: 'verticalText', side: 'left', tracking: '0.35em' },
    { kind: 'verticalText', side: 'right', tracking: '0.35em' },
  ],
  padding: 96,
  radius: 6,
  titleAlign: 'left',
}

// ─── 5. BOLD POP ───────────────────────────────────────────────────────

const boldPop: SlideTheme = {
  id: 'bold_pop',
  label: 'Bold Pop',
  description: 'Vibrante y editorial — color full bleed, tipografía masiva',
  vibe: 'bold',
  applyBrand(primary, secondary) {
    // Background = PRIMARIO al 100% (color vibrante). Si primary es
    // muy claro, generamos un texto oscuro con contraste; si es oscuro,
    // texto blanco. Surface = secondary para variedad por slide.
    const bg = primary
    const text = contrastText(bg)
    return {
      background: bg,
      surface: secondary,
      text,
      textMuted: text === '#FAFAF5' ? 'rgba(250,250,245,0.85)' : 'rgba(26,26,26,0.75)',
      accent: secondary,
      accent2: primary,
      isDark: isDark(bg),
    }
  },
  typography: {
    titleScale: 1.8,
    titleWeight: 900,
    titleTransform: 'uppercase',
    titleStyle: 'normal',
    subtitleScale: 0.85,
    subtitleWeight: 800,
    subtitleTransform: 'uppercase',
    subtitleTracking: '0.12em',
    bodyScale: 1.1,
    titleFontFamily: 'Anton',
  },
  image: {
    borderRadius: 24,
  },
  decorations: [
    { kind: 'numberBadge', position: 'br', size: 96 },
    // Logo en esquina inferior izquierda (look editorial Pop)
    { kind: 'logoCorner', position: 'bl', maxWidth: 80, opacity: 0.85 },
  ],
  padding: 64,
  radius: 24,
  titleAlign: 'left',
}

// ─── 6. CORPORATIVO SUAVE ──────────────────────────────────────────────

const corporativoSuave: SlideTheme = {
  id: 'corporativo_suave',
  label: 'Corporativo Suave',
  description: 'Editorial limpio — texto gigante de fondo + barras laterales',
  vibe: 'corporate',
  applyBrand(primary, secondary) {
    // Background blanco limpio. Acento = secundario azul-grisáceo suave.
    // Si el secundario del usuario es muy saturado, lo desaturamos un
    // poco para que mantenga el feeling corporate-soft.
    const bg = '#FFFFFF'
    return {
      background: bg,
      surface: '#F5F7F8',
      text: '#1A2128',
      textMuted: 'rgba(26,33,40,0.60)',
      accent: primary,
      accent2: secondary,
      isDark: false,
    }
  },
  typography: {
    titleScale: 1.3,
    titleWeight: 800,
    titleTransform: 'none',
    titleStyle: 'normal',
    subtitleScale: 0.8,
    subtitleWeight: 700,
    subtitleTransform: 'uppercase',
    subtitleTracking: '0.18em',
    bodyScale: 1.0,
    titleFontFamily: 'Inter',
  },
  image: {
    borderRadius: 12,
  },
  decorations: [
    { kind: 'giantBgText', opacity: 0.08, weight: 900 },
    { kind: 'sideBar', side: 'left', widthPct: 8, verticalText: 'PORTFOLIO' },
    { kind: 'footerBar', height: 64, lineColor: 'accent' },
  ],
  padding: 80,
  radius: 12,
  titleAlign: 'left',
}

// ─── Index ─────────────────────────────────────────────────────────────

export const ALL_THEMES: SlideTheme[] = [
  eleganteCalido,
  darkLuxury,
  naturalSereno,
  minimalEthereal,
  boldPop,
  corporativoSuave,
]

export const THEMES_BY_ID: Record<string, SlideTheme> = Object.fromEntries(
  ALL_THEMES.map((t) => [t.id, t])
)

/** Tema por defecto cuando el usuario no ha elegido aún. */
export const DEFAULT_THEME_ID = 'natural_sereno'

// Aliasing para uso interno — los .ts importan estos
export {
  eleganteCalido,
  darkLuxury,
  naturalSereno,
  minimalEthereal,
  boldPop,
  corporativoSuave,
}

// Re-export para que el resto del código no necesite saber de shade()
export { shade }
