// Resuelve spacing/border/shadow leyendo:
//   1. style.padding/margin/border/shadow (preferido)
//   2. fallbacks legacy: padding_y/padding_x, margin_top/margin_bottom
//   3. Si device='mobile' y existe style.mobile, sus overrides ganan.
//
// Esto permite tener una landing con valores desktop por defecto y overrides
// móviles independientes (más pequeño, menos padding, etc.) que se aplican
// cuando se previsualiza en móvil o cuando el visitor accede desde un
// dispositivo móvil real (PagePublic detecta viewport y pasa device='mobile').

import type {
  Spacing,
  ElementStyle,
  SectionStyle,
  RowStyle,
  ColumnStyle,
  MobileOverride,
} from './schema'

const SHADOW_MAP: Record<string, string> = {
  none: 'none',
  sm: '0 1px 2px rgba(0,0,0,0.05)',
  md: '0 4px 8px rgba(0,0,0,0.08)',
  lg: '0 12px 24px rgba(0,0,0,0.12)',
  xl: '0 24px 48px rgba(0,0,0,0.16)',
}

export type Device = 'desktop' | 'mobile'

function px(v: string | undefined): string | undefined {
  if (v === undefined || v === null || v === '') return undefined
  return `${v}px`
}

function applyMobile<T extends { mobile?: MobileOverride }>(
  base: { padding?: Spacing; padding_y?: string; padding_x?: string; margin?: Spacing; margin_top?: string; margin_bottom?: string } | undefined,
  source: T | undefined,
  device: Device
): { padding?: Spacing; padding_y?: string; padding_x?: string; margin?: Spacing; margin_top?: string; margin_bottom?: string } {
  if (!base) base = {}
  if (device !== 'mobile' || !source?.mobile) return base
  const m = source.mobile
  return {
    ...base,
    padding: m.padding ?? base.padding,
    margin: m.margin ?? base.margin,
  }
}

export function resolvePadding(
  s: { padding?: Spacing; padding_y?: string; padding_x?: string; mobile?: MobileOverride } | undefined,
  device: Device = 'desktop'
): React.CSSProperties {
  if (!s) return {}
  const merged = applyMobile(s, s, device)
  const p = merged.padding
  return {
    paddingTop: px(p?.top ?? merged.padding_y),
    paddingRight: px(p?.right ?? merged.padding_x),
    paddingBottom: px(p?.bottom ?? merged.padding_y),
    paddingLeft: px(p?.left ?? merged.padding_x),
  }
}

export function resolveMargin(
  s: { margin?: Spacing; margin_top?: string; margin_bottom?: string; mobile?: MobileOverride } | undefined,
  device: Device = 'desktop'
): React.CSSProperties {
  if (!s) return {}
  const merged = applyMobile(s, s, device)
  const m = merged.margin
  return {
    marginTop: px(m?.top ?? merged.margin_top),
    marginRight: px(m?.right),
    marginBottom: px(m?.bottom ?? merged.margin_bottom),
    marginLeft: px(m?.left),
  }
}

export function resolveBorder(s: ElementStyle | SectionStyle | undefined): React.CSSProperties {
  if (!s || !s.border_kind || s.border_kind === 'none') return {}
  const w = s.border_width ? `${s.border_width}px` : '1px'
  const c = s.border_color || '#D9CFBF'
  const decl = `${w} solid ${c}`
  const out: React.CSSProperties = {}
  if (s.border_kind === 'all') out.border = decl
  if (s.border_kind === 'top') out.borderTop = decl
  if (s.border_kind === 'bottom') out.borderBottom = decl
  if (s.border_radius) out.borderRadius = `${s.border_radius}px`
  return out
}

export function resolveShadow(s: ElementStyle | SectionStyle | undefined): React.CSSProperties {
  if (!s || !s.shadow || s.shadow === 'none') return {}
  return { boxShadow: SHADOW_MAP[s.shadow] ?? 'none' }
}

export function resolveColumnPadding(s: ColumnStyle | undefined): React.CSSProperties {
  if (!s?.padding) return {}
  return resolvePadding({ padding: s.padding })
}

export function resolveRowSpacing(s: RowStyle | undefined, device: Device = 'desktop'): React.CSSProperties {
  if (!s) return {}
  return { ...resolvePadding(s, device), ...resolveMargin(s, device) }
}

/** Devuelve la alineación de texto efectiva para un elemento + device. */
export function resolveAlign(s: ElementStyle | undefined, device: Device = 'desktop'): 'left' | 'center' | 'right' | undefined {
  if (!s) return undefined
  if (device === 'mobile' && s.mobile?.align) return s.mobile.align
  return s.align
}

/** Devuelve el font_size efectivo (en px). */
export function resolveFontSize(s: ElementStyle | undefined, device: Device = 'desktop', fallbackPx?: string): string | undefined {
  if (!s) return fallbackPx
  if (device === 'mobile' && s.mobile?.font_size) return `${s.mobile.font_size}px`
  if (s.font_size) return `${s.font_size}px`
  return fallbackPx
}

/** width % aplicado a imagen / botón. */
export function resolveWidthPct(s: ElementStyle | undefined, device: Device = 'desktop'): number | undefined {
  if (!s) return undefined
  if (device === 'mobile' && s.mobile?.width_pct !== undefined) return s.mobile.width_pct
  return s.width_pct
}

