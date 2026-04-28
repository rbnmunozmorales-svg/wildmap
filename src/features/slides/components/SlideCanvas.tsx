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
  /**
   * @deprecated — el canvas ahora siempre se renderiza a 1280×720 con la
   * tipografía completa, y se escala vía CSS (`transform: scale`) usando
   * container queries. La prop se mantiene para compatibilidad pero se
   * ignora: cualquier contenedor (miniatura grid, carrusel, fullscreen)
   * recibe una versión proporcional fiel del slide real.
   */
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

// Dimensiones canónicas del slide. Todo se renderiza a este tamaño y se
// escala vía CSS al contenedor real.
const CANVAS_W = 1280
const CANVAS_H = 720

/**
 * Renderiza UN slide aplicando su `layout` (estilo Gamma — varios layouts
 * según la función narrativa).
 *
 * IMPORTANTE: el contenido SIEMPRE se renderiza a 1280×720 con la
 * tipografía completa. El wrapper externo usa `paddingBottom: 56.25%` +
 * `containerType: inline-size` para reservar el ratio 16:9, y un
 * `transform: scale(calc(100cqw / 1280))` aplicado al inner box ajusta
 * todo proporcionalmente al ancho del contenedor.
 *
 * Esto significa que **una miniatura de 200px de ancho se ve idéntica a
 * la misma slide en fullscreen** — no hay tipografías "mini" diferentes:
 * todo el texto/cards/imágenes se reduce uniformemente como si el usuario
 * se alejara con zoom.
 */
export function SlideCanvas({
  slide,
  template,
  brandAccent,
  className = '',
  editableImage = false,
  onImageTransformChange,
}: Props) {
  const tplMeta = TEMPLATES.find((t) => t.key === template) ?? TEMPLATES[0]
  const theme = tplMeta.theme
  const accent = brandAccent || theme.accent
  const layout = slide.layout ?? 'text_only'

  const baseStyle: React.CSSProperties = {
    background:
      layout === 'image_full_overlay' && slide.image_url
        ? '#000'
        : theme.background,
    color: theme.body,
  }

  return (
    <div
      className={`relative w-full overflow-hidden ${className}`}
      style={{
        ...baseStyle,
        paddingBottom: '56.25%',
        // `inline-size` permite usar `100cqw` dentro como referencia
        // del ANCHO del contenedor — independiente del viewport.
        containerType: 'inline-size',
      }}
    >
      <div className="absolute inset-0">
        {/* Inner canvas a tamaño fijo, escalado proporcionalmente al
            contenedor. transform-origin top-left para que el (0,0) del
            canvas coincida con el (0,0) del wrapper.
            CRÍTICO: el divisor lleva unidad `px`. En CSS calc(),
            `length / number` produce un length (inválido en scale()),
            mientras que `length / length` produce un number unitless
            (válido). Sin la `px` el navegador descarta el transform
            entero y el inner box renderiza a 1280×720 dentro del
            wrapper pequeño, mostrando solo la esquina superior. */}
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
            />
          )}
          {layout === 'hero_image_side' && (
            <HeroImageSide
              slide={slide}
              theme={theme}
              accent={accent}
              editable={editableImage}
              onCommit={onImageTransformChange}
            />
          )}
          {layout === 'image_inline' && (
            <ImageInline
              slide={slide}
              theme={theme}
              accent={accent}
              editable={editableImage}
              onCommit={onImageTransformChange}
            />
          )}
          {layout === 'data_metrics' && (
            <DataMetrics slide={slide} theme={theme} accent={accent} />
          )}
          {layout === 'text_only' && (
            <TextOnly slide={slide} theme={theme} accent={accent} />
          )}

          {/* Barra accent abajo (común a todos) — 6px en canvas 720 */}
          <div
            className="absolute bottom-0 left-0 right-0"
            style={{ height: 6, background: accent, zIndex: 5 }}
          />
        </div>
      </div>
    </div>
  )
}

// ─── Layout: image_full_overlay ─────────────────────────────────────────────

interface LayoutProps {
  slide: Slide
  theme: { background: string; title: string; body: string; accent: string }
  accent: string
  editable?: boolean
  onCommit?: (next: ImageTransform) => void
}

/**
 * Render del <img> simple (read-only) o del <ImageEditor> (interactivo)
 * según el flag `editable`.
 *
 * El canvas siempre es 1280×720, así que aplicamos el encuadre del
 * usuario tanto en miniatura como en fullscreen — al estar todo escalado
 * por CSS, el resultado es idéntico (la miniatura es una versión reducida
 * fiel del slide real).
 */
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

