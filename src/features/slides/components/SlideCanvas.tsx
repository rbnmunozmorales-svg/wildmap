'use client'

import type { Slide, SlideTemplate } from '../types'
import { TEMPLATES, imageTransformStyle } from '../types'
import { ImageEditor, type ImageTransform } from './ImageEditor'

interface Props {
  slide: Slide
  template: SlideTemplate
  brandAccent: string
  /** Aspecto del canvas. Default 16:9. */
  className?: string
  /** Tamaño relativo del texto: `mini` para miniatura, `full` para fullscreen. */
  scale?: 'mini' | 'full'
  /**
   * Si true, las imágenes se renderizan con `<ImageEditor>` permitiendo
   * doble click → encuadre interactivo (estilo Canva). Solo se activa en
   * la vista fullscreen — las miniaturas siempre son read-only.
   */
  editableImage?: boolean
  /** Callback cuando el usuario aplica un nuevo encuadre. */
  onImageTransformChange?: (next: ImageTransform) => void
}

/**
 * Renderiza UN slide aplicando su `layout` (estilo Gamma — varios layouts
 * según la función narrativa). Reutilizable en SlideCard (miniatura) y en
 * SlideFullscreen (vista grande).
 */
export function SlideCanvas({
  slide,
  template,
  brandAccent,
  className = '',
  scale = 'mini',
  editableImage = false,
  onImageTransformChange,
}: Props) {
  const tplMeta = TEMPLATES.find((t) => t.key === template) ?? TEMPLATES[0]
  const theme = tplMeta.theme
  const accent = brandAccent || theme.accent
  const layout = slide.layout ?? 'text_only'

  const sz = scale === 'full' ? FULL_SIZES : MINI_SIZES

  // Wrapper común: aspect 16:9 + barra accent abajo
  const baseStyle: React.CSSProperties = {
    background:
      layout === 'image_full_overlay' && slide.image_url
        ? '#000'
        : theme.background,
    color: theme.body,
  }

  // Aspect-ratio robusto: `padding-bottom: 56.25%` fuerza ratio 16:9
  // independientemente del contexto del padre (grid, flex, sidebar, etc.).
  // `aspect-ratio` de CSS moderno a veces falla cuando el padre no tiene
  // width resuelto o usa flex/grid implícito — el padding-bottom NUNCA falla.
  return (
    <div
      className={`relative w-full overflow-hidden ${className}`}
      style={{ ...baseStyle, paddingBottom: '56.25%' }}
    >
      <div className="absolute inset-0">
        {layout === 'image_full_overlay' && (
          <ImageFullOverlay
            slide={slide}
            theme={theme}
            accent={accent}
            sz={sz}
            editable={editableImage}
            onCommit={onImageTransformChange}
            isMini={scale === 'mini'}
          />
        )}
        {layout === 'hero_image_side' && (
          <HeroImageSide
            slide={slide}
            theme={theme}
            accent={accent}
            sz={sz}
            editable={editableImage}
            onCommit={onImageTransformChange}
            isMini={scale === 'mini'}
          />
        )}
        {layout === 'image_inline' && (
          <ImageInline
            slide={slide}
            theme={theme}
            accent={accent}
            sz={sz}
            editable={editableImage}
            onCommit={onImageTransformChange}
            isMini={scale === 'mini'}
          />
        )}
        {layout === 'data_metrics' && (
          <DataMetrics slide={slide} theme={theme} accent={accent} sz={sz} />
        )}
        {layout === 'text_only' && (
          <TextOnly slide={slide} theme={theme} accent={accent} sz={sz} />
        )}

        {/* Barra accent abajo (común a todos) */}
        <div
          className="absolute bottom-0 left-0 right-0"
          style={{ height: scale === 'full' ? 6 : 3, background: accent, zIndex: 5 }}
        />
      </div>
    </div>
  )
}

// ─── Tamaños tipográficos por escala ────────────────────────────────────────

