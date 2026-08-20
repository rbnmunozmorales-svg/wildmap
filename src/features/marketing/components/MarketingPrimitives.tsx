/**
 * Primitivas reutilizables del design system de marketing.
 *
 * Fuente de verdad: docs/Design/DESIGN_SYSTEM.md
 */
'use client'

import { motion } from 'framer-motion'
import type React from 'react'

/* ─── Paleta ────────────────────────────────────────────────────── */

export const PALETTE = {
  pageBg: '#F0EBE1',
  sectionAlt: '#EAE3D2',
  salvajeDeep: '#6B1A1A',
  salvajeBorder: '#7B2D2D',
  salvajeRose: '#A85565',
  salvajeInk: '#2A1F1B',
  cardCream: '#DCCFB4',
  subtitleGray: '#5C5249',
  hairline: 'rgba(36, 75, 75,0.12)',
  hairlineSoft: 'rgba(36, 75, 75,0.08)',
  hairlineDark: 'rgba(255,235,210,0.12)',
  darkSalvaje: '#1F0E0E',
  darkSalvajeSoft: '#2A1518',
  warmGlow: 'rgba(90, 154, 154,0.40)',
} as const

/* ─── Tipografía ─────────────────────────────────────────────────── */

export const FONT_SERIF = "'Playfair Display', Georgia, serif"
export const FONT_SANS = "'Inter', system-ui, sans-serif"

/* ─── Motion primitives ──────────────────────────────────────────── */

export const FADE_UP = {
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
  transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] as const },
}

export const SCALE_IN = {
  initial: { opacity: 0, scale: 0.96 },
  whileInView: { opacity: 1, scale: 1 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.65, ease: [0.16, 1, 0.3, 1] as const },
}

/* ─── Eyebrow ───────────────────────────────────────────────────── */

export function Eyebrow({
  children,
  inverted = false,
  withSparkle = false,
}: {
  children: React.ReactNode
  inverted?: boolean
  withSparkle?: boolean
}) {
  return (
    <p
      className="inline-flex items-center gap-2"
      style={{
        fontFamily: FONT_SANS,
        fontSize: '11px',
        fontWeight: 600,
        letterSpacing: '0.14em',
        textTransform: 'uppercase',
        color: inverted ? 'rgba(240,235,225,0.7)' : PALETTE.salvajeDeep,
        opacity: inverted ? 1 : 0.78,
      }}
    >
      {withSparkle && (
        <span style={{ color: PALETTE.salvajeRose, fontSize: '13px' }}>✦</span>
      )}
      {children}
    </p>
  )
}

/* ─── Section title ─────────────────────────────────────────────── */

export function SectionTitle({
  children,
  size = 'lg',
  inverted = false,
  className = '',
}: {
  children: React.ReactNode
  size?: 'md' | 'lg' | 'xl' | 'xxl'
  inverted?: boolean
  className?: string
}) {
  const sizes = {
    md: 'clamp(1.7rem, 3.4vw, 2.3rem)',
    lg: 'clamp(2rem, 4vw, 2.8rem)',
    xl: 'clamp(2.4rem, 5.4vw, 4rem)',
    xxl: 'clamp(2.8rem, 7vw, 5.4rem)',
  }
  return (
    <h2
      className={className}
      style={{
        fontFamily: FONT_SERIF,
        fontWeight: 600,
        color: inverted ? PALETTE.pageBg : PALETTE.salvajeDeep,
        fontSize: sizes[size],
        lineHeight: 1.05,
        letterSpacing: '-0.025em',
      }}
    >
      {children}
    </h2>
  )
}

/* ─── Accent — palabra italic ────────────────────────────────────── */

export function Accent({
  children,
  inverted = false,
}: {
  children: React.ReactNode
  inverted?: boolean
}) {
  return (
    <em
      style={{
        fontFamily: FONT_SERIF,
        fontStyle: 'italic',
        fontWeight: 500,
        color: inverted ? PALETTE.salvajeRose : PALETTE.salvajeDeep,
      }}
    >
      {children}
    </em>
  )
}

/* ─── Ambient blobs — para el hero ───────────────────────────────── */

