/**
 * Utilidades de color usadas por las recetas de los temas.
 * Pura matemática — sin dependencias externas.
 */

/** Convierte hex (#RRGGBB) a {r, g, b} 0-255. */
export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const m = hex.replace('#', '').match(/^([\da-f]{6})$/i) || hex.replace('#', '').match(/^([\da-f]{3})$/i)
  if (!m) return { r: 0, g: 0, b: 0 }
  let raw = m[1]
  if (raw.length === 3) raw = raw.split('').map((c) => c + c).join('')
  return {
    r: parseInt(raw.slice(0, 2), 16),
    g: parseInt(raw.slice(2, 4), 16),
    b: parseInt(raw.slice(4, 6), 16),
  }
}

/** Luminancia relativa (WCAG 2.1) — 0 = negro, 1 = blanco. */
export function luminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex)
  const [R, G, B] = [r, g, b].map((c) => {
    const ch = c / 255
    return ch <= 0.03928 ? ch / 12.92 : Math.pow((ch + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * R + 0.7152 * G + 0.0722 * B
}

/** True si el color es percibido como oscuro (luminancia < 0.5). */
export function isDark(hex: string): boolean {
  return luminance(hex) < 0.5
}

/**
 * Devuelve un color de TEXTO con contraste sobre el fondo dado.
 * Usa una paleta cálida (no blanco/negro puros) para look más editorial.
 */
export function contrastText(bg: string): string {
  return isDark(bg) ? '#FAFAF5' : '#1A1A1A'
}

/** Versión más suave del texto contrastado (para subtítulos, captions). */
export function mutedText(bg: string): string {
  return isDark(bg) ? 'rgba(250,250,245,0.75)' : 'rgba(26,26,26,0.65)'
}

/**
 * Mezcla dos colores en proporción 0..1 (0 = a, 1 = b).
 * Útil para crear surfaces ligeramente distintas al background.
 */
export function mix(a: string, b: string, t: number): string {
  const ca = hexToRgb(a)
  const cb = hexToRgb(b)
  const r = Math.round(ca.r + (cb.r - ca.r) * t)
  const g = Math.round(ca.g + (cb.g - ca.g) * t)
  const bl = Math.round(ca.b + (cb.b - ca.b) * t)
  return `#${[r, g, bl].map((c) => c.toString(16).padStart(2, '0')).join('').toUpperCase()}`
}

/** Aclara o oscurece un color hex en un porcentaje (-1..1). */
export function shade(hex: string, amount: number): string {
  const { r, g, b } = hexToRgb(hex)
  const f = (c: number) =>
    Math.max(0, Math.min(255, Math.round(c + (amount > 0 ? (255 - c) : c) * amount)))
  return `#${[f(r), f(g), f(b)].map((c) => c.toString(16).padStart(2, '0')).join('').toUpperCase()}`
}

/** Aplica opacidad RGB → string `rgba()`. */
export function rgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}