interface SizeMap {
  meta: string
  title: string
  body: string
  caption: string
  metricNum: string
  metricLabel: string
}

const MINI_SIZES: SizeMap = {
  meta: 'text-[8.5px] leading-tight',
  title: 'text-[14px] leading-tight font-black',
  body: 'text-[8.5px] leading-tight',
  caption: 'text-[7.5px]',
  metricNum: 'text-[16px] font-black',
  metricLabel: 'text-[7px] uppercase tracking-[0.06em]',
}

const FULL_SIZES: SizeMap = {
  meta: 'text-[14px] leading-tight tracking-[0.18em] uppercase',
  title: 'text-[44px] leading-[1.05] font-black',
  body: 'text-[18px] leading-[1.55]',
  caption: 'text-[12px]',
  metricNum: 'text-[56px] font-black',
  metricLabel: 'text-[11px] uppercase tracking-[0.08em]',
}

// ─── Layout: image_full_overlay ─────────────────────────────────────────────

interface LayoutProps {
  slide: Slide
  theme: { background: string; title: string; body: string; accent: string }
  accent: string
  sz: SizeMap
  editable?: boolean
  onCommit?: (next: ImageTransform) => void
  /**
   * True cuando el slide se renderiza como miniatura (cuadrícula). En
   * miniaturas IGNORAMOS el `transform: translate+scale` del encuadre del
   * usuario (que está calibrado para fullscreen) y forzamos `object-cover`
   * puro — así las imágenes generadas en cuadrado u otros ratios encajan
   * limpio en el contenedor 16:9 sin deformarse.
   */
  isMini?: boolean
}

/**
 * Render del <img> simple (read-only) o del <ImageEditor> (interactivo)
 * según el flag `editable`. Centraliza el initial state.
 */
function ImageLayer({
  slide,
  editable,
  onCommit,
  className,
  style,
  isMini,
}: {
  slide: Slide
  editable?: boolean
  onCommit?: (next: ImageTransform) => void
  className: string
  style?: React.CSSProperties
  /** Si true, ignora el encuadre del usuario y usa object-cover puro. */
  isMini?: boolean
}) {
  if (!slide.image_url) return null
  if (editable) {
    // Supabase numeric → JS string. Coerce a number antes de pasar al editor
    // para evitar concatenación de string en los handlers de drag/resize.
    // Además clamp matemático: con scale=S, |translate| ≤ 50*(S-1) — fuera
    // de eso aparece banda del fondo. Si la BD tiene un valor antiguo fuera
    // del rango, lo normalizamos al abrir.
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
  // En miniaturas: object-cover puro, sin transform. Garantiza que cualquier
  // imagen (cuadrada, vertical, horizontal) encaja en el contenedor 16:9
  // recortando lo que sobra desde el centro. Sin deformaciones, sin bandas.
  const miniStyle: React.CSSProperties = {
    display: 'block',
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    objectPosition: 'center center',
  }
  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={slide.image_url}
      alt=""
      className={className}
      style={isMini ? { ...miniStyle, ...style } : { ...imageTransformStyle(slide), ...style }}
      loading="lazy"
    />
  )
}

