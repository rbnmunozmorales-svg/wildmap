// Generador de logos SVG programáticos — sin IA generativa.
//
// Razones para no usar IA:
//   · Los modelos de imagen (Gemini, DALL-E, Flux) no son buenos en
//     tipografía limpia: producen letras deformadas o "garabatos" tipo
//     escritura cursiva ilegible.
//   · Un SVG estático garantiza nitidez infinita, peso < 1 KB y control
//     total sobre tipografía, color y composición.
//   · Es exactamente como Canva genera sus plantillas tipográficas: capas
//     vectoriales con texto + formas simples.
//
// IMPORTANTE: este módulo NO tiene 'use server' porque solo manipula strings.
// Se usa libremente en client components.

export interface LogoVariantInput {
  productName: string
  primaryColor: string
  secondaryColor?: string
  /** Tagline opcional generado con IA. Si no se pasa, no se renderiza. */
  tagline?: string
}

export type LogoVariantKey = 'wordmark' | 'initial-italic' | 'monogram-circle'

export interface LogoVariant {
  key: LogoVariantKey
  label: string
  svg: string
}

// ─── Utils ──────────────────────────────────────────────────────────────────

const STOPWORDS = /^(de|la|el|los|las|en|y|the|of|and|del|para|por|con)$/i

function cleanWords(name: string): string[] {
  return name
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0)
}

/** Iniciales de 1 a 3 letras a partir del nombre. */
export function extractInitials(name: string): string {
  const all = cleanWords(name)
  const significant = all.filter((w) => !STOPWORDS.test(w))
  const words = significant.length > 0 ? significant : all
  if (words.length === 0) return name.slice(0, 2).toUpperCase()
  if (words.length === 1) {
    const w = words[0]
    return (w.length <= 4 ? w.slice(0, 1) : w.slice(0, 2)).toUpperCase()
  }
  return words.slice(0, 3).map((w) => w[0]).join('').toUpperCase()
}

export function firstLetter(name: string): string {
  const cleaned = cleanWords(name).filter((w) => !STOPWORDS.test(w))
  const w = (cleaned[0] ?? name).trim()
  return (w[0] ?? 'A').toUpperCase()
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

// ─── Variantes ──────────────────────────────────────────────────────────────

/**
 * Variante 1 — Wordmark limpio (estilo "JEWELRY · YOUR SLOGAN", "fifty.").
 * Texto principal en mayúsculas con tracking generoso. Tagline opcional.
 */
export function buildWordmark(input: LogoVariantInput): string {
  const name = escapeXml(input.productName.trim().toUpperCase())
  const tagline = input.tagline ? escapeXml(input.tagline.trim().toUpperCase()) : ''
  const color = input.primaryColor

  // Si el nombre es largo, reducimos font-size dinámicamente para que quepa.
  const len = input.productName.trim().length
  const fontSize = len <= 6 ? 56 : len <= 10 ? 48 : len <= 14 ? 38 : 30
  const tracking = len <= 6 ? 10 : len <= 10 ? 8 : 5

  const tagText = tagline
    ? `<text x="50%" y="68%" font-family="Arial, Helvetica, sans-serif" font-size="11"
        fill="${color}" text-anchor="middle" letter-spacing="4"
        opacity="0.7">${tagline}</text>`
    : ''

  return `<svg viewBox="0 0 400 200" xmlns="http://www.w3.org/2000/svg">
  <rect width="400" height="200" fill="white"/>
  <text x="50%" y="${tagline ? '50%' : '55%'}" font-family="Georgia, serif" font-size="${fontSize}"
    fill="${color}" text-anchor="middle" font-weight="300"
    letter-spacing="${tracking}" dominant-baseline="middle">${name}</text>
  ${tagText}
</svg>`
}

/**
 * Variante 2 — Inicial estilizada con nombre debajo (estilo "Adora",
 * "Borcelle"). Inicial italic en serif clásico, nombre completo
 * en sans-serif tracking abierto.
 */
export function buildInitialItalic(input: LogoVariantInput): string {
  const initial = escapeXml(firstLetter(input.productName))
  const fullName = escapeXml(input.productName.trim().toUpperCase())
  const color = input.primaryColor

  // Adapta tracking al largo
  const trackingName = fullName.length > 14 ? 4 : fullName.length > 10 ? 5 : 6
  const fontSizeName = fullName.length > 16 ? 11 : fullName.length > 12 ? 12 : 13

  return `<svg viewBox="0 0 400 200" xmlns="http://www.w3.org/2000/svg">
  <rect width="400" height="200" fill="white"/>
  <text x="50%" y="55%" font-family="Didot, 'Bodoni 72', Georgia, serif" font-size="84"
    fill="${color}" text-anchor="middle" font-style="italic"
    font-weight="bold" dominant-baseline="middle">${initial}</text>
  <text x="50%" y="84%" font-family="Arial, Helvetica, sans-serif" font-size="${fontSizeName}"
    fill="${color}" text-anchor="middle" letter-spacing="${trackingName}"
    opacity="0.85">${fullName}</text>
</svg>`
}

/**
 * Variante 3 — Monograma circular (estilo "Claudia Dubois", "Alex + V").
 * Círculo fino + iniciales + nombre debajo del círculo.
 */
export function buildMonogramCircle(input: LogoVariantInput): string {
  const initials = escapeXml(extractInitials(input.productName))
  const fullName = escapeXml(input.productName.trim().toUpperCase())
  const color = input.primaryColor

  const fontSizeInit = initials.length === 1 ? 78 : initials.length === 2 ? 64 : 50
  const fontSizeName = fullName.length > 14 ? 10 : 11
  const trackingName = fullName.length > 14 ? 3 : 5

  return `<svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg">
  <rect width="300" height="300" fill="white"/>
  <circle cx="150" cy="140" r="115" fill="none"
    stroke="${color}" stroke-width="1.5" opacity="0.4"/>
  <text x="50%" y="48%" font-family="Georgia, 'Times New Roman', serif" font-size="${fontSizeInit}"
    fill="${color}" text-anchor="middle" dominant-baseline="middle"
    font-weight="400">${initials}</text>
  <text x="50%" y="92%" font-family="Arial, Helvetica, sans-serif" font-size="${fontSizeName}"
    fill="${color}" text-anchor="middle" letter-spacing="${trackingName}">${fullName}</text>
</svg>`
}

// ─── API pública ────────────────────────────────────────────────────────────

/** Genera las 3 variantes con el nombre + color elegidos. */
export function buildLogoVariants(input: LogoVariantInput): LogoVariant[] {
  return [
    { key: 'wordmark', label: 'Wordmark', svg: buildWordmark(input) },
    { key: 'initial-italic', label: 'Inicial cursiva', svg: buildInitialItalic(input) },
    { key: 'monogram-circle', label: 'Monograma circular', svg: buildMonogramCircle(input) },
  ]
}

/** SVG → data URL listo para usar en `<img src=...>`. */
export function svgToDataUrl(svg: string): string {
  // encodeURIComponent es más permisivo y rápido que btoa para UTF-8 con
  // acentos. Dejamos los caracteres seguros sin codificar para mejor lectura.
  const encoded = encodeURIComponent(svg)
    .replace(/'/g, '%27')
    .replace(/"/g, '%22')
  return `data:image/svg+xml;charset=UTF-8,${encoded}`
}
