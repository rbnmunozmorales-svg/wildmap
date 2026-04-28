'use client'

import { useEffect, useRef, useState } from 'react'
import type { Element, ElementStyle } from './schema'
import type { ResolvedTheme } from '../components/landingTheme'
import { elementWrapStyle, resolveAlign, resolveFontSize, resolveWidthPct, type Device } from './styleHelpers'

export interface ElementRenderProps {
  element: Element
  theme: ResolvedTheme
  /** 'editor' permite contentEditable y selección; 'public' es solo render. */
  variant: 'editor' | 'public'
  /** Viewport actual — afecta a overrides móviles. */
  device?: Device
  /** Si está seleccionado en el editor. */
  selected?: boolean
  /** Callback de cambio (solo editor) — para edición inline. */
  onChange?: (next: Element) => void
  /** Slug de la landing pública (para form). */
  slug?: string
}

export function ElementRender({ element, theme, variant, device = 'desktop', selected, onChange, slug }: ElementRenderProps) {
  const isEditor = variant === 'editor'
  const style = element.style ?? {}
  const wrap = elementWrapStyle(style, device)
  const align = resolveAlign(style, device)
  const widthPct = resolveWidthPct(style, device)

  switch (element.type) {
    case 'heading': {
      const Tag = element.data.level
      // Tamaños base desktop. En móvil se aplica un factor del 65% si no hay
      // override explícito en style.mobile.font_size. Esto mantiene proporciones
      // sin ensuciar el estado con valores móviles auto-calculados.
      const desktopMap = { h1: 48, h2: 36, h3: 28, h4: 20 } as const
      const desktopPx = desktopMap[element.data.level]
      const mobileDefaultPx = Math.round(desktopPx * 0.65)
      const fallback = device === 'mobile' ? `${mobileDefaultPx}px` : `${desktopPx}px`
      const fontSize = resolveFontSize(style, device, fallback)
      return (
        <div style={wrap}>
          <Tag
            className="font-black leading-[1.15]"
            style={{
              color: style.text_color ?? theme.text,
              textAlign: align ?? 'left',
              fontWeight: style.font_weight ?? '900',
              fontSize,
            }}
          >
            <Editable
              value={element.data.text}
              isEditor={isEditor}
              onChange={(text) => onChange?.({ ...element, data: { ...element.data, text } })}
            />
          </Tag>
        </div>
      )
    }

    case 'paragraph': {
      // Párrafos: 15px desktop, 80% (12px) en móvil si no hay override.
      const desktopPx = 15
      const mobileDefaultPx = Math.round(desktopPx * 0.8)
      const fallback = device === 'mobile' ? `${mobileDefaultPx}px` : `${desktopPx}px`
      const fontSize = resolveFontSize(style, device, fallback)
      return (
        <div style={wrap}>
          <p
            className="leading-[1.7]"
            style={{
              color: style.text_color ?? theme.text,
              textAlign: align ?? 'left',
              fontSize,
            }}
          >
            <Editable
              multiline
              value={element.data.text}
              isEditor={isEditor}
              onChange={(text) => onChange?.({ ...element, data: { ...element.data, text } })}
            />
          </p>
        </div>
      )
    }

    case 'bullets':
      return (
        <div style={wrap}>
          {element.data.title && (
            <h3 className="mb-4 text-[20px] font-black" style={{ color: theme.text }}>{element.data.title}</h3>
          )}
          <ul className="space-y-2">
            {element.data.items.map((it, i) => (
              <li key={i} className="flex items-start gap-3 rounded-lg border p-3" style={{ background: theme.cardBg, borderColor: theme.cardBorder }}>
                <span className="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-black" style={{ background: theme.capsLabel, color: theme.ctaText }}>
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="text-[14px] leading-[1.5]" style={{ color: theme.text }}>{it}</span>
              </li>
            ))}
          </ul>
        </div>
      )

    case 'quote':
      return (
        <figure style={wrap}>
          <blockquote className="text-center text-[20px] font-black italic leading-[1.35] sm:text-[26px]" style={{ color: theme.text }}>
            &ldquo;{element.data.quote}&rdquo;
          </blockquote>
          {element.data.author && (
            <figcaption className="mt-3 text-center text-[12px] font-bold uppercase tracking-[0.12em]" style={{ color: theme.capsLabel }}>
              — {element.data.author}
            </figcaption>
          )}
        </figure>
      )

    case 'image':
      if (!element.data.url) {
        return (
          <div className="rounded-xl border-2 border-dashed py-12 text-center text-[12px]" style={{ ...wrap, borderColor: theme.cardBorder, color: theme.textMuted }}>
            ⬚ Pega una URL de imagen
          </div>
        )
      }
      return (
        <figure style={{ ...wrap, textAlign: align ?? 'left' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={element.data.url}
            alt={element.data.alt}
            className="rounded-xl"
            style={{ width: widthPct ? `${widthPct}%` : '100%', display: 'inline-block' }}
          />
          {element.data.caption && <figcaption className="mt-2 text-[12px]" style={{ color: theme.textMuted }}>{element.data.caption}</figcaption>}
        </figure>
      )

    case 'video': {
      if (!element.data.url) {
        return (
          <div className="rounded-xl border-2 border-dashed py-12 text-center text-[12px]" style={{ ...wrap, borderColor: theme.cardBorder, color: theme.textMuted }}>
            ▶ Pega una URL de YouTube/Vimeo
          </div>
        )
      }
      return (
        <div style={wrap}>
          <div className="relative aspect-video overflow-hidden rounded-xl">
            <iframe src={toEmbed(element.data.url)} className="absolute inset-0 h-full w-full" allowFullScreen title="Video" />
          </div>
        </div>
      )
    }

    case 'button': {
      const styleMap = {
        primary: { background: theme.ctaBg, color: theme.ctaText, border: 'none' },
        ghost: { background: 'transparent', color: theme.text, border: `1px solid ${theme.text}` },
        outline: { background: 'transparent', color: theme.ctaBg, border: `2px solid ${theme.ctaBg}` },
      } as const
      // En móvil, si no hay width_pct definido, ocupa el 100% para mejor toque.
      const mobileFullWidth = device === 'mobile' && widthPct == null
      return (
        <div style={{ ...wrap, textAlign: align ?? 'center' }}>
          <button
            type="button"
            className="rounded-md px-7 py-3.5 text-[13px] font-bold uppercase tracking-[0.08em] shadow-md"
            style={{ ...styleMap[element.data.style], width: mobileFullWidth ? '100%' : undefined }}
            onClick={(e) => isEditor && e.preventDefault()}
          >
            <Editable
              value={element.data.label}
              isEditor={isEditor}
              onChange={(label) => onChange?.({ ...element, data: { ...element.data, label } })}
            />
          </button>
        </div>
      )
    }

    case 'form':
      return (
        <div style={wrap}>
          <CaptureForm theme={theme} ctaText={element.data.cta_text} microcopy={element.data.microcopy} isEditor={isEditor} slug={slug} />
        </div>
      )

    case 'spacer': {
      const heights = { sm: 24, md: 56, lg: 96, xl: 144 } as const
      return <div style={{ height: heights[element.data.size] }} />
    }

    case 'divider':
      return <div style={wrap}><hr style={{ borderColor: theme.cardBorder }} /></div>

    case 'countdown':
      return (
        <div style={wrap}>
          <Countdown label={element.data.label} target={element.data.target_iso ?? null} theme={theme} />
        </div>
      )

    case 'icon':
      return (
        <div style={{ ...wrap, textAlign: align ?? 'center' }}>
          <span className="text-[32px]" style={{ color: style.text_color ?? theme.capsLabel }}>{element.data.name}</span>
        </div>
      )

    case 'html':
      return (
        <div style={wrap}>
          {isEditor ? (
            <pre className="rounded-md border border-dashed p-4 text-[11px] font-mono" style={{ borderColor: theme.cardBorder, color: theme.textMuted }}>
              {element.data.html}
            </pre>
          ) : (
            <div dangerouslySetInnerHTML={{ __html: element.data.html }} />
          )}
        </div>
      )
  }
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function wrapStyle(s: ElementStyle): React.CSSProperties {
  return elementWrapStyle(s)
}

function Editable({
  value,
  isEditor,
  multiline,
  onChange,
}: {
  value: string
  isEditor: boolean
  multiline?: boolean
  onChange: (v: string) => void
}) {
  const ref = useRef<HTMLSpanElement | null>(null)
  const [editing, setEditing] = useState(false)

  useEffect(() => {
    if (!ref.current) return
    if (!editing && ref.current.innerText !== value) ref.current.innerText = value
  }, [value, editing])

  function commit() {
    setEditing(false)
    if (!ref.current) return
    const next = ref.current.innerText.trim()
    if (next !== value) onChange(next)
  }

  if (!isEditor) {
    if (multiline) return <>{value.split('\n').map((p, i) => <span key={i}>{p}<br /></span>)}</>
    return <>{value}</>
  }

  function startEditing(e: React.MouseEvent) {
    // Click directo en el texto = entrar a editar. Detenemos burbujeo
    // para que la sección/columna no se seleccione cuando haces click sobre el texto.
    e.stopPropagation()
    setEditing(true)
    setTimeout(() => {
      if (ref.current) {
        ref.current.focus()
        // Selecciona al final
        const range = document.createRange()
        range.selectNodeContents(ref.current)
        range.collapse(false)
        const sel = window.getSelection()
        sel?.removeAllRanges()
        sel?.addRange(range)
      }
    }, 10)
  }

  return (
    <span
      ref={ref}
      contentEditable={editing}
      suppressContentEditableWarning
      onClick={editing ? undefined : startEditing}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Escape') { e.preventDefault(); commit() }
        if (!multiline && e.key === 'Enter') { e.preventDefault(); commit() }
      }}
      className={`cursor-text outline-none ${editing ? 'rounded bg-yellow-50 px-1 ring-2 ring-blue-400' : 'hover:bg-yellow-50/40'}`}
      title={editing ? 'Esc para terminar' : 'Click para editar'}
    >
      {value}
    </span>
  )
}

function CaptureForm({
  theme,
  ctaText,
  microcopy,
  isEditor,
  slug,
}: {
  theme: ResolvedTheme
  ctaText: string
  microcopy: string
  isEditor: boolean
  slug?: string
}) {
  if (isEditor) {
    return (
      <div className="mx-auto w-full max-w-md rounded-xl border p-4" style={{ background: theme.formBg, borderColor: theme.formBorder }}>
        <div className="space-y-2">
          <input readOnly placeholder="Tu nombre" className="w-full rounded-md border px-3.5 py-2.5 text-[13.5px]" style={{ background: theme.formInputBg, color: theme.formInputText, borderColor: theme.formInputBorder }} />
          <input readOnly placeholder="tu@email.com" className="w-full rounded-md border px-3.5 py-2.5 text-[13.5px]" style={{ background: theme.formInputBg, color: theme.formInputText, borderColor: theme.formInputBorder }} />
          <button type="button" className="mt-1 w-full rounded-md py-3 text-[12px] font-bold uppercase tracking-[0.08em]" style={{ background: theme.ctaBg, color: theme.ctaText }}>
            {ctaText}
          </button>
        </div>
        <p className="mt-2.5 text-center text-[10.5px]" style={{ color: theme.formMicrocopy }}>{microcopy}</p>
      </div>
    )
  }
  // Modo público: importamos dinámicamente el form real para no acoplar
  return <PublicForm theme={theme} ctaText={ctaText} microcopy={microcopy} slug={slug} />
}

function PublicForm({ theme, ctaText, microcopy, slug }: { theme: ResolvedTheme; ctaText: string; microcopy: string; slug?: string }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  if (done) {
    return (
      <div className="mx-auto w-full max-w-md rounded-xl border p-6 text-center" style={{ background: theme.ctaBg, color: theme.ctaText, borderColor: theme.cardBorder }}>
        <div className="text-2xl">✓</div>
        <div className="mt-1 text-[16px] font-black">¡Tu plaza está reservada!</div>
        <p className="mt-2 text-[13px] opacity-80">Revisa tu email — te hemos enviado los detalles.</p>
      </div>
    )
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!slug) { setError('Slug no disponible'); return }
    setError(null); setPending(true)
    try {
      const { captureLead } = await import('@/features/leads/services/captureLeadService')
      const res = await captureLead({ slug, full_name: name, email, phone: phone || undefined })
      if (res.success) setDone(true)
      else setError(res.error ?? 'Error al enviar')
    } finally { setPending(false) }
  }

  return (
    <form onSubmit={submit} className="mx-auto w-full max-w-md rounded-xl border p-4" style={{ background: theme.formBg, borderColor: theme.formBorder }}>
      <div className="space-y-2">
        <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Tu nombre" className="w-full rounded-md border px-3.5 py-2.5 text-[14px] focus:outline-none" style={{ background: theme.formInputBg, color: theme.formInputText, borderColor: theme.formInputBorder }} />
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@email.com" className="w-full rounded-md border px-3.5 py-2.5 text-[14px] focus:outline-none" style={{ background: theme.formInputBg, color: theme.formInputText, borderColor: theme.formInputBorder }} />
        <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Teléfono (opcional)" className="w-full rounded-md border px-3.5 py-2.5 text-[14px] focus:outline-none" style={{ background: theme.formInputBg, color: theme.formInputText, borderColor: theme.formInputBorder }} />
        <button type="submit" disabled={pending} className="mt-1 w-full rounded-md py-3 text-[13px] font-black uppercase tracking-[0.08em] shadow-md disabled:opacity-60" style={{ background: theme.ctaBg, color: theme.ctaText }}>
          {pending ? 'Enviando…' : ctaText}
        </button>
      </div>
      {error && <p className="mt-2 text-center text-[12px]" style={{ color: theme.text }}>{error}</p>}
      <p className="mt-2.5 text-center text-[10.5px]" style={{ color: theme.formMicrocopy }}>{microcopy}</p>
    </form>
  )
}