function ImageFullOverlay({ slide, accent, sz, editable, onCommit, isMini }: LayoutProps) {
  const { title, body } = extractTitleAndBody(slide.audience_text)
  return (
    <>
      {slide.image_url && (
        <>
          <ImageLayer
            slide={slide}
            editable={editable}
            onCommit={onCommit}
            isMini={isMini}
            className="absolute inset-0 h-full w-full object-cover"
          />
          {/* Overlay oscuro — desaparece en modo edición para ver mejor el encuadre */}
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
      )}
      <div className={`relative z-[1] flex h-full flex-col items-center justify-center px-[6%] text-center ${editable ? 'pointer-events-none opacity-0' : ''}`}>
        <p
          className={`${sz.meta} font-bold opacity-80`}
          style={{ color: '#FFFFFF' }}
        >
          {slide.function_label.toUpperCase()}
        </p>
        <h2
          className={`mt-2 ${sz.title}`}
          style={{
            color: '#FFFFFF',
            textShadow: '0 1px 6px rgba(0,0,0,0.5)',
          }}
        >
          {title || slide.function_label}
        </h2>
        {body && (
          <p
            className={`mt-3 max-w-[90%] ${sz.body}`}
            style={{ color: 'rgba(255,255,255,0.85)' }}
          >
            {body}
          </p>
        )}
        <span
          className="mt-4 inline-block h-[2px]"
          style={{ width: 80, background: accent }}
        />
      </div>
    </>
  )
}

// ─── Layout: hero_image_side ────────────────────────────────────────────────

