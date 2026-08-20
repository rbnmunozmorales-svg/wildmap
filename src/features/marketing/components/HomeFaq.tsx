'use client'

import { useState } from 'react'

/**
 * FAQ acordeón profesional. Borde fino, divisores sutiles, tipografía
 * sans para preguntas (más legible y serio que Playfair). Chevron SVG
 * en vez de carácter ▾.
 */

const SALVAJE_DEEP = '#6B1A1A'
const SUBTITLE_GRAY = '#5C5249'

const fontSans = "'Inter', system-ui, sans-serif"

interface FaqItem {
  q: string
  a: string
}

interface Props {
  items: FaqItem[]
}

export function HomeFaq({ items }: Props) {
  const [openIdx, setOpenIdx] = useState<number | null>(0)

  return (
    <div
      style={{
        borderTop: '1px solid rgba(36, 75, 75,0.12)',
      }}
    >
      {items.map((item, i) => {
        const isOpen = openIdx === i
        return (
          <div
            key={i}
            style={{
              borderBottom: '1px solid rgba(36, 75, 75,0.12)',
            }}
          >
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? null : i)}
              className="flex w-full items-center justify-between gap-4 py-5 text-left transition-colors"
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <span
                style={{
                  fontFamily: fontSans,
                  fontWeight: 500,
                  fontSize: '15px',
                  color: SALVAJE_DEEP,
                  lineHeight: 1.4,
                  flex: 1,
                  letterSpacing: '-0.005em',
                }}
              >
                {item.q}
              </span>
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke={SALVAJE_DEEP}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
                style={{
                  transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.18s ease',
                  flexShrink: 0,
                }}
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>
            {isOpen && (
              <div className="pb-5">
                <p
                  style={{
                    fontFamily: fontSans,
                    fontSize: '14px',
                    fontWeight: 400,
                    color: SUBTITLE_GRAY,
                    lineHeight: 1.65,
                    maxWidth: '60ch',
                  }}
                >
                  {item.a}
                </p>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
