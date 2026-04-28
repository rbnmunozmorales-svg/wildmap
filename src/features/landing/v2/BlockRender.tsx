'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import type { Block } from './schema'
import type { ResolvedTheme } from '../components/landingTheme'
import type { FieldStyle } from '../v3/schema'

/**
 * Sub-edición de campos dentro de un MethodBlock. Cuando se le pasa este prop
 * desde el editor V3, los campos clave del bloque (headline, subtítulo, CTA,
 * etc.) se vuelven clicables individualmente y aplican overrides de tipografía
 * / color / spacing.
 */
export interface BlockEditor {
  /** Si != null y el field coincide, ese campo se renderiza con ring de selección. */
  subSelectedField: string | null
  /** Llamado al hacer click en un sub-campo. */
  onFieldClick: (field: string) => void
  /** Estilos custom por campo (font-size, color, padding, etc.) */
  fieldStyles?: Record<string, FieldStyle>
}

interface Props {
  block: Block
  theme: ResolvedTheme
  /** Si está dentro del editor (preview) o en la landing pública */
  variant?: 'editor' | 'public'
  /** Slug de la landing pública para el form de captura */
  slug?: string
  /** Callback público de captura (se inyecta desde el host) */
  onCapture?: (data: { name: string; email: string; phone?: string }) => Promise<{ success: boolean; error?: string }>
  /** Modo edición sub-elemento (solo activo en variant='editor'). */
  editor?: BlockEditor
}

/**
 * Renderizador único de bloques V2. Switch sobre block.type y delega.
 * Compatible con preview del editor y con landing pública.
 */
