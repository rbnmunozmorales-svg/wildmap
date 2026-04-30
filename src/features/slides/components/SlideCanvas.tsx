'use client'

import type { Slide, SlideTemplate } from '../types'
import { TEMPLATES, imageTransformStyle } from '../types'
import { ImageEditor, type ImageTransform } from './ImageEditor'
import { getResolvedTheme, type ThemeId, type ResolvedTheme } from '../themes'
import { ThemeDecorations } from './themes/ThemeDecorations'
import { ImagePlaceholder } from './themes/ImagePlaceholder'

interface Props {
  slide: Slide
  template: SlideTemplate
  brandAccent: string
  className?: string
  /** @deprecated — el canvas escala automáticamente al contenedor. */
  scale?: 'mini' | 'full'
  editableImage?: boolean
  onImageTransformChange?: (next: ImageTransform) => void
  /**
   * V6 (2026-04-30) — id del nuevo sistema de temas. Cuando está
   * presente, el canvas aplica colores/tipografía/decoraciones del
   * tema resuelto en LUGAR del template legacy. Si es null/undefined
   * el comportamiento es idéntico al pre-V6 (compat 100% con decks
   * existentes).
   */
  themeId?: ThemeId | null
  /** Color secundario de marca — necesario para resolver el tema. */
  brandSecondary?: string | null
  /** Total de slides en el deck — usado por footer/numberBadge. */
  slideTotal?: number
  /** Logo del usuario para decoración 'logoCorner'. */
  logoUrl?: string | null
}

const CANVAS_W = 1280
const CANVAS_H = 720

/**
 * V5 (2026-04-30): jerarquía tipográfica rica.
 *
 * Antes el canvas extraía título + cuerpo como TEXTO PLANO, perdiendo
 * todos los `<strong>`, listas `<ul><li>`, citas, etc. Ahora renderiza
 * el HTML directamente con CSS que aplica:
 *   - Subtítulo (h3 / .subtitle)  → MAYÚSCULAS, tracking 0.18em, accent
 *   - Título    (h1, h2)          → 48-72px, bold, color tema, 1.05 lh
 *   - Cuerpo    (p)               → 22px, color body, margin-top 16px
 *   - Listas    (ul, ol)          → bullets accent, margin 12px entre items
 *   - Strong                       → accent + bold
 *   - Em                           → italic + accent
 *   - Blockquote                  → 36px, italic, padding-left con borde
 *
 * Plus 4 layouts nuevos (V5): quote, compare, question, module_intro.
 *
 * COLORES: TODO se basa en `accent` (brand primario del usuario) +
 * `theme.title/body/background` (tema visual). Nada hardcoded.
 */