function Countdown({ label, target, theme }: { label: string; target: string | null; theme: ResolvedTheme }) {
  const [diff, setDiff] = useState<{ d: number; h: number; m: number; s: number } | null>(null)
  useEffect(() => {
    if (!target) { setDiff({ d: 2, h: 15, m: 43, s: 29 }); return }
    const t = new Date(target).getTime()
    const tick = () => {
      const ms = Math.max(0, t - Date.now())
      setDiff({
        d: Math.floor(ms / 86_400_000),
        h: Math.floor((ms / 3_600_000) % 24),
        m: Math.floor((ms / 60_000) % 60),
        s: Math.floor((ms / 1000) % 60),
      })
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [target])
  if (!diff) return null
  const cells: [string, number][] = [['DÍAS', diff.d], ['HORAS', diff.h], ['MIN', diff.m], ['SEG', diff.s]]
  return (
    <div>
      <div className="mb-2 text-center text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: theme.capsLabel }}>{label}</div>
      <div className="flex justify-center gap-2 sm:gap-3">
        {cells.map(([lbl, n]) => (
          <div key={lbl} className="rounded-md border px-3 py-2 text-center sm:px-5 sm:py-3" style={{ background: theme.cardBg, borderColor: theme.cardBorder }}>
            <div className="font-mono text-[20px] font-black sm:text-[28px]" style={{ color: theme.text }}>{String(n).padStart(2, '0')}</div>
            <div className="mt-0.5 text-[9px] tracking-[0.16em]" style={{ color: theme.textMuted }}>{lbl}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

function toEmbed(url: string): string {
  try {
    const u = new URL(url)
    if (u.hostname.includes('youtube.com')) {
      const id = u.searchParams.get('v')
      if (id) return `https://www.youtube.com/embed/${id}`
    }
    if (u.hostname === 'youtu.be') return `https://www.youtube.com/embed/${u.pathname.slice(1)}`
    if (u.hostname.includes('vimeo.com')) {
      const id = u.pathname.split('/').filter(Boolean)[0]
      if (id) return `https://player.vimeo.com/video/${id}`
    }
    return url
  } catch { return url }
}