function HeroImageSide({ slide, theme, accent, sz, editable, onCommit, isMini }: LayoutProps) {
  const { title, body } = extractTitleAndBody(slide.audience_text)
  return (
    // Flexbox dos columnas SIN gap, sin padding entre ellas. Cada columna
    // se calcula con flex-basis exacta (45/55) y h-full. El img de la
    // columna derecha lleva object-fit:cover + display:block para
    // cubrir el área 100% sin bandas ni gap descender.
    <div className="flex h-full w-full overflow-hidden">
      {/* Columna texto — 45% */}
      <div
        className="flex h-full flex-col justify-center"
        style={{
          flex: '0 0 45%',
          width: '45%',
          padding: sz === FULL_SIZES ? '48px' : '6%',
          background: theme.background,
        }}
      >
        <p className={`${sz.meta} font-bold`} style={{ color: accent }}>
          {slide.function_label.toUpperCase()}
        </p>
        <h2 className={`mt-2 ${sz.title}`} style={{ color: theme.title }}>
          {title || slide.function_label}
        </h2>
        {body && (
          <p className={`mt-3 ${sz.body}`} style={{ color: theme.body }}>
            {body}
          </p>
        )}
        <span
          className="mt-4 inline-block h-[2px]"
          style={{ width: 60, background: accent }}
        />
      </div>

      {/* Columna imagen — 55%. Sin bg negro: si por alguna razón la imagen
          dejara hueco, se ve un placeholder gris NEUTRO (no del color de
          marca). Esto se da p.ej. si OpenRouter se quedó sin créditos
          durante la generación — el slide pasa sin imagen y el placeholder
          neutro lo deja visualmente discreto. */}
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
            isMini={isMini}
            className="absolute inset-0 block h-full w-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className={`${sz.caption} text-neutral-400`}>◳</span>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Layout: image_inline ──────────────────────────────────────────────────

function ImageInline({ slide, theme, accent, sz, editable, onCommit, isMini }: LayoutProps) {
  const { title, body } = extractTitleAndBody(slide.audience_text)
  return (
    <div className="flex h-full flex-col px-[6%] py-[6%]">
      <p className={`${sz.meta} font-bold`} style={{ color: accent }}>
        {slide.function_label.toUpperCase()}
      </p>
      <h2 className={`mt-2 ${sz.title}`} style={{ color: theme.title }}>
        {title || slide.function_label}
      </h2>
      {slide.image_url ? (
        <div className="relative mt-3 flex-1 overflow-hidden rounded-md">
          <ImageLayer
            slide={slide}
            editable={editable}
            onCommit={onCommit}
            isMini={isMini}
            className="absolute inset-0 block h-full w-full object-cover"
          />
        </div>
      ) : (
        body && (
          <p className={`mt-3 ${sz.body}`} style={{ color: theme.body }}>
            {body}
          </p>
        )
      )}
    </div>
  )
}

// ─── Layout: data_metrics ───────────────────────────────────────────────────

function DataMetrics({ slide, theme, accent, sz }: LayoutProps) {
  const { title } = extractTitleAndBody(slide.audience_text)
  // Extraer items de listas (li). Si hay <li>, los convertimos en cards.
  const items = extractListItems(slide.audience_text).slice(0, 6)

  return (
    <div className="flex h-full flex-col px-[6%] py-[6%]">
      <p className={`${sz.meta} font-bold`} style={{ color: accent }}>
        {slide.function_label.toUpperCase()}
      </p>
      <h2
        className={`mt-2 ${sz.title}`}
        style={{ color: theme.title, fontSize: sz === FULL_SIZES ? 36 : undefined }}
      >
        {title || slide.function_label}
      </h2>
      {items.length > 0 ? (
        <div
          className="mt-4 grid flex-1 gap-2"
          style={{
            gridTemplateColumns: `repeat(${Math.min(3, Math.max(2, items.length))}, 1fr)`,
          }}
        >
          {items.map((it, i) => (
            <div
              key={i}
              className="flex flex-col items-start justify-center rounded-md p-2"
              style={{
                background: `${accent}10`,
                border: `1px solid ${accent}30`,
              }}
            >
              <span className={`${sz.metricNum}`} style={{ color: accent }}>
                {String(i + 1).padStart(2, '0')}
              </span>
              <span
                className={`mt-0.5 ${sz.metricLabel} font-bold`}
                style={{ color: theme.body }}
              >
                {it.slice(0, 70)}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p
          className={`mt-3 ${sz.body} italic opacity-70`}
          style={{ color: theme.body }}
        >
          (Edita el slide para añadir items en lista)
        </p>
      )}
    </div>
  )
}

// ─── Layout: text_only ──────────────────────────────────────────────────────

function TextOnly({ slide, theme, accent, sz }: LayoutProps) {
  const { title, body } = extractTitleAndBody(slide.audience_text)
  const isLargeTitle = !body || body.length < 60
  return (
    <div className="flex h-full flex-col items-center justify-center px-[8%] text-center">
      <p className={`${sz.meta} font-bold`} style={{ color: accent }}>
        {slide.function_label.toUpperCase()}
      </p>
      <h2
        className={`mt-2 ${sz.title}`}
        style={{
          color: theme.title,
          fontSize:
            isLargeTitle && sz === FULL_SIZES
              ? 56
              : isLargeTitle && sz === MINI_SIZES
                ? 16
                : undefined,
        }}
      >
        {title || slide.function_label}
      </h2>
      {body && (
        <p className={`mt-3 max-w-[80%] ${sz.body}`} style={{ color: theme.body }}>
          {body}
        </p>
      )}
      <span
        className="mt-4 inline-block h-[2px]"
        style={{ width: 60, background: accent }}
      />
    </div>
  )
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function extractTitleAndBody(html: string): { title: string; body: string } {
  if (!html) return { title: '', body: '' }
  const m = html.match(/<(h1|h2|h3)[^>]*>([\s\S]*?)<\/\1>/i)
  let title = ''
  let bodyHtml = html
  if (m) {
    title = stripTags(m[2])
    bodyHtml = html.replace(m[0], '')
  } else {
    const plain = stripTags(html).trim()
    const idx = plain.indexOf('\n')
    if (idx > 0) {
      title = plain.slice(0, idx)
      return { title, body: plain.slice(idx + 1).trim() }
    }
    title = plain.split('. ')[0] ?? plain
    return { title, body: '' }
  }
  return { title, body: stripTags(bodyHtml).trim() }
}

function extractListItems(html: string): string[] {
  if (!html) return []
  const items: string[] = []
  const re = /<li[^>]*>([\s\S]*?)<\/li>/gi
  let m: RegExpExecArray | null
  while ((m = re.exec(html)) !== null) {
    const text = stripTags(m[1]).trim()
    if (text) items.push(text)
  }
  return items
}

function stripTags(s: string): string {
  return s
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
}

function clampNum(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v))
}