export function AmbientBlobs({
  variant = 'dark',
}: {
  variant?: 'dark' | 'light'
}) {
  const colors =
    variant === 'dark'
      ? ['rgba(90, 154, 154,0.45)', 'rgba(36, 75, 75,0.55)']
      : ['rgba(90, 154, 154,0.20)', 'rgba(36, 75, 75,0.18)']

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{ zIndex: 0 }}
    >
      <motion.div
        className="absolute"
        style={{
          left: '-12%',
          top: '-15%',
          width: '55vmax',
          height: '55vmax',
          borderRadius: '50%',
          background: `radial-gradient(circle, ${colors[0]} 0%, transparent 65%)`,
          filter: 'blur(60px)',
        }}
        animate={{
          x: [0, 60, -20, 0],
          y: [0, -40, 20, 0],
          scale: [1, 1.08, 0.96, 1],
        }}
        transition={{
          duration: 18,
          repeat: Infinity,
          repeatType: 'mirror',
          ease: 'easeInOut',
        }}
      />
      <motion.div
        className="absolute"
        style={{
          right: '-15%',
          bottom: '-18%',
          width: '60vmax',
          height: '60vmax',
          borderRadius: '50%',
          background: `radial-gradient(circle, ${colors[1]} 0%, transparent 65%)`,
          filter: 'blur(75px)',
        }}
        animate={{
          x: [0, -40, 30, 0],
          y: [0, 30, -10, 0],
          scale: [1, 0.95, 1.05, 1],
        }}
        transition={{
          duration: 22,
          repeat: Infinity,
          repeatType: 'mirror',
          ease: 'easeInOut',
        }}
      />
    </div>
  )
}

/* ─── Stat counter ──────────────────────────────────────────────── */

export function StatCounter({
  value,
  label,
  inverted = false,
}: {
  value: string
  label: string
  inverted?: boolean
}) {
  return (
    <motion.div {...FADE_UP} className="flex flex-col items-center text-center">
      <div
        style={{
          fontFamily: FONT_SERIF,
          fontWeight: 700,
          fontSize: 'clamp(2.4rem, 5vw, 3.8rem)',
          lineHeight: 1,
          letterSpacing: '-0.03em',
          color: inverted ? PALETTE.pageBg : PALETTE.salvajeDeep,
        }}
      >
        {value}
      </div>
      <div
        className="mt-2"
        style={{
          fontFamily: FONT_SANS,
          fontSize: '11.5px',
          fontWeight: 600,
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
          color: inverted
            ? 'rgba(240,235,225,0.65)'
            : PALETTE.subtitleGray,
        }}
      >
        {label}
      </div>
    </motion.div>
  )
}

/* ─── Marquee horizontal ────────────────────────────────────────── */

export function MarqueeRow({
  items,
  duration = 38,
  inverted = false,
}: {
  items: string[]
  duration?: number
  inverted?: boolean
}) {
  // Duplicamos los items para crear loop infinito sin saltos
  const doubled = [...items, ...items]
  const color = inverted
    ? 'rgba(240,235,225,0.75)'
    : PALETTE.salvajeDeep
  const dotColor = inverted
    ? 'rgba(90, 154, 154,0.85)'
    : PALETTE.salvajeRose

  return (
    <div
      className="overflow-hidden"
      style={{
        borderTop: `1px solid ${inverted ? PALETTE.hairlineDark : PALETTE.hairline}`,
        borderBottom: `1px solid ${inverted ? PALETTE.hairlineDark : PALETTE.hairline}`,
        paddingTop: '18px',
        paddingBottom: '18px',
      }}
    >
      <motion.div
        className="flex whitespace-nowrap"
        animate={{ x: ['0%', '-50%'] }}
        transition={{
          duration,
          repeat: Infinity,
          ease: 'linear',
        }}
      >
        {doubled.map((text, i) => (
          <div key={i} className="flex items-center gap-6 pr-6">
            <span
              style={{
                fontFamily: FONT_SERIF,
                fontWeight: 500,
                fontSize: 'clamp(1.4rem, 2.4vw, 2rem)',
                letterSpacing: '-0.015em',
                color,
              }}
            >
              {text}
            </span>
            <span style={{ color: dotColor, fontSize: '20px' }}>✦</span>
          </div>
        ))}
      </motion.div>
    </div>
  )
}

/* ─── CTA Halo Button ────────────────────────────────────────────── */