function ImageFullOverlay({ slide, accent, editable, onCommit }: LayoutProps) {
  const { title, body } = extractTitleAndBody(slide.audience_text)
  return (
    <>
      {slide.image_url && (
        <>
          <ImageLayer
            slide={slide}
            editable={editable}
            onCommit={onCommit}
            className="absolute inset-0 h-full w-full object-cover"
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
      )}
      <div
        className={`relative z-[1] flex h-full flex-col items-center justify-center px-[6%] text-center ${editable ? 'pointer-events-none opacity-0' : ''}`}
      >
        <p
          className="text-[14px] font-bold uppercase leading-tight tracking-[0.18em] opacity-80"
          style={{ color: '#FFFFFF' }}
        >
          {slide.function_label.toUpperCase()}
        </p>
        <h2
          className="mt-2 text-[44px] font-black leading-[1.05]"
          style={{
            color: '#FFFFFF',
            textShadow: '0 1px 6px rgba(0,0,0,0.5)',
          }}
        >
          {title || slide.function_label}
        </h2>
        {body && (
          <p
            className="mt-3 max-w-[90%] text-[18px] leading-[1.55]"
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

function HeroImageSide({ slide, theme, accent, editable, onCommit }: LayoutProps) {
  const { title, body } = extractTitleAndBody(slide.audience_text)
  return (
    <div className="flex h-full w-full overflow-hidden">
      {/* Columna texto — 45% */}
      <div
        className="flex h-full flex-col justify-center"
        style={{
          flex: '0 0 45%',
          width: '45%',
          padding: '48px',
          background: theme.background,
        }}
      >
        <p
          className="text-[14px] font-bold uppercase leading-tight tracking-[0.18em]"
          style={{ color: accent }}
        >
          {slide.function_label.toUpperCase()}
        </p>
        <h2
          className="mt-2 text-[44px] font-black leading-[1.05]"
          style={{ color: theme.title }}
        >
          {title || slide.function_label}
        </h2>
        {body && (
          <p className="mt-3 text-[18px] leading-[1.55]" style={{ color: theme.body }}>
            {body}
          </p>
        )}
        <span
          className="mt-4 inline-block h-[2px]"
          style={{ width: 60, background: accent }}
        />
      </div>

      {/* Columna imagen — 55% */}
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
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-[12px] text-neutral-400">◳</span>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Layout: image_inline ──────────────────────────────────────────────────

function ImageInline({ slide, theme, accent, editable, onCommit }: LayoutProps) {
  const { title, body } = extractTitleAndBody(slide.audience_text)
  return (
    <div className="flex h-full flex-col px-[6%] py-[6%]">
      <p
        className="text-[14px] font-bold uppercase leading-tight tracking-[0.18em]"
        style={{ color: accent }}
      >
        {slide.function_label.toUpperCase()}
      </p>
      <h2
        className="mt-2 text-[44px] font-black leading-[1.05]"
        style={{ color: theme.title }}
      >
        {title || slide.function_label}
      </h2>
      {slide.image_url ? (
        <div className="relative mt-3 flex-1 overflow-hidden rounded-md">
          <ImageLayer
            slide={slide}
            editable={editable}
            onCommit={onCommit}
            className="absolute inset-0 block h-full w-full object-cover"
          />
        </div>
      ) : (
        body && (
          <p className="mt-3 text-[18px] leading-[1.55]" style={{ color: theme.body }}>
            {body}
          </p>
        )
      )}
    </div>
  )
}

// ─── Layout: data_metrics ───────────────────────────────────────────────────

function DataMetrics({ slide, theme, accent }: LayoutProps) {
  const { title } = extractTitleAndBody(slide.audience_text)
  const items = extractListItems(slide.audience_text).slice(0, 6)

  return (
    <div className="flex h-full flex-col px-[6%] py-[6%]">
      <p
        className="text-[14px] font-bold uppercase leading-tight tracking-[0.18em]"
        style={{ color: accent }}
      >
        {slide.function_label.toUpperCase()}
      </p>
      <h2
        className="mt-2 font-black leading-[1.05]"
        style={{ color: theme.title, fontSize: 36 }}
      >
        {title || slide.function_label}
      </h2>
      {items.length > 0 ? (
        <div
          className="mt-4 grid flex-1 gap-3"
          style={{
            gridTemplateColumns: `repeat(${Math.min(3, Math.max(2, items.length))}, 1fr)`,
          }}
        >
          {items.map((it, i) => (
            <div
              key={i}
              className="flex flex-col items-start justify-center rounded-md p-4"
              style={{
                background: `${accent}10`,
                border: `1px solid ${accent}30`,
              }}
            >
              <span className="text-[56px] font-black" style={{ color: accent }}>
                {String(i + 1).padStart(2, '0')}
              </span>
              <span
                className="mt-1 text-[11px] font-bold uppercase tracking-[0.08em]"
                style={{ color: theme.body }}
              >
                {it.slice(0, 70)}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p
          className="mt-3 text-[18px] italic leading-[1.55] opacity-70"
          style={{ color: theme.body }}
        >
          (Edita el slide para añadir items en lista)
        </p>
      )}
    </div>
  )
}

// ─── Layout: text_only ──────────────────────────────────────────────────────

function TextOnly({ slide, theme, accent }: LayoutProps) {
  const { title, body } = extractTitleAndBody(slide.audience_text)
  const isLargeTitle = !body || body.length < 60
  return (
    <div className="flex h-full flex-col items-center justify-center px-[8%] text-center">
      <p
        className="text-[14px] font-bold uppercase leading-tight tracking-[0.18em]"
        style={{ color: accent }}
      >
        {slide.function_label.toUpperCase()}
      </p>
      <h2
        className="mt-2 font-black leading-[1.05]"
        style={{
          color: theme.title,
          fontSize: isLargeTitle ? 56 : 44,
        }}
      >
        {title || slide.function_label}
      </h2>
      {body && (
        <p
          className="mt-3 max-w-[80%] text-[18px] leading-[1.55]"
          style={{ color: theme.body }}
        >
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