export function BlockRender({ block, theme, variant = 'editor', slug, onCapture, editor }: Props) {
  const isPublic = variant === 'public'

  switch (block.type) {
    // ─── FREEFORM ─────────────────────────────────────────────────────────────
    case 'heading': {
      const d = block.data
      const Tag = d.level
      const sizeMap = { h1: isPublic ? 'text-[40px] sm:text-[64px]' : 'text-[28px] sm:text-[44px]', h2: isPublic ? 'text-[32px] sm:text-[48px]' : 'text-[24px] sm:text-[36px]', h3: isPublic ? 'text-[24px] sm:text-[34px]' : 'text-[20px] sm:text-[28px]' }
      return (
        <div className={`mx-auto max-w-3xl ${d.align === 'center' ? 'text-center' : ''}`}>
          <Tag className={`font-black leading-[1.15] ${sizeMap[d.level]}`} style={{ color: theme.text }}>
            {d.text}
          </Tag>
        </div>
      )
    }

    case 'paragraph': {
      const d = block.data
      return (
        <div className={`mx-auto max-w-2xl ${d.align === 'center' ? 'text-center' : ''}`}>
          {d.text.split('\n').filter(Boolean).map((p, i) => (
            <p key={i} className="text-[14.5px] leading-[1.7] sm:text-[15px]" style={{ color: theme.text }}>
              {p}
            </p>
          ))}
        </div>
      )
    }

    case 'bullets': {
      const d = block.data
      return (
        <div className="mx-auto max-w-2xl">
          {d.title && (
            <h3 className="mb-5 text-center text-[22px] font-black" style={{ color: theme.text }}>{d.title}</h3>
          )}
          <ul className="space-y-2.5">
            {d.items.map((it, i) => (
              <li key={i} className="flex items-start gap-3 rounded-lg border p-3.5" style={{ background: theme.cardBg, borderColor: theme.cardBorder }}>
                <span className="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-black" style={{ background: theme.capsLabel, color: theme.ctaText }}>
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="text-[14px] leading-[1.55]" style={{ color: theme.text }}>{it}</span>
              </li>
            ))}
          </ul>
        </div>
      )
    }

    case 'spacer': {
      const heights = { sm: 24, md: 56, lg: 96, xl: 144 } as const
      return <div style={{ height: heights[block.data.size] }} />
    }

    case 'divider':
      return (
        <div className="mx-auto max-w-3xl">
          <hr style={{ borderColor: theme.cardBorder }} />
        </div>
      )

    case 'quote': {
      const d = block.data
      return (
        <figure className="mx-auto max-w-2xl text-center">
          <blockquote className="text-[20px] font-black italic leading-[1.35] sm:text-[26px]" style={{ color: theme.text }}>
            &ldquo;{d.quote}&rdquo;
          </blockquote>
          {d.author && (
            <figcaption className="mt-4 text-[12px] font-bold uppercase tracking-[0.12em]" style={{ color: theme.capsLabel }}>
              — {d.author}
            </figcaption>
          )}
        </figure>
      )
    }

    case 'image': {
      const d = block.data
      if (!d.url) {
        return (
          <div className="mx-auto flex max-w-3xl items-center justify-center rounded-xl border-2 border-dashed py-16 text-[12px]" style={{ borderColor: theme.cardBorder, color: theme.textMuted }}>
            Pega una URL de imagen al editar este bloque
          </div>
        )
      }
      return (
        <figure className="mx-auto max-w-3xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={d.url} alt={d.alt} className="w-full rounded-xl" />
          {d.caption && (
            <figcaption className="mt-2 text-center text-[12px]" style={{ color: theme.textMuted }}>{d.caption}</figcaption>
          )}
        </figure>
      )
    }

    case 'video': {
      const d = block.data
      if (!d.url) {
        return (
          <div className="mx-auto flex max-w-3xl items-center justify-center rounded-xl border-2 border-dashed py-16 text-[12px]" style={{ borderColor: theme.cardBorder, color: theme.textMuted }}>
            Pega una URL de YouTube/Vimeo al editar este bloque
          </div>
        )
      }
      return (
        <div className="mx-auto max-w-3xl">
          <div className="relative aspect-video overflow-hidden rounded-xl">
            <iframe src={toEmbed(d.url)} className="absolute inset-0 h-full w-full" allowFullScreen title="Video" />
          </div>
          {d.caption && <p className="mt-2 text-center text-[12px]" style={{ color: theme.textMuted }}>{d.caption}</p>}
        </div>
      )
    }

    case 'button': {
      const d = block.data
      return (
        <div className={`mx-auto max-w-3xl ${d.align === 'center' ? 'text-center' : ''}`}>
          <button
            className="rounded-md px-7 py-3.5 text-[13px] font-bold uppercase tracking-[0.08em] shadow-md"
            style={d.style === 'primary' ? { background: theme.ctaBg, color: theme.ctaText } : { background: 'transparent', color: theme.text, border: `1px solid ${theme.text}` }}
          >
            {d.label}
          </button>
        </div>
      )
    }

    case 'form':
      return <CaptureForm theme={theme} ctaText={block.data.cta_text} microcopy={block.data.microcopy} isPublic={isPublic} slug={slug} onCapture={onCapture} />

    case 'countdown':
      return <CountdownBlock label={block.data.label} target={block.data.target_iso} theme={theme} />

    // ─── CAPTACIÓN METODOLÓGICOS ──────────────────────────────────────────────
    case 'hero_captacion': {
      const d = block.data
      const fechaProps = subFieldProps(editor, 'fecha_evento_label', { background: theme.ctaBg, color: theme.ctaText })
      const headlineProps = subFieldProps(editor, 'headline', { color: theme.text })
      const subProps = subFieldProps(editor, 'subtitulo', { color: theme.textMuted })
      const ctaProps = subFieldProps(editor, 'cta_texto')
      const heroImg = d.imagen_url ?? null
      return (
        <div className="mx-auto max-w-2xl text-center">
          {d.fecha_evento_label && (
            <span {...fechaProps} className={`inline-block rounded-full px-4 py-1.5 text-[11px] font-black uppercase tracking-[0.08em] ${fechaProps.className ?? ''}`}>
              {d.fecha_evento_label}
            </span>
          )}
          <h1 {...headlineProps} className={`mt-5 font-black leading-[1.1] ${isPublic ? 'text-[32px] sm:text-[48px]' : 'text-[28px] sm:text-[40px]'} ${headlineProps.className ?? ''}`}>
            {d.headline}
          </h1>
          <p {...subProps} className={`mx-auto mt-5 max-w-xl text-[15px] leading-[1.55] sm:text-[17px] ${subProps.className ?? ''}`}>
            {d.subtitulo}
          </p>
          {heroImg && (
            <div className="mx-auto mt-8 max-w-2xl overflow-hidden rounded-2xl shadow-lg">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={heroImg}
                alt={d.headline}
                className="h-auto w-full object-cover"
                style={{ aspectRatio: '16 / 9' }}
              />
            </div>
          )}
          <div className="mt-8" {...ctaProps as React.HTMLAttributes<HTMLDivElement>}>
            <CaptureForm theme={theme} ctaText={d.cta_texto} isPublic={isPublic} slug={slug} onCapture={onCapture} />
          </div>
        </div>
      )
    }

    case 'casos_exito': {
      const d = block.data
      return (
        <div className="mx-auto max-w-3xl">
          <div className="text-center">
            <CapsLabel theme={theme}>{d.overline}</CapsLabel>
            <h2 className="mt-2 text-[24px] font-black leading-[1.2] sm:text-[32px]" style={{ color: theme.text }}>
              {d.titulo}
            </h2>
          </div>
          <div className="mt-8 space-y-3">
            {d.items.map((c, i) => (
              <div key={i} className="flex items-start gap-4 rounded-xl border p-5" style={{ background: theme.cardBg, borderColor: theme.cardBorder }}>
                <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-full text-[12px] font-black" style={{ background: theme.capsLabel, color: theme.ctaText }}>
                  {c.cifra}
                </div>
                <div className="flex-1">
                  <div className="text-[14px] font-black" style={{ color: theme.text }}>{c.nombre}</div>
                  <p className="mt-1 text-[13.5px] italic leading-[1.55]" style={{ color: theme.textMuted }}>&ldquo;{c.cita}&rdquo;</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )
    }

    case 'cta_intermedio': {
      const d = block.data
      const overlineProps = subFieldProps(editor, 'overline', { color: theme.capsLabel })
      const headProps = subFieldProps(editor, 'headline_corto', { color: theme.text })
      const subProps = subFieldProps(editor, 'subcopy', { color: theme.textMuted })
      const ctaImg = d.imagen_url ?? null
      return (
        <div className="mx-auto max-w-2xl text-center">
          <div {...overlineProps} className={`text-[10.5px] font-bold uppercase tracking-[0.16em] ${overlineProps.className ?? ''}`}>{d.overline}</div>
          <h3 {...headProps} className={`mt-3 text-[26px] font-black leading-[1.2] sm:text-[32px] ${headProps.className ?? ''}`}>{d.headline_corto}</h3>
          <p {...subProps} className={`mx-auto mt-3 max-w-lg text-[14.5px] leading-[1.55] ${subProps.className ?? ''}`}>{d.subcopy}</p>
          {ctaImg && (
            <div className="mx-auto mt-6 max-w-xl overflow-hidden rounded-xl shadow-md">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={ctaImg}
                alt={d.headline_corto}
                className="h-auto w-full object-cover"
                style={{ aspectRatio: '16 / 9' }}
              />
            </div>
          )}
          <CountdownBlock label={d.countdown_label} target={null} theme={theme} />
          <div className="mx-auto mt-6 max-w-md">
            <CaptureForm theme={theme} ctaText={d.cta_texto} isPublic={isPublic} slug={slug} onCapture={onCapture} />
          </div>
        </div>
      )
    }

    case 'pregunta_transicion': {
      const d = block.data
      const overlineProps = subFieldProps(editor, 'overline', { color: theme.capsLabel })
      const preguntaProps = subFieldProps(editor, 'pregunta', { color: theme.text })
      const metaProps = subFieldProps(editor, 'meta', { color: theme.textMuted })
      return (
        <div className="mx-auto max-w-2xl text-center">
          <div {...overlineProps} className={`text-[10.5px] font-bold uppercase tracking-[0.16em] ${overlineProps.className ?? ''}`}>{d.overline}</div>
          <h3 {...preguntaProps} className={`mx-auto mt-5 max-w-xl text-[24px] font-black leading-[1.3] sm:text-[32px] ${preguntaProps.className ?? ''}`}>{d.pregunta}</h3>
          {d.meta && <p {...metaProps} className={`mx-auto mt-4 max-w-md text-[14px] leading-[1.5] ${metaProps.className ?? ''}`}>{d.meta}</p>}
        </div>
      )
    }

    case 'problema': {
      const d = block.data
      const overlineProps = subFieldProps(editor, 'overline', { color: theme.capsLabel })
      const tituloProps = subFieldProps(editor, 'titulo', { color: theme.text })
      return (
        <div className="mx-auto max-w-2xl">
          <div {...overlineProps} className={`text-[10.5px] font-bold uppercase tracking-[0.16em] ${overlineProps.className ?? ''}`}>{d.overline}</div>
          <h3 {...tituloProps} className={`mt-3 text-[24px] font-black leading-[1.2] sm:text-[32px] ${tituloProps.className ?? ''}`}>{d.titulo}</h3>
          <div className="mt-5 space-y-3">
            {d.parrafos.map((p, i) => (
              <p key={i} className="text-[14.5px] leading-[1.7] sm:text-[15px]" style={{ color: theme.textMuted }}>{p}</p>
            ))}
          </div>
        </div>
      )
    }

    case 'solucion': {
      const d = block.data
      return (
        <div className="mx-auto max-w-4xl">
          <div className="text-center">
            <CapsLabel theme={theme}>{d.overline}</CapsLabel>
            <h3 className="mt-3 text-[24px] font-black leading-[1.2] sm:text-[32px]" style={{ color: theme.text }}>{d.titulo}</h3>
            {d.intro && <p className="mx-auto mt-4 max-w-2xl text-[14.5px] leading-[1.6]" style={{ color: theme.textMuted }}>{d.intro}</p>}
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {d.pilares.map((p) => (
              <div key={p.numero} className="rounded-xl border p-5" style={{ background: theme.cardBg, borderColor: theme.cardBorder }}>
                <div className="font-mono text-[11px] font-black tracking-wider" style={{ color: theme.capsLabel }}>{p.numero}</div>
                <div className="mt-2 text-[16px] font-black" style={{ color: theme.text }}>{p.nombre}</div>
                <p className="mt-2.5 text-[13px] leading-[1.6]" style={{ color: theme.textMuted }}>{p.descripcion}</p>
              </div>
            ))}
          </div>
        </div>
      )
    }

    case 'que_aprenderas': {
      const d = block.data
      return (
        <div className="mx-auto max-w-2xl">
          <div className="text-center"><CapsLabel theme={theme}>{d.overline}</CapsLabel></div>
          <ul className="mt-6 space-y-3">
            {d.items.map((it, i) => (
              <li key={i} className="flex items-start gap-3 rounded-lg border p-4" style={{ background: theme.cardBg, borderColor: theme.cardBorder }}>
                <span className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-black" style={{ background: theme.capsLabel, color: theme.ctaText }}>
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="text-[14px] leading-[1.55]" style={{ color: theme.text }}>{it}</span>
              </li>
            ))}
          </ul>
        </div>
      )
    }

    case 'sobre_mi': {
      const d = block.data
      const overlineProps = subFieldProps(editor, 'overline', { color: theme.capsLabel })
      const nombreProps = subFieldProps(editor, 'nombre', { color: theme.text })
      const credProps = subFieldProps(editor, 'credenciales', { color: theme.capsLabel })
      const bioProps = subFieldProps(editor, 'bio', { color: theme.text })
      const fotoUrl = d.foto_url ?? null
      return (
        <div className="mx-auto max-w-4xl">
          <div className="text-center">
            <div {...overlineProps} className={`text-[10.5px] font-bold uppercase tracking-[0.16em] ${overlineProps.className ?? ''}`}>{d.overline}</div>
          </div>
          {fotoUrl && (
            // Imagen horizontal grande estilo "Emprendimiento Salvaje" — sustituye
            // el círculo recortado para dar protagonismo a la persona.
            <div className="mt-5 overflow-hidden rounded-2xl shadow-md">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={fotoUrl}
                alt={d.nombre}
                className="h-auto w-full object-cover"
                style={{ aspectRatio: '4 / 3' }}
              />
            </div>
          )}
          <div className="mt-6 text-center">
            <h3 {...nombreProps} className={`text-[26px] font-black leading-[1.15] ${nombreProps.className ?? ''}`}>{d.nombre}</h3>
            <div {...credProps} className={`mt-2 text-[12px] font-bold uppercase tracking-[0.12em] ${credProps.className ?? ''}`}>{d.credenciales}</div>
          </div>
          <div className="mt-6 rounded-xl border p-6" style={{ background: theme.cardBg, borderColor: theme.cardBorder }}>
            <p {...bioProps} className={`whitespace-pre-line text-[14.5px] leading-[1.7] ${bioProps.className ?? ''}`}>{d.bio}</p>
          </div>
        </div>
      )
    }

    case 'garantia': {
      const d = block.data
      const badgeProps = subFieldProps(editor, 'badge', { background: theme.ctaBg, color: theme.ctaText })
      const tituloProps = subFieldProps(editor, 'titulo', { color: theme.text })
      const textoProps = subFieldProps(editor, 'texto', { color: theme.textMuted })
      return (
        <div className="mx-auto max-w-2xl text-center">
          <div {...badgeProps} className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] ${badgeProps.className ?? ''}`}>
            {d.badge}
          </div>
          <h3 {...tituloProps} className={`mt-5 text-[24px] font-black leading-[1.2] sm:text-[30px] ${tituloProps.className ?? ''}`}>{d.titulo}</h3>
          <p {...textoProps} className={`mx-auto mt-4 max-w-xl text-[14.5px] leading-[1.65] ${textoProps.className ?? ''}`}>{d.texto}</p>
          <div className="mx-auto mt-7 max-w-md">
            <CaptureForm theme={theme} ctaText={d.cta_texto} isPublic={isPublic} slug={slug} onCapture={onCapture} />
          </div>
        </div>
      )
    }

    case 'faq': {
      const d = block.data
      return (
        <div className="mx-auto max-w-2xl">
          <div className="text-center">
            <CapsLabel theme={theme}>{d.overline}</CapsLabel>
            <h3 className="mt-3 text-[24px] font-black leading-[1.2] sm:text-[30px]" style={{ color: theme.text }}>{d.titulo}</h3>
          </div>
          <div className="mt-6 space-y-2.5">
            {d.items.map((q, i) => (
              <details key={i} className="rounded-lg border p-4" style={{ background: theme.cardBg, borderColor: theme.cardBorder }}>
                <summary className="cursor-pointer text-[13.5px] font-black" style={{ color: theme.text }}>{q.pregunta}</summary>
                <p className="mt-2.5 text-[13px] leading-[1.65]" style={{ color: theme.textMuted }}>{q.respuesta}</p>
              </details>
            ))}
          </div>
        </div>
      )
    }

    case 'cta_final': {
      const d = block.data
      const overlineProps = subFieldProps(editor, 'overline', { color: theme.capsLabel })
      const tituloProps = subFieldProps(editor, 'titulo', { color: theme.text })
      const microProps = subFieldProps(editor, 'microcopy', { color: theme.textMuted })
      const ctaProps = subFieldProps(editor, 'cta_texto')
      return (
        <div className="mx-auto max-w-2xl text-center">
          <div {...overlineProps} className={`text-[10.5px] font-bold uppercase tracking-[0.16em] ${overlineProps.className ?? ''}`}>{d.overline}</div>
          <h3 {...tituloProps} className={`mt-3 font-black leading-[1.15] ${isPublic ? 'text-[32px] sm:text-[44px]' : 'text-[28px] sm:text-[36px]'} ${tituloProps.className ?? ''}`}>{d.titulo}</h3>
          <p {...microProps} className={`mx-auto mt-4 max-w-md text-[14.5px] ${microProps.className ?? ''}`}>{d.microcopy}</p>
          <div className="mx-auto mt-8 max-w-md" {...ctaProps as React.HTMLAttributes<HTMLDivElement>}>
            <CaptureForm theme={theme} ctaText={d.cta_texto} isPublic={isPublic} slug={slug} onCapture={onCapture} />
          </div>
        </div>
      )
    }

    // ─── VENTA METODOLÓGICOS ──────────────────────────────────────────────────
    case 'hero_venta': {
      const d = block.data
      const overlineProps = subFieldProps(editor, 'overline', { color: theme.capsLabel })
      const headlineProps = subFieldProps(editor, 'headline', { color: theme.text })
      const subProps = subFieldProps(editor, 'subhead', { color: theme.textMuted })
      const precioProps = subFieldProps(editor, 'precio_destacado', { background: theme.cardBg, color: theme.text, border: `1px solid ${theme.cardBorder}` })
      const ctaProps = subFieldProps(editor, 'cta_text')
      const urgencyProps = subFieldProps(editor, 'urgency_label', { color: theme.textMuted })
      return (
        <div className="mx-auto max-w-2xl text-center">
          <div {...overlineProps} className={`text-[10.5px] font-bold uppercase tracking-[0.16em] ${overlineProps.className ?? ''}`}>{d.overline}</div>
          <h1 {...headlineProps} className={`mt-4 font-black leading-[1.1] ${isPublic ? 'text-[36px] sm:text-[56px]' : 'text-[28px] sm:text-[42px]'} ${headlineProps.className ?? ''}`}>
            {d.headline}
          </h1>
          <p {...subProps} className={`mx-auto mt-4 max-w-xl text-[15px] leading-[1.55] sm:text-[17px] ${subProps.className ?? ''}`}>{d.subhead}</p>
          <div {...precioProps} className={`mx-auto mt-7 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[15px] font-black ${precioProps.className ?? ''}`}>
            💰 {d.precio_destacado}
          </div>
          <div className="mt-7" {...ctaProps as React.HTMLAttributes<HTMLDivElement>}>
            <CtaBtn theme={theme}>{d.cta_text}</CtaBtn>
          </div>
          {d.urgency_label && <p {...urgencyProps} className={`mt-3 text-[12.5px] ${urgencyProps.className ?? ''}`}>⏳ {d.urgency_label}</p>}
        </div>
      )
    }

    case 'transformacion': {
      const d = block.data
      return (
        <div className="mx-auto max-w-3xl">
          <div className="text-center"><CapsLabel theme={theme}>{d.overline}</CapsLabel></div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border p-6" style={{ background: theme.cardBg, borderColor: theme.cardBorder }}>
              <div className="text-[11px] font-black uppercase tracking-[0.12em]" style={{ color: theme.textMuted }}>Antes</div>
              <ul className="mt-3 space-y-2.5">
                {d.antes.map((s, i) => (
                  <li key={i} className="text-[13.5px] leading-[1.55]" style={{ color: theme.text }}>✗ {s}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border-2 p-6" style={{ background: theme.cardBg, borderColor: theme.capsLabel }}>
              <div className="text-[11px] font-black uppercase tracking-[0.12em]" style={{ color: theme.capsLabel }}>Después</div>
              <ul className="mt-3 space-y-2.5">
                {d.despues.map((s, i) => (
                  <li key={i} className="text-[13.5px] leading-[1.55]" style={{ color: theme.text }}>✓ {s}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )
    }

    case 'incluye': {
      const d = block.data
      return (
        <div className="mx-auto max-w-3xl">
          <div className="text-center">
            <h3 className="text-[24px] font-black leading-[1.2] sm:text-[30px]" style={{ color: theme.text }}>{d.titulo}</h3>
          </div>
          <div className="mt-7 grid gap-3 sm:grid-cols-2">
            {d.items.map((it, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }} className="flex items-start gap-3 rounded-xl border p-4" style={{ background: theme.cardBg, borderColor: theme.cardBorder }}>
                <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-[12px] font-black" style={{ background: theme.capsLabel, color: theme.ctaText }}>✓</span>
                <div>
                  <div className="text-[14px] font-black" style={{ color: theme.text }}>{it.nombre}</div>
                  <p className="mt-1 text-[12.5px] leading-[1.55]" style={{ color: theme.textMuted }}>{it.descripcion}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )
    }

    case 'modulos_programa': {
      const d = block.data
      return (
        <div className="mx-auto max-w-3xl">
          <div className="text-center">
            <h3 className="text-[24px] font-black leading-[1.2] sm:text-[30px]" style={{ color: theme.text }}>{d.titulo}</h3>
          </div>
          <div className="mt-7 space-y-3">
            {d.modulos.map((m) => (
              <div key={m.numero} className="rounded-xl border p-5" style={{ background: theme.cardBg, borderColor: theme.cardBorder }}>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-[12px] font-black tracking-wider" style={{ color: theme.capsLabel }}>{m.numero}</span>
                  <div className="text-[15px] font-black" style={{ color: theme.text }}>{m.nombre}</div>
                </div>
                <p className="mt-2 text-[13px] leading-[1.6]" style={{ color: theme.textMuted }}>{m.descripcion}</p>
                <ul className="mt-3 space-y-1.5">
                  {m.sesiones.map((s, i) => (
                    <li key={i} className="text-[12.5px] leading-[1.5]" style={{ color: theme.text }}>· {s}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )
    }

    case 'bonus': {
      const d = block.data
      return (
        <div className="mx-auto max-w-3xl">
          <div className="text-center">
            <CapsLabel theme={theme}>Bonus exclusivos</CapsLabel>
            <h3 className="mt-3 text-[24px] font-black leading-[1.2] sm:text-[30px]" style={{ color: theme.text }}>{d.titulo}</h3>
          </div>
          <div className="mt-7 space-y-3">
            {d.items.map((b, i) => (
              <div key={i} className="flex items-start justify-between gap-4 rounded-xl border p-4" style={{ background: theme.cardBg, borderColor: theme.cardBorder }}>
                <div className="flex-1">
                  <div className="text-[14.5px] font-black" style={{ color: theme.text }}>🎁 {b.nombre}</div>
                  <p className="mt-1 text-[12.5px] leading-[1.55]" style={{ color: theme.textMuted }}>{b.descripcion}</p>
                </div>
                <div className="flex-shrink-0 rounded-md px-2.5 py-1 text-[11px] font-black" style={{ background: theme.capsLabel, color: theme.ctaText }}>{b.valor_estimado}</div>
              </div>
            ))}
          </div>
        </div>
      )
    }

    case 'testimonios_venta': {
      const d = block.data
      return (
        <div className="mx-auto max-w-3xl">
          <div className="text-center">
            <CapsLabel theme={theme}>{d.overline}</CapsLabel>
            <h2 className="mt-2 text-[24px] font-black leading-[1.2] sm:text-[28px]" style={{ color: theme.text }}>{d.titulo}</h2>
          </div>
          <div className="mt-8 space-y-3">
            {d.items.map((c, i) => (
              <div key={i} className="flex items-start gap-4 rounded-xl border p-5" style={{ background: theme.cardBg, borderColor: theme.cardBorder }}>
                <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-full text-[12px] font-black" style={{ background: theme.capsLabel, color: theme.ctaText }}>{c.cifra}</div>
                <div className="flex-1">
                  <div className="text-[14px] font-black" style={{ color: theme.text }}>
                    {c.nombre}
                    <span className="ml-2 text-[11px] font-bold uppercase tracking-[0.08em]" style={{ color: theme.textMuted }}>· {c.rol}</span>
                  </div>
                  <p className="mt-1 text-[13.5px] italic leading-[1.55]" style={{ color: theme.textMuted }}>&ldquo;{c.cita}&rdquo;</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )
    }

    case 'sobre_mi_venta': {
      const d = block.data
      const overlineProps = subFieldProps(editor, 'overline', { color: theme.capsLabel })
      const nombreProps = subFieldProps(editor, 'nombre', { color: theme.text })
      const credProps = subFieldProps(editor, 'credenciales', { color: theme.capsLabel })
      const bioProps = subFieldProps(editor, 'bio', { color: theme.text })
      return (
        <div className="mx-auto max-w-3xl">
          <div className="text-center">
            <div {...overlineProps} className={`text-[10.5px] font-bold uppercase tracking-[0.16em] ${overlineProps.className ?? ''}`}>{d.overline}</div>
            <h3 {...nombreProps} className={`mt-3 text-[26px] font-black leading-[1.15] ${nombreProps.className ?? ''}`}>{d.nombre}</h3>
            <div {...credProps} className={`mt-2 text-[12px] font-bold uppercase tracking-[0.12em] ${credProps.className ?? ''}`}>{d.credenciales}</div>
          </div>
          <div className="mt-6 rounded-xl border p-6" style={{ background: theme.cardBg, borderColor: theme.cardBorder }}>
            <p {...bioProps} className={`whitespace-pre-line text-[14.5px] leading-[1.7] ${bioProps.className ?? ''}`}>{d.bio}</p>
          </div>
        </div>
      )
    }

    case 'pricing': {
      const d = block.data
      const overlineProps = subFieldProps(editor, 'overline', { color: theme.capsLabel })
      const tituloProps = subFieldProps(editor, 'titulo', { color: theme.text })
      const compareProps = subFieldProps(editor, 'precio_compare', { color: theme.textMuted })
      const principalProps = subFieldProps(editor, 'precio_principal', { color: theme.text })
      const unidadProps = subFieldProps(editor, 'unidad', { color: theme.textMuted })
      const earlyProps = subFieldProps(editor, 'early_bird', { background: theme.capsLabel, color: theme.ctaText })
      const ctaProps = subFieldProps(editor, 'cta_text')
      return (
        <div className="mx-auto max-w-2xl text-center">
          <div {...overlineProps} className={`text-[10.5px] font-bold uppercase tracking-[0.16em] ${overlineProps.className ?? ''}`}>{d.overline}</div>
          <h3 {...tituloProps} className={`mt-3 text-[26px] font-black leading-[1.2] sm:text-[34px] ${tituloProps.className ?? ''}`}>{d.titulo}</h3>
          <div className="mt-6 rounded-2xl border p-6 sm:p-8" style={{ background: theme.cardBg, borderColor: theme.cardBorder }}>
            {d.precio_compare && <div {...compareProps} className={`mb-1 text-[14px] font-bold line-through ${compareProps.className ?? ''}`}>{d.precio_compare}</div>}
            <div {...principalProps} className={`font-black leading-[1] ${isPublic ? 'text-[44px] sm:text-[64px]' : 'text-[40px] sm:text-[56px]'} ${principalProps.className ?? ''}`}>{d.precio_principal}</div>
            <div {...unidadProps} className={`mt-1 text-[12px] font-bold uppercase tracking-[0.12em] ${unidadProps.className ?? ''}`}>{d.unidad}</div>
            {d.early_bird && (
              <div {...earlyProps} className={`mx-auto mt-4 inline-block rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-[0.08em] ${earlyProps.className ?? ''}`}>🔥 {d.early_bird}</div>
            )}
            <ul className="mx-auto mt-6 max-w-md space-y-2 text-left">
              {d.highlights.map((h, i) => (
                <li key={i} className="text-[13.5px] leading-[1.55]" style={{ color: theme.text }}>{h}</li>
              ))}
            </ul>
            <div className="mt-7" {...ctaProps as React.HTMLAttributes<HTMLDivElement>}><CtaBtn theme={theme}>{d.cta_text}</CtaBtn></div>
            {d.payment_options.length > 0 && (
              <div className="mt-4 text-[11.5px]" style={{ color: theme.textMuted }}>{d.payment_options.join(' · ')}</div>
            )}
          </div>
        </div>
      )
    }

    case 'garantia_venta': {
      const d = block.data
      const badgeProps = subFieldProps(editor, 'badge', { background: theme.ctaBg, color: theme.ctaText })
      const tituloProps = subFieldProps(editor, 'titulo', { color: theme.text })
      const textoProps = subFieldProps(editor, 'texto', { color: theme.textMuted })
      return (
        <div className="mx-auto max-w-2xl text-center">
          <div {...badgeProps} className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] ${badgeProps.className ?? ''}`}>{d.badge}</div>
          <h3 {...tituloProps} className={`mt-5 text-[24px] font-black leading-[1.2] sm:text-[30px] ${tituloProps.className ?? ''}`}>{d.titulo}</h3>
          <p {...textoProps} className={`mx-auto mt-4 max-w-xl text-[14.5px] leading-[1.65] ${textoProps.className ?? ''}`}>{d.texto}</p>
        </div>
      )
    }

    case 'faq_venta': {
      const d = block.data
      return (
        <div className="mx-auto max-w-2xl">
          <div className="text-center">
            <CapsLabel theme={theme}>{d.overline}</CapsLabel>
            <h3 className="mt-3 text-[24px] font-black leading-[1.2] sm:text-[28px]" style={{ color: theme.text }}>{d.titulo}</h3>
          </div>
          <div className="mt-6 space-y-2.5">
            {d.items.map((q, i) => (
              <details key={i} className="rounded-lg border p-4" style={{ background: theme.cardBg, borderColor: theme.cardBorder }}>
                <summary className="cursor-pointer text-[13.5px] font-black" style={{ color: theme.text }}>{q.pregunta}</summary>
                <p className="mt-2.5 text-[13px] leading-[1.65]" style={{ color: theme.textMuted }}>{q.respuesta}</p>
              </details>
            ))}
          </div>
        </div>
      )
    }

    case 'cta_final_venta': {
      const d = block.data
      const overlineProps = subFieldProps(editor, 'overline', { color: theme.capsLabel })
      const tituloProps = subFieldProps(editor, 'titulo', { color: theme.text })
      const microProps = subFieldProps(editor, 'microcopy', { color: theme.textMuted })
      const ctaProps = subFieldProps(editor, 'cta_text')
      return (
        <div className="mx-auto max-w-2xl text-center">
          <div {...overlineProps} className={`text-[10.5px] font-bold uppercase tracking-[0.16em] ${overlineProps.className ?? ''}`}>{d.overline}</div>
          <h3 {...tituloProps} className={`mt-3 font-black leading-[1.15] ${isPublic ? 'text-[32px] sm:text-[44px]' : 'text-[28px] sm:text-[36px]'} ${tituloProps.className ?? ''}`}>{d.titulo}</h3>
          <p {...microProps} className={`mx-auto mt-4 max-w-md text-[14.5px] ${microProps.className ?? ''}`}>{d.microcopy}</p>
          <div className="mt-7" {...ctaProps as React.HTMLAttributes<HTMLDivElement>}><CtaBtn theme={theme}>{d.cta_text}</CtaBtn></div>
        </div>
      )
    }
  }
}

// ─── Helpers compartidos ───────────────────────────────────────────────────

/**
 * Devuelve props (style, onClick, className) para un sub-campo editable.
 * Cuando hay editor activo:
 *  - El campo se hace clicable y al click selecciona ese sub-elemento
 *  - Los estilos custom (font-size, color, etc.) se aplican como inline style
 *  - Si el campo está sub-seleccionado se le añade un ring azul
 *
 * Si no hay editor → no añade nada (variant='public').
 */
function subFieldProps(
  editor: BlockEditor | undefined,
  field: string,
  baseStyle: React.CSSProperties = {}
): { style: React.CSSProperties; onClick?: (e: React.MouseEvent) => void; className?: string; 'data-field'?: string } {
  if (!editor) return { style: baseStyle }
  const fs = editor.fieldStyles?.[field]
  const style: React.CSSProperties = { ...baseStyle }
  if (fs?.font_size) style.fontSize = `${fs.font_size}px`
  if (fs?.line_height) style.lineHeight = `${Number(fs.line_height) / 100}`
  if (fs?.font_family === 'custom' && fs.font_name) style.fontFamily = `'${fs.font_name}', inherit`
  else if (fs?.font_family === 'system') style.fontFamily = 'system-ui, sans-serif'
  if (fs?.letter_spacing) style.letterSpacing = `${fs.letter_spacing}px`
  if (fs?.font_weight) style.fontWeight = fs.font_weight
  if (fs?.color) style.color = fs.color
  if (fs?.bg_color) style.backgroundColor = fs.bg_color
  if (fs?.padding) {
    if (fs.padding.top) style.paddingTop = `${fs.padding.top}px`
    if (fs.padding.right) style.paddingRight = `${fs.padding.right}px`
    if (fs.padding.bottom) style.paddingBottom = `${fs.padding.bottom}px`
    if (fs.padding.left) style.paddingLeft = `${fs.padding.left}px`
  }
  if (fs?.margin) {
    if (fs.margin.top) style.marginTop = `${fs.margin.top}px`
    if (fs.margin.right) style.marginRight = `${fs.margin.right}px`
    if (fs.margin.bottom) style.marginBottom = `${fs.margin.bottom}px`
    if (fs.margin.left) style.marginLeft = `${fs.margin.left}px`
  }
  if (fs?.align) style.textAlign = fs.align
  const isSel = editor.subSelectedField === field
  return {
    style,
    onClick: (e) => { e.stopPropagation(); editor.onFieldClick(field) },
    className: `cursor-pointer relative transition-all ${isSel ? 'outline outline-2 outline-blue-500 outline-offset-4 rounded' : 'hover:outline hover:outline-1 hover:outline-blue-300 hover:outline-offset-2 rounded'}`,
    'data-field': field,
  }
}

function CapsLabel({ theme, children }: { theme: ResolvedTheme; children: React.ReactNode }) {
  return (
    <div className="text-[10.5px] font-bold uppercase tracking-[0.16em]" style={{ color: theme.capsLabel }}>
      {children}
    </div>
  )
}

function CtaBtn({ theme, children }: { theme: ResolvedTheme; children: React.ReactNode }) {
  return (
    <button className="rounded-md px-7 py-3.5 text-[13px] font-bold uppercase tracking-[0.08em] shadow-md" style={{ background: theme.ctaBg, color: theme.ctaText }}>
      {children}
    </button>
  )
}

function CaptureForm({
  theme,
  ctaText,
  microcopy = '100% gratuito · sin tarjeta · sin compromiso',
  isPublic = false,
  slug,
  onCapture,
}: {
  theme: ResolvedTheme
  ctaText: string
  microcopy?: string
  isPublic?: boolean
  slug?: string
  onCapture?: (data: { name: string; email: string; phone?: string }) => Promise<{ success: boolean; error?: string }>
}) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  // En el editor se renderiza estático (read-only) para no submitar accidentalmente.
  if (!isPublic) {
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

  if (done) {
    return (
      <div className="rounded-xl border p-6 text-center" style={{ background: theme.ctaBg, color: theme.ctaText, borderColor: theme.cardBorder }}>
        <div className="text-2xl">✓</div>
        <div className="mt-1 text-[16px] font-black">¡Tu plaza está reservada!</div>
        <p className="mt-2 text-[13px] opacity-80">Revisa tu email — te hemos enviado los detalles.</p>
      </div>
    )
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setPending(true)
    try {
      if (onCapture) {
        const res = await onCapture({ name, email, phone: phone || undefined })
        if (res.success) setDone(true)
        else setError(res.error ?? 'Error al enviar')
      } else if (slug) {
        // Fallback: import dinámico para no dependerlo en el editor
        const { captureLead } = await import('@/features/leads/services/captureLeadService')
        const res = await captureLead({ slug, full_name: name, email, phone: phone || undefined })
        if (res.success) setDone(true)
        else setError(res.error ?? 'Error al enviar')
      } else {
        setError('Slug no disponible')
      }
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={submit} className="mx-auto w-full max-w-md rounded-xl border p-4 backdrop-blur-sm" style={{ background: theme.formBg, borderColor: theme.formBorder }}>
      <div className="space-y-2">
        <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Tu nombre" className="w-full rounded-md border px-3.5 py-2.5 text-[14px] focus:outline-none" style={{ background: theme.formInputBg, color: theme.formInputText, borderColor: theme.formInputBorder }} />
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@email.com" className="w-full rounded-md border px-3.5 py-2.5 text-[14px] focus:outline-none" style={{ background: theme.formInputBg, color: theme.formInputText, borderColor: theme.formInputBorder }} />
        <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Tu teléfono (opcional)" className="w-full rounded-md border px-3.5 py-2.5 text-[14px] focus:outline-none" style={{ background: theme.formInputBg, color: theme.formInputText, borderColor: theme.formInputBorder }} />
        <button type="submit" disabled={pending} className="mt-1 w-full rounded-md py-3 text-[13px] font-black uppercase tracking-[0.08em] shadow-md transition-transform hover:scale-[1.02] disabled:opacity-60" style={{ background: theme.ctaBg, color: theme.ctaText }}>
          {pending ? 'Enviando…' : ctaText}
        </button>
      </div>
      {error && <p className="mt-2 text-center text-[12px]" style={{ color: theme.text }}>{error}</p>}
      <p className="mt-2.5 text-center text-[10.5px]" style={{ color: theme.formMicrocopy }}>{microcopy}</p>
    </form>
  )
}

function CountdownBlock({ label, target, theme }: { label: string; target: string | null; theme: ResolvedTheme }) {
  const [diff, setDiff] = useState<{ d: number; h: number; m: number; s: number } | null>(null)

  useEffect(() => {
    if (!target) {
      setDiff({ d: 2, h: 15, m: 43, s: 29 }) // demo estática
      return
    }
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
    <div className="mt-6">
      <div className="mb-2 text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: theme.capsLabel }}>{label}</div>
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
    if (u.hostname === 'youtu.be') {
      return `https://www.youtube.com/embed/${u.pathname.slice(1)}`
    }
    if (u.hostname.includes('vimeo.com')) {
      const id = u.pathname.split('/').filter(Boolean)[0]
      if (id) return `https://player.vimeo.com/video/${id}`
    }
    return url
  } catch {
    return url
  }
}