export function CTAHaloButton({
  href,
  children,
  size = 'lg',
  variant = 'solid',
  inverted = false,
}: {
  href: string
  children: React.ReactNode
  size?: 'md' | 'lg' | 'xl'
  variant?: 'solid' | 'outline'
  inverted?: boolean
}) {
  const sizes = {
    md: { px: '20px', py: '11px', fs: '13.5px' },
    lg: { px: '26px', py: '14px', fs: '14.5px' },
    xl: { px: '32px', py: '17px', fs: '16px' },
  }
  const s = sizes[size]

  const solidBg = inverted ? PALETTE.pageBg : PALETTE.salvajeDeep
  const solidText = inverted ? PALETTE.salvajeDeep : '#FFFFFF'

  if (variant === 'outline') {
    return (
      <a
        href={href}
        className="inline-flex items-center justify-center rounded-md font-semibold transition-opacity hover:opacity-85"
        style={{
          background: 'transparent',
          color: inverted ? PALETTE.pageBg : PALETTE.salvajeDeep,
          border: `1px solid ${inverted ? 'rgba(240,235,225,0.32)' : PALETTE.hairline}`,
          padding: `${s.py} ${s.px}`,
          fontSize: s.fs,
          textDecoration: 'none',
          letterSpacing: '-0.005em',
        }}
      >
        {children}
      </a>
    )
  }

  return (
    <a
      href={href}
      className="group relative inline-flex items-center justify-center rounded-md font-semibold transition-transform hover:scale-[1.02]"
      style={{
        backgroundColor: solidBg,
        color: solidText,
        padding: `${s.py} ${s.px}`,
        fontSize: s.fs,
        textDecoration: 'none',
        letterSpacing: '-0.005em',
        boxShadow: inverted
          ? `0 24px 50px -22px ${PALETTE.warmGlow}, 0 6px 20px -12px rgba(255,255,255,0.18)`
          : '0 18px 40px -22px rgba(36, 75, 75,0.55)',
      }}
    >
      {children}
    </a>
  )
}

/* ─── Bento card ─────────────────────────────────────────────────── */

export function BentoCard({
  icon,
  title,
  description,
  span = 'md',
  variant = 'cream',
  visual,
}: {
  icon: React.ReactNode
  title: string
  description: string
  span?: 'sm' | 'md' | 'lg' | 'wide' | 'tall'
  variant?: 'cream' | 'dark' | 'rose'
  visual?: React.ReactNode
}) {
  const spanClass = {
    sm: 'col-span-1 row-span-1',
    md: 'col-span-1 row-span-1 sm:col-span-1',
    lg: 'col-span-1 row-span-1 sm:col-span-2',
    wide: 'col-span-1 row-span-1 sm:col-span-2 lg:col-span-2',
    tall: 'col-span-1 row-span-2',
  }[span]

  // Liquid Glass variants — translúcidos sobre el gradiente warm del body.
  const isDark = variant === 'dark'
  const isRose = variant === 'rose'
  const bg = isDark
    ? 'rgba(31, 14, 14, 0.78)'
    : isRose
      ? 'rgba(220, 207, 180, 0.65)'
      : 'rgba(253, 250, 247, 0.62)'
  const fg = isDark ? PALETTE.pageBg : PALETTE.salvajeDeep
  const muted = isDark
    ? 'rgba(240,235,225,0.72)'
    : PALETTE.subtitleGray
  const border = isDark
    ? 'rgba(255, 235, 210, 0.18)'
    : 'rgba(255, 255, 255, 0.45)'
  const shadow = isDark
    ? '0 16px 40px -16px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,235,210,0.22)'
    : '0 12px 36px -12px rgba(36, 75, 75,0.12), inset 0 1px 0 rgba(255,255,255,0.70)'

  return (
    <motion.div
      {...FADE_UP}
      className={`relative flex flex-col overflow-hidden ${spanClass}`}
      style={{
        background: bg,
        backdropFilter: 'blur(22px) saturate(180%)',
        WebkitBackdropFilter: 'blur(22px) saturate(180%)',
        border: `1px solid ${border}`,
        borderRadius: '18px',
        padding: '28px 26px',
        boxShadow: shadow,
      }}
    >
      <div
        style={{
          width: '40px',
          height: '40px',
          borderRadius: '10px',
          backgroundColor:
            variant === 'dark'
              ? 'rgba(255,235,210,0.10)'
              : 'rgba(36, 75, 75,0.08)',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: '20px',
          color: fg,
        }}
      >
        {icon}
      </div>
      <h3
        style={{
          fontFamily: FONT_SERIF,
          fontWeight: 600,
          color: fg,
          fontSize: span === 'wide' || span === 'tall' ? '20px' : '17px',
          lineHeight: 1.2,
          letterSpacing: '-0.015em',
        }}
      >
        {title}
      </h3>
      <p
        className="mt-2"
        style={{
          fontFamily: FONT_SANS,
          fontSize: '13.5px',
          fontWeight: 400,
          color: muted,
          lineHeight: 1.55,
        }}
      >
        {description}
      </p>
      {visual && <div className="mt-5 flex-1">{visual}</div>}
    </motion.div>
  )
}