export function elementWrapStyle(s: ElementStyle | undefined, device: Device = 'desktop'): React.CSSProperties {
  return {
    ...resolvePadding(s, device),
    ...resolveMargin(s, device),
    ...resolveBorder(s),
    ...resolveShadow(s),
    background: s?.bg_color || undefined,
  }
}

/**
 * Resuelve el padding de una sección con auto-defaults inteligentes para móvil.
 * Si el usuario no ha definido override móvil, en device='mobile' reduce el
 * padding vertical un ~45% y el horizontal a 16px.
 */
export function resolveSectionPadding(style: SectionStyle | undefined, device: Device): React.CSSProperties {
  if (!style) return device === 'mobile'
    ? { paddingTop: '36px', paddingBottom: '36px', paddingLeft: '16px', paddingRight: '16px' }
    : { paddingTop: '64px', paddingBottom: '64px', paddingLeft: '24px', paddingRight: '24px' }

  // Override móvil explícito gana
  if (device === 'mobile' && style.mobile?.padding) {
    return resolvePadding({ padding: style.mobile.padding })
  }

  // Padding 4 lados explícito
  if (style.padding) {
    if (device === 'mobile') {
      // Auto-reducir vertical y horizontal
      const top = style.padding.top ? Math.max(24, Math.round(Number(style.padding.top) * 0.55)).toString() : '36'
      const bottom = style.padding.bottom ? Math.max(24, Math.round(Number(style.padding.bottom) * 0.55)).toString() : '36'
      const left = style.padding.left ? Math.max(12, Math.round(Number(style.padding.left) * 0.5)).toString() : '16'
      const right = style.padding.right ? Math.max(12, Math.round(Number(style.padding.right) * 0.5)).toString() : '16'
      return resolvePadding({ padding: { top, bottom, left, right } })
    }
    return resolvePadding({ padding: style.padding })
  }

  // Legacy padding_y / padding_x (con default 64/24)
  const padY = style.padding_y ?? '64'
  const padX = style.padding_x ?? '24'
  if (device === 'mobile') {
    const halfY = Math.max(24, Math.round(Number(padY) * 0.55))
    return {
      paddingTop: `${halfY}px`,
      paddingBottom: `${halfY}px`,
      paddingLeft: '16px',
      paddingRight: '16px',
    }
  }
  return {
    paddingTop: `${padY}px`,
    paddingBottom: `${padY}px`,
    paddingLeft: `${padX}px`,
    paddingRight: `${padX}px`,
  }
}

/** Aplica reglas de visibility a partir de viewport. */
export function isHidden(
  s: { hide_desktop?: boolean; hide_mobile?: boolean; mobile?: MobileOverride } | undefined,
  device: Device
): boolean {
  if (!s) return false
  if (device === 'mobile' && s.mobile?.hidden) return true
  if (device === 'desktop') return !!s.hide_desktop
  return !!s.hide_mobile
}

/**
 * Heurística para auto-adaptar la página completa a móvil:
 *   - Reduce padding_y de secciones a la mitad
 *   - Centra alineación de texto
 *   - Hace imágenes y botones full-width
 *   - Sugiere tamaños de fuente menores en headings
 *   - Las columnas se apilan (mobile_width = 12)
 *
 * Mutación inmutable; devuelve una nueva Page.
 */
export function adaptPageToMobile<T>(page: T): T {
  function visit(node: unknown): unknown {
    if (Array.isArray(node)) return node.map(visit)
    if (!node || typeof node !== 'object') return node
    const n = node as Record<string, unknown>

    if (n.type === 'section' && n.style && typeof n.style === 'object') {
      const s = n.style as SectionStyle
      const padY = s.padding_y ?? s.padding?.top
      const halfPadY = padY ? Math.max(24, Math.round(Number(padY) * 0.55)).toString() : '40'
      n.style = {
        ...s,
        mobile: {
          ...(s.mobile ?? {}),
          padding: {
            top: halfPadY,
            right: '16',
            bottom: halfPadY,
            left: '16',
          },
        },
      }
    }
    if (n.type === 'column' && n.style && typeof n.style === 'object') {
      // En móvil cada columna ocupa todo el ancho
      n.style = { ...(n.style as ColumnStyle), mobile_width: 12 }
    }
    if (n.type && ['heading', 'paragraph', 'button', 'image', 'icon'].includes(n.type as string)) {
      const s = (n.style ?? {}) as ElementStyle
      const isHeading = n.type === 'heading'
      const data = (n.data ?? {}) as { level?: 'h1' | 'h2' | 'h3' | 'h4' }
      const mobileFontSize =
        isHeading
          ? (data.level === 'h1' ? '32' : data.level === 'h2' ? '26' : data.level === 'h3' ? '22' : '18')
          : n.type === 'paragraph' ? '15' : undefined
      n.style = {
        ...s,
        mobile: {
          ...(s.mobile ?? {}),
          font_size: mobileFontSize,
          align: isHeading ? 'center' : s.align ?? 'left',
          width_pct: n.type === 'image' || n.type === 'button' ? 100 : undefined,
          padding: { top: '8', right: '0', bottom: '8', left: '0' },
        },
      }
    }
    // Recurse children
    for (const k of Object.keys(n)) {
      n[k] = visit(n[k])
    }
    return n
  }
  return visit(JSON.parse(JSON.stringify(page))) as T
}
