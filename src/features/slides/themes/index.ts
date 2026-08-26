/**
 * Sistema de temas visuales — barrel + helpers públicos.
 *
 * Uso típico:
 *   import { getResolvedTheme, ALL_THEMES, type ThemeId } from
 *     '@/features/slides/themes'
 *
 *   const theme = getResolvedTheme('elegante_calido', '#2A5757', '#F5E0D0')
 *   // theme.colors.background → '#F5E0D0'
 *   // theme.colors.text → '#1A1A1A'
 *   // theme.typography.titleScale → 1.4
 *   // theme.decorations → [...]
 */

export type {
  ThemeId,
  SlideTheme,
  ThemeColors,
  ThemeTypography,
  ThemeImage,
  Decoration,
} from './types'

export {
  ALL_THEMES,
  THEMES_BY_ID,
  DEFAULT_THEME_ID,
} from './definitions'

export {
  hexToRgb,
  luminance,
  isDark,
  contrastText,
  mutedText,
  mix,
  shade,
  rgba,
} from './colorUtils'

import type { SlideTheme, ThemeColors, ThemeId } from './types'
import { THEMES_BY_ID, DEFAULT_THEME_ID, ALL_THEMES } from './definitions'

/**
 * Tema RESUELTO — incluye colores ya aplicados al brand del usuario.
 * Es lo que el renderer consume.
 */
export interface ResolvedTheme {
  base: SlideTheme
  colors: ThemeColors
}

/**
 * Devuelve el tema resuelto con los colores del usuario aplicados.
 * Si el `themeId` no existe, cae al default. Si los colores no son hex
 * válidos, asume defaults seguros (granate Emprendimiento Salvaje + crema).
 */
export function getResolvedTheme(
  themeId: ThemeId | string | null | undefined,
  brandPrimary: string | null | undefined,
  brandSecondary: string | null | undefined
): ResolvedTheme {
  const id = (themeId && THEMES_BY_ID[themeId]) ? themeId : DEFAULT_THEME_ID
  const base = THEMES_BY_ID[id] ?? THEMES_BY_ID[DEFAULT_THEME_ID]
  const primary = isValidHex(brandPrimary) ? brandPrimary! : '#2A5757'
  const secondary = isValidHex(brandSecondary) ? brandSecondary! : '#F1E8DC'
  const colors = base.applyBrand(primary, secondary)
  return { base, colors }
}

/** Validación rápida de hex. */
function isValidHex(s: string | null | undefined): boolean {
  if (!s) return false
  return /^#[0-9A-Fa-f]{3}$|^#[0-9A-Fa-f]{6}$/.test(s.trim())
}

/**
 * Lista todos los temas con su versión resuelta para los colores dados —
 * útil para el grid del selector de temas (cada card preview el tema con
 * los colores reales del usuario).
 */
export function getAllResolvedThemes(
  brandPrimary: string,
  brandSecondary: string
): ResolvedTheme[] {
  return ALL_THEMES.map((base) => ({
    base,
    colors: base.applyBrand(brandPrimary, brandSecondary),
  }))
}