export function SlideCanvas({
  slide,
  template,
  brandAccent,
  className = '',
  editableImage = false,
  onImageTransformChange,
  themeId,
  brandSecondary,
  slideTotal,
  logoUrl,
}: Props) {
  const tplMeta = TEMPLATES.find((t) => t.key === template) ?? TEMPLATES[0]
  const legacyTheme = tplMeta.theme
  const layout = slide.layout ?? 'text_only'

  // V6: si hay themeId resolvemos el tema con los colores del usuario.
  // Si no, usamos el tema legacy (5 templates antiguos) — comportamiento
  // idéntico a pre-V6 para slides existentes sin theme_id.
  const resolved: ResolvedTheme | null = themeId
    ? getResolvedTheme(themeId, brandAccent, brandSecondary ?? brandAccent)
    : null

  // Colores efectivos — del tema V6 si presente, sino del template legacy.
  const themeColors = resolved
    ? {
        background: resolved.colors.background,
        title: resolved.colors.text,
        body: resolved.colors.text,
        bodyMuted: resolved.colors.textMuted,
        accent: resolved.colors.accent,
      }
    : {
        background: legacyTheme.background,
        title: legacyTheme.title,
        body: legacyTheme.body,
        bodyMuted: legacyTheme.body,
        accent: brandAccent || legacyTheme.accent,
      }
  const accent = themeColors.accent

  // Para retrocompatibilidad mantenemos `theme` con la misma forma que
  // antes — los layouts existentes lo siguen leyendo. Ahora viene del
  // tema V6 cuando aplica.
  const theme = {
    background: themeColors.background,
    title: themeColors.title,
    body: themeColors.body,
    accent: themeColors.accent,
  }

  const baseStyle: React.CSSProperties = {
    background:
      layout === 'image_full_overlay' && slide.image_url
        ? '#000'
        : themeColors.background,
    color: themeColors.body,
    // Aplicar fontFamily del tema si lo especifica (afecta a todo el slide
    // por herencia salvo que un layout lo sobrescriba en su título).
    fontFamily: 'inherit',
  }

  // Generamos un id único de scope CSS para el título tematizado.
  // Si el tema especifica titleFontFamily, lo cargamos vía Google Fonts
  // y lo aplicamos a TODOS los <h2> de este slide vía un <style> scoped.
  const themedScopeId = resolved
    ? `theme-${resolved.base.id}-${slide.id?.slice(0, 6) ?? 'x'}`
    : null
  const titleFont = resolved?.base.typography.titleFontFamily
  const titleWeight = resolved?.base.typography.titleWeight
  const titleStyleProp = resolved?.base.typography.titleStyle
  const titleTransform = resolved?.base.typography.titleTransform
  const fontHref = titleFont
    ? `https://fonts.googleapis.com/css2?family=${titleFont.replace(/ /g, '+')}:wght@400;500;600;700;800;900&display=swap`
    : null

  return (
    <div
      className={`relative w-full overflow-hidden ${className} ${themedScopeId ?? ''}`}
      style={{
        ...baseStyle,
        paddingBottom: '56.25%',
        containerType: 'inline-size',
      }}
    >
      {/* Carga de Google Font si el tema lo especifica, + override CSS
          para títulos. Usamos !important para ganar a los inline styles
          de los layouts existentes. La fontFamily/peso/transform se
          aplican a todos los h1/h2 del slide. */}
      {fontHref && (
        // eslint-disable-next-line @next/next/no-css-tags
        <link rel="stylesheet" href={fontHref} />
      )}
      {resolved && themedScopeId && (
        <style>{`
          .${themedScopeId} h1,
          .${themedScopeId} h2 {
            ${titleFont ? `font-family: '${titleFont}', serif !important;` : ''}
            ${titleWeight ? `font-weight: ${titleWeight} !important;` : ''}
            ${titleStyleProp ? `font-style: ${titleStyleProp} !important;` : ''}
            ${titleTransform ? `text-transform: ${titleTransform} !important;` : ''}
          }
        `}</style>
      )}
      <div className="absolute inset-0">
        <div
          style={{
            width: CANVAS_W,
            height: CANVAS_H,
            transformOrigin: 'top left',
            transform: `scale(calc(100cqw / ${CANVAS_W}px))`,
          }}
        >
          {layout === 'image_full_overlay' && (
            <ImageFullOverlay
              slide={slide}
              theme={theme}
              accent={accent}
              editable={editableImage}
              onCommit={onImageTransformChange}
              resolved={resolved}
            />
          )}
          {layout === 'hero_image_side' && (
            <HeroImageSide
              slide={slide}
              theme={theme}
              accent={accent}
              editable={editableImage}
              onCommit={onImageTransformChange}
              resolved={resolved}
            />
          )}
          {layout === 'image_inline' && (
            <ImageInline
              slide={slide}
              theme={theme}
              accent={accent}
              editable={editableImage}
              onCommit={onImageTransformChange}
              resolved={resolved}
            />
          )}
          {layout === 'data_metrics' && (
            <DataMetrics slide={slide} theme={theme} accent={accent} resolved={resolved} />
          )}
          {layout === 'text_only' && (
            <TextOnly slide={slide} theme={theme} accent={accent} resolved={resolved} />
          )}
          {layout === 'quote' && (
            <QuoteLayout slide={slide} theme={theme} accent={accent} resolved={resolved} />
          )}
          {layout === 'compare' && (
            <CompareLayout slide={slide} theme={theme} accent={accent} resolved={resolved} />
          )}
          {layout === 'question' && (
            <QuestionLayout slide={slide} theme={theme} accent={accent} resolved={resolved} />
          )}
          {layout === 'module_intro' && (
            <ModuleIntroLayout slide={slide} theme={theme} accent={accent} resolved={resolved} />
          )}

          {/* Decoraciones del tema V6 — overlay con asterisco, arco,
              vertical text, giant bg text, sidebar, footer bar, etc.
              Solo se renderiza si hay themeId; los slides legacy NO
              ven decoraciones (compat). */}
          {resolved && (
            <ThemeDecorations
              theme={resolved}
              slidePosition={slide.position}
              slideTotal={slideTotal}
              slideTitle={slide.audience_text?.replace(/<[^>]+>/g, ' ').trim().slice(0, 80)}
              logoUrl={logoUrl}
            />
          )}

          {/* Barra accent inferior (común a slides legacy). En V6
              sustituimos por la `accentLine` decoración del tema; si el
              tema no la pide, no se dibuja. */}
          {!resolved && (
            <div
              className="absolute bottom-0 left-0 right-0"
              style={{ height: 6, background: accent, zIndex: 5 }}
            />
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Render rico de HTML ────────────────────────────────────────────────────

interface LayoutProps {
  slide: Slide
  theme: { background: string; title: string; body: string; accent: string }
  accent: string
  editable?: boolean
  onCommit?: (next: ImageTransform) => void
  /** V6 — tema resuelto (paso 4/6). Si está, los layouts aplican
   *  multiplicadores tipográficos, borderRadius y filter de imagen,
   *  y tweaks específicos por tema (Bold Pop uppercase, etc.). */
  resolved?: ResolvedTheme | null
}

/** Multiplica un tamaño base por la escala del título del tema. */
function ts(base: number, resolved: ResolvedTheme | null | undefined): number {
  return Math.round(base * (resolved?.base.typography.titleScale ?? 1))
}

/** Multiplica un tamaño base por la escala del cuerpo del tema. */
function bs(base: number, resolved: ResolvedTheme | null | undefined): number {
  return Math.round(base * (resolved?.base.typography.bodyScale ?? 1))
}

/** Estilo de imagen del tema (borderRadius, filter) o vacío. */
function imageStyle(resolved: ResolvedTheme | null | undefined): React.CSSProperties {
  if (!resolved) return {}
  return {
    borderRadius: resolved.base.image.borderRadius || undefined,
    filter: resolved.base.image.filter || undefined,
  }
}

interface ParsedContent {
  /** El primer h1/h2 — título principal. */
  title: string
  /** Categoría/subtítulo (h3 o p.subtitle o p.meta) si lo hay. */
  subtitle: string
  /** Resto del HTML excluyendo title y subtitle. */
  bodyHtml: string
  /** Cita aislada si el contenido es predominantemente blockquote. */
  quote?: string
  /** Texto detrás de la cita (citado por). */
  quoteCite?: string
  /** Lista de items extraída para layouts especiales (compare). */
  listItems: string[]
}

/**
 * Parser del audience_text. Reconoce:
 *   - <h1>, <h2> → title
 *   - <h3> o <p class="subtitle"> o <p class="meta"> → subtitle
 *   - <blockquote> → quote (con cita opcional al final)
 *   - <ul>/<ol> → listItems extraídos
 *   - todo lo demás → bodyHtml
 */
function parseSlideContent(html: string): ParsedContent {
  if (!html) return { title: '', subtitle: '', bodyHtml: '', listItems: [] }

  let working = html

  // Extraer y QUITAR el título principal (h1/h2)
  let title = ''
  const titleMatch = working.match(/<(h1|h2)[^>]*>([\s\S]*?)<\/\1>/i)
  if (titleMatch) {
    title = stripTags(titleMatch[2])
    working = working.replace(titleMatch[0], '')
  }

  // Subtítulo: h3 o p con clase subtitle/meta o em corto al inicio
  let subtitle = ''
  const subMatch =
    working.match(/<h3[^>]*>([\s\S]*?)<\/h3>/i) ||
    working.match(/<p\s[^>]*class="(?:subtitle|meta|category)"[^>]*>([\s\S]*?)<\/p>/i)
  if (subMatch) {
    subtitle = stripTags(subMatch[1])
    working = working.replace(subMatch[0], '')
  }

  // Cita
  let quote: string | undefined
  let quoteCite: string | undefined
  const qMatch = working.match(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/i)
  if (qMatch) {
    const inner = qMatch[1]
    const citeMatch = inner.match(/<cite[^>]*>([\s\S]*?)<\/cite>/i)
    if (citeMatch) {
      quoteCite = stripTags(citeMatch[1])
      quote = stripTags(inner.replace(citeMatch[0], ''))
    } else {
      quote = stripTags(inner)
    }
    working = working.replace(qMatch[0], '')
  }

  // Items de lista (extraídos para layouts que los necesiten como cards)
  const listItems: string[] = []
  const liRe = /<li[^>]*>([\s\S]*?)<\/li>/gi
  let lim: RegExpExecArray | null
  while ((lim = liRe.exec(html)) !== null) {
    const t = stripTags(lim[1]).trim()
    if (t) listItems.push(t)
  }

  return {
    title,
    subtitle,
    bodyHtml: working.trim(),
    quote,
    quoteCite,
    listItems,
  }
}

/**
 * Container que renderiza HTML rico aplicando estilos de jerarquía
 * tipográfica via CSS-in-JS. Usa `dangerouslySetInnerHTML` — el HTML
 * viene de la IA o del editor in-place, ambos son trusted (no input
 * externo del usuario sin sanear).
 */
function RichHtml({
  html,
  bodyColor,
  accent,
  fontSize = 22,
}: {
  html: string
  bodyColor: string
  accent: string
  fontSize?: number
}) {
  if (!html.trim()) return null
  return (
    <div
      className="slide-rich-html"
      style={{
        color: bodyColor,
        fontSize,
        lineHeight: 1.55,
      }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

/** Estilos globales para el contenido HTML renderizado. Inyectados como
 *  <style> dentro del propio canvas — usa CSS variables para que cada
 *  slide use SU color accent. */
function RichHtmlStyles({ accent }: { accent: string }) {
  return (
    <style>{`
      .slide-rich-html { font-family: inherit; }
      .slide-rich-html p { margin: 0 0 12px 0; }
      .slide-rich-html p:last-child { margin-bottom: 0; }
      .slide-rich-html strong { color: ${accent}; font-weight: 800; }
      .slide-rich-html em { color: ${accent}; font-style: italic; }
      .slide-rich-html ul, .slide-rich-html ol {
        margin: 8px 0;
        padding-left: 24px;
        list-style: none;
      }
      .slide-rich-html ul li,
      .slide-rich-html ol li {
        position: relative;
        padding-left: 22px;
        margin-bottom: 12px;
        line-height: 1.5;
      }
      .slide-rich-html ul li::before {
        content: "";
        position: absolute;
        left: 0;
        top: 0.55em;
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: ${accent};
      }
      .slide-rich-html ol {
        counter-reset: item;
      }
      .slide-rich-html ol li::before {
        counter-increment: item;
        content: counter(item) ".";
        position: absolute;
        left: 0;
        top: 0;
        font-weight: 800;
        color: ${accent};
      }
    `}</style>
  )
}

function Subtitle({ text, color }: { text: string; color: string }) {
  if (!text) return null
  return (
    <p
      style={{
        fontSize: 14,
        fontWeight: 700,
        textTransform: 'uppercase',
        letterSpacing: '0.18em',
        color,
        margin: 0,
        lineHeight: 1.2,
      }}
    >
      {text}
    </p>
  )
}

function Title({
  text,
  color,
  size = 52,
  centered = false,
}: {
  text: string
  color: string
  size?: number
  centered?: boolean
}) {
  return (
    <h2
      style={{
        fontSize: size,
        fontWeight: 900,
        lineHeight: 1.05,
        color,
        margin: '12px 0 0 0',
        textAlign: centered ? 'center' : 'left',
      }}
    >
      {text}
    </h2>
  )
}

function AccentLine({ color, width = 80, mt = 18 }: { color: string; width?: number; mt?: number }) {
  return (
    <span
      style={{
        display: 'block',
        height: 3,
        width,
        background: color,
        marginTop: mt,
      }}
    />
  )
}

// ─── Layout: image_full_overlay ─────────────────────────────────────────────

function ImageLayer({
  slide,
  editable,
  onCommit,
  className,
  style,
}: {
  slide: Slide
  editable?: boolean
  onCommit?: (next: ImageTransform) => void
  className: string
  style?: React.CSSProperties
}) {
  if (!slide.image_url) return null
  if (editable) {
    const s = Math.max(1, Number(slide.image_scale ?? 1) || 1)
    const limit = Math.max(0, 50 * (s - 1))
    const x = clampNum(Number(slide.image_position_x ?? 0) || 0, -limit, limit)
    const y = clampNum(Number(slide.image_position_y ?? 0) || 0, -limit, limit)
    return (
      <ImageEditor
        src={slide.image_url}
        mode="fill"
        initial={{ scale: s, positionX: x, positionY: y }}
        onCommit={(t) => onCommit?.(t)}
      />
    )
  }
  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={slide.image_url}
      alt=""
      className={className}
      style={{ ...imageTransformStyle(slide), ...style }}
      loading="lazy"
    />
  )
}

function ImageFullOverlay({ slide, theme, accent, editable, onCommit, resolved }: LayoutProps) {
  const c = parseSlideContent(slide.audience_text)
  // Si hay imagen → overlay oscuro y texto blanco. Si NO hay imagen,
  // mostramos placeholder elegante con texto en color del tema (legible
  // sobre el fondo del tema, no blanco invisible sobre cremoso).
  const hasImage = !!slide.image_url
  const titleColor = hasImage ? '#FFFFFF' : theme.title
  const subtitleColor = hasImage ? 'rgba(255,255,255,0.85)' : accent
  const bodyColor = hasImage ? 'rgba(255,255,255,0.9)' : theme.body
  return (
    <>
      {hasImage ? (
        <>
          <ImageLayer
            slide={slide}
            editable={editable}
            onCommit={onCommit}
            className="absolute inset-0 h-full w-full object-cover"
            style={imageStyle(resolved)}
          />
          {!editable && (
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(0,0,0,0.30) 0%, rgba(0,0,0,0.65) 100%)',
              }}
            />
          )}
        </>
      ) : (
        <ImagePlaceholder resolved={resolved} />
      )}
      <RichHtmlStyles accent={accent} />
      <div
        className={`relative z-[1] flex h-full flex-col items-center justify-center px-[6%] text-center ${editable ? 'pointer-events-none opacity-0' : ''}`}
      >
        <Subtitle
          text={(c.subtitle || slide.function_label).toUpperCase()}
          color={subtitleColor}
        />
        <Title text={c.title || slide.function_label} color={titleColor} size={ts(56, resolved)} centered />
        {c.bodyHtml && (
          <div className="mt-4 max-w-[80%] text-center">
            <RichHtml
              html={c.bodyHtml}
              bodyColor={bodyColor}
              accent={accent}
              fontSize={20}
            />
          </div>
        )}
        <AccentLine color={accent} width={100} />
      </div>
    </>
  )
}

// ─── Layout: hero_image_side ────────────────────────────────────────────────

function HeroImageSide({ slide, theme, accent, editable, onCommit, resolved }: LayoutProps) {
  const c = parseSlideContent(slide.audience_text)
  return (
    <div className="flex h-full w-full overflow-hidden">
      <div
        className="flex h-full flex-col justify-center"
        style={{
          flex: '0 0 45%',
          width: '45%',
          padding: '56px 48px',
          background: theme.background,
        }}
      >
        <RichHtmlStyles accent={accent} />
        <Subtitle text={(c.subtitle || slide.function_label).toUpperCase()} color={accent} />
        <Title text={c.title || slide.function_label} color={theme.title} size={ts(44, resolved)} />
        {c.bodyHtml && (
          <div style={{ marginTop: 20 }}>
            <RichHtml html={c.bodyHtml} bodyColor={theme.body} accent={accent} fontSize={18} />
          </div>
        )}
        <AccentLine color={accent} width={64} />
      </div>
      <div
        className="relative h-full overflow-hidden"
        style={{
          flex: '0 0 55%',
          width: '55%',
          background: slide.image_url ? theme.background : '#E5E5E5',
        }}
      >
        {slide.image_url ? (
          <ImageLayer
            slide={slide}
            editable={editable}
            onCommit={onCommit}
            className="absolute inset-0 block h-full w-full object-cover"
            style={imageStyle(resolved)}
          />
        ) : (
          <ImagePlaceholder resolved={resolved} />
        )}
      </div>
    </div>
  )
}

// ─── Layout: image_inline ──────────────────────────────────────────────────

function ImageInline({ slide, theme, accent, editable, onCommit, resolved }: LayoutProps) {
  const c = parseSlideContent(slide.audience_text)
  return (
    <div className="flex h-full flex-col px-[5%] py-[5%]">
      <RichHtmlStyles accent={accent} />
      <Subtitle text={(c.subtitle || slide.function_label).toUpperCase()} color={accent} />
      <Title text={c.title || slide.function_label} color={theme.title} size={ts(42, resolved)} />
      {/* Si hay body, va arriba (texto descriptivo). La imagen ocupa
          el espacio inferior. Si NO hay imagen, mostramos placeholder
          elegante en lugar de un espacio vacío. */}
      {c.bodyHtml && (
        <div style={{ marginTop: 16 }}>
          <RichHtml html={c.bodyHtml} bodyColor={theme.body} accent={accent} fontSize={18} />
        </div>
      )}
      <div
        className="relative mt-4 flex-1 overflow-hidden"
        style={{ borderRadius: resolved?.base.image.borderRadius ?? 6 }}
      >
        {slide.image_url ? (
          <ImageLayer
            slide={slide}
            editable={editable}
            onCommit={onCommit}
            className="absolute inset-0 block h-full w-full object-cover"
            style={imageStyle(resolved)}
          />
        ) : (
          <ImagePlaceholder resolved={resolved} />
        )}
      </div>
    </div>
  )
}

// ─── Layout: data_metrics ───────────────────────────────────────────────────

function DataMetrics({ slide, theme, accent, resolved }: LayoutProps) {
  const c = parseSlideContent(slide.audience_text)
  const items = c.listItems.slice(0, 6)

  return (
    <div className="flex h-full flex-col px-[5%] py-[5%]">
      <RichHtmlStyles accent={accent} />
      <Subtitle text={(c.subtitle || slide.function_label).toUpperCase()} color={accent} />
      <Title text={c.title || slide.function_label} color={theme.title} size={ts(36, resolved)} />
      {items.length > 0 ? (
        <div
          className="mt-6 grid flex-1 gap-3"
          style={{
            gridTemplateColumns: `repeat(${Math.min(3, Math.max(2, items.length))}, 1fr)`,
          }}
        >
          {items.map((it, i) => (
            <div
              key={i}
              className="flex flex-col items-start justify-start rounded-md p-4"
              style={{
                background: `${accent}10`,
                border: `1px solid ${accent}30`,
              }}
            >
              <span style={{ fontSize: 56, fontWeight: 900, color: accent, lineHeight: 1 }}>
                {String(i + 1).padStart(2, '0')}
              </span>
              <span
                style={{
                  marginTop: 12,
                  fontSize: 15,
                  fontWeight: 600,
                  color: theme.body,
                  lineHeight: 1.4,
                }}
              >
                {it}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p style={{ marginTop: 16, fontSize: 18, fontStyle: 'italic', opacity: 0.7, color: theme.body }}>
          (Edita el slide para añadir items en lista)
        </p>
      )}
    </div>
  )
}

// ─── Layout: text_only ──────────────────────────────────────────────────────

function TextOnly({ slide, theme, accent, resolved }: LayoutProps) {
  const c = parseSlideContent(slide.audience_text)
  const isLargeTitle = !c.bodyHtml || stripTags(c.bodyHtml).length < 60
  // Bold Pop: alineación izquierda con título mucho más grande, ese es
  // su look editorial. Resto: centrado clásico.
  const isBoldPop = resolved?.base.id === 'bold_pop'
  return (
    <div
      className={`flex h-full flex-col justify-center px-[8%] ${
        isBoldPop ? 'items-start text-left' : 'items-center text-center'
      }`}
    >
      <RichHtmlStyles accent={accent} />
      <Subtitle text={(c.subtitle || slide.function_label).toUpperCase()} color={accent} />
      <Title
        text={c.title || slide.function_label}
        color={theme.title}
        size={ts(isLargeTitle ? 60 : 48, resolved)}
        centered={!isBoldPop}
      />
      {c.bodyHtml && (
        <div style={{ marginTop: 24, maxWidth: '80%' }}>
          <RichHtml html={c.bodyHtml} bodyColor={theme.body} accent={accent} fontSize={20} />
        </div>
      )}
      <AccentLine color={accent} width={80} />
    </div>
  )
}

// ─── Layout V5: quote ───────────────────────────────────────────────────────

function QuoteLayout({ slide, theme, accent, resolved }: LayoutProps) {
  const c = parseSlideContent(slide.audience_text)
  const text = c.quote || c.title || stripTags(slide.audience_text)
  return (
    <div
      className="relative flex h-full flex-col items-center justify-center px-[10%] text-center"
      style={{ background: `linear-gradient(135deg, ${theme.background} 0%, ${accent}08 100%)` }}
    >
      {/* Comilla decorativa grande */}
      <div
        aria-hidden
        style={{
          position: 'absolute',
          top: 60,
          left: '8%',
          fontSize: 200,
          fontFamily: 'Georgia, serif',
          fontWeight: 900,
          lineHeight: 0.8,
          color: accent,
          opacity: 0.18,
        }}
      >
        “
      </div>
      <blockquote
        style={{
          fontSize: ts(44, resolved),
          fontWeight: 700,
          fontStyle: 'italic',
          lineHeight: 1.25,
          color: theme.title,
          margin: 0,
          maxWidth: '90%',
          position: 'relative',
          zIndex: 1,
        }}
      >
        {text}
      </blockquote>
      {c.quoteCite && (
        <p
          style={{
            marginTop: 24,
            fontSize: 16,
            fontWeight: 700,
            color: accent,
            textTransform: 'uppercase',
            letterSpacing: '0.18em',
          }}
        >
          — {c.quoteCite}
        </p>
      )}
      <AccentLine color={accent} width={80} mt={28} />
    </div>
  )
}

// ─── Layout V5: compare ─────────────────────────────────────────────────────

function CompareLayout({ slide, theme, accent, resolved }: LayoutProps) {
  const c = parseSlideContent(slide.audience_text)
  // Extraer 2 columnas: si la lista tiene 2+ items, primera y segunda son las
  // dos columnas. Sino dividimos por <hr> o por un separador en el body.
  let leftLabel = 'ANTES'
  let rightLabel = 'DESPUÉS'
  let leftItems: string[] = []
  let rightItems: string[] = []

  // Buscar dos <ul> en el HTML
  const ulMatches = Array.from(slide.audience_text.matchAll(/<ul[^>]*>([\s\S]*?)<\/ul>/gi))
  if (ulMatches.length >= 2) {
    leftItems = extractLi(ulMatches[0][0])
    rightItems = extractLi(ulMatches[1][0])
    // Buscar h3/h4 cerca de cada ul como label
    const before1 = slide.audience_text.slice(0, ulMatches[0].index)
    const between = slide.audience_text.slice(
      (ulMatches[0].index ?? 0) + ulMatches[0][0].length,
      ulMatches[1].index
    )
    const m1 = before1.match(/<h[34][^>]*>([\s\S]*?)<\/h[34]>/i)
    const m2 = between.match(/<h[34][^>]*>([\s\S]*?)<\/h[34]>/i)
    if (m1) leftLabel = stripTags(m1[1]).toUpperCase()
    if (m2) rightLabel = stripTags(m2[1]).toUpperCase()
  } else if (c.listItems.length >= 2) {
    // Fallback: split list in half
    const half = Math.ceil(c.listItems.length / 2)
    leftItems = c.listItems.slice(0, half)
    rightItems = c.listItems.slice(half)
  }

  return (
    <div className="flex h-full flex-col px-[5%] py-[5%]">
      <RichHtmlStyles accent={accent} />
      <Subtitle text={(c.subtitle || slide.function_label).toUpperCase()} color={accent} />
      <Title text={c.title || slide.function_label} color={theme.title} size={ts(36, resolved)} />
      <div className="mt-6 grid flex-1 gap-4" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <CompareColumn
          label={leftLabel}
          items={leftItems}
          variant="negative"
          theme={theme}
          accent={accent}
        />
        <CompareColumn
          label={rightLabel}
          items={rightItems}
          variant="positive"
          theme={theme}
          accent={accent}
        />
      </div>
    </div>
  )
}

function CompareColumn({
  label,
  items,
  variant,
  theme,
  accent,
}: {
  label: string
  items: string[]
  variant: 'negative' | 'positive'
  theme: LayoutProps['theme']
  accent: string
}) {
  const isPos = variant === 'positive'
  const tint = isPos ? `${accent}12` : '#9CA3AF15'
  const border = isPos ? `${accent}40` : '#9CA3AF40'
  const dotColor = isPos ? accent : '#9CA3AF'
  return (
    <div
      style={{
        background: tint,
        border: `1px solid ${border}`,
        borderRadius: 10,
        padding: 24,
      }}
    >
      <p
        style={{
          fontSize: 13,
          fontWeight: 800,
          letterSpacing: '0.18em',
          textTransform: 'uppercase',
          color: dotColor,
          margin: 0,
        }}
      >
        {label}
      </p>
      <ul style={{ marginTop: 14, padding: 0, listStyle: 'none' }}>
        {items.slice(0, 6).map((it, i) => (
          <li
            key={i}
            style={{
              position: 'relative',
              paddingLeft: 22,
              marginBottom: 10,
              fontSize: 16,
              lineHeight: 1.5,
              color: theme.body,
            }}
          >
            <span
              aria-hidden
              style={{
                position: 'absolute',
                left: 0,
                top: 4,
                width: 14,
                height: 14,
                borderRadius: 4,
                background: dotColor,
                color: '#FFFFFF',
                fontSize: 10,
                fontWeight: 900,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {isPos ? '✓' : '✕'}
            </span>
            {it}
          </li>
        ))}
      </ul>
    </div>
  )
}

// ─── Layout V5: question ────────────────────────────────────────────────────

function QuestionLayout({ slide, theme, accent, resolved }: LayoutProps) {
  const c = parseSlideContent(slide.audience_text)
  const q = c.title || stripTags(slide.audience_text)
  return (
    <div
      className="relative flex h-full flex-col items-center justify-center px-[10%] text-center"
      style={{ background: `linear-gradient(135deg, ${theme.background} 0%, ${accent}10 100%)` }}
    >
      {/* Interrogantes decorativos */}
      <div
        aria-hidden
        style={{
          position: 'absolute',
          fontSize: 280,
          fontWeight: 900,
          color: accent,
          opacity: 0.07,
          top: 20,
          right: '10%',
          lineHeight: 0.8,
        }}
      >
        ?
      </div>
      <Subtitle text={(c.subtitle || slide.function_label).toUpperCase()} color={accent} />
      <h2
        style={{
          fontSize: ts(56, resolved),
          fontWeight: 900,
          lineHeight: 1.1,
          color: theme.title,
          marginTop: 16,
          maxWidth: '85%',
          textAlign: 'center',
        }}
      >
        {q}
      </h2>
      <AccentLine color={accent} width={80} mt={28} />
    </div>
  )
}

// ─── Layout V5: module_intro ────────────────────────────────────────────────

function ModuleIntroLayout({ slide, theme, accent, resolved }: LayoutProps) {
  const c = parseSlideContent(slide.audience_text)
  return (
    <div className="flex h-full flex-col items-start justify-center px-[8%]">
      <RichHtmlStyles accent={accent} />
      <p
        style={{
          fontSize: 13,
          fontWeight: 800,
          letterSpacing: '0.32em',
          textTransform: 'uppercase',
          color: accent,
          margin: 0,
        }}
      >
        {(c.subtitle || slide.function_label).toUpperCase()}
      </p>
      <h2
        style={{
          // Clamp: el ModuleIntro es ya muy grande (96 base). Con themes
          // de titleScale 1.5-1.8 se sale del canvas. Limitar a 140px.
          fontSize: Math.min(140, ts(96, resolved)),
          fontWeight: 900,
          lineHeight: 1.0,
          color: theme.title,
          marginTop: 8,
          marginBottom: 0,
        }}
      >
        {c.title || slide.function_label}
      </h2>
      <span
        style={{
          display: 'block',
          height: 4,
          width: 240,
          background: accent,
          marginTop: 24,
          marginBottom: 24,
        }}
      />
      {c.bodyHtml && (
        <div style={{ maxWidth: '70%' }}>
          <RichHtml html={c.bodyHtml} bodyColor={theme.body} accent={accent} fontSize={22} />
        </div>
      )}
    </div>
  )
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function extractLi(html: string): string[] {
  const items: string[] = []
  const re = /<li[^>]*>([\s\S]*?)<\/li>/gi
  let m: RegExpExecArray | null
  while ((m = re.exec(html)) !== null) {
    const t = stripTags(m[1]).trim()
    if (t) items.push(t)
  }
  return items
}

function stripTags(s: string): string {
  return s
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
}

function clampNum(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v))
}
