'use client'

import { useState } from 'react'

/**
 * FAQ acordeón de la landing pública. Cada item se expande al
 * pulsar el chevron. Solo uno abierto a la vez para mantener la
 * UI limpia.
 */

const GARNET_DEEP = '#6B1A1A'
const GARNET_BORDER = '#7B2D2D'
const SUBTITLE_GRAY = '#6E6258'

const fontSerif = "'Playfair Display', Georgia, serif"
const fontSans = "'Inter', 'Lato', system-ui, sans-serif"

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
        border: `1.5px solid ${GARNET_BORDER}`,
        borderRadius: '16px',
        backgroundColor: '#FFFFFF',
        overflow: 'hidden',
      }}
    >
      {items.map((item, i) => {
        const isOpen = openIdx === i
        const isLast = i === items.length - 1
        return (
          <div
            key={i}
            style={{
              borderBottom: isLast ? 'none' : '1px solid #EFE5D2',
            }}
          >
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? null : i)}
              className="flex w-full items-start justify-between gap-4 p-5 text-left transition-colors"
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <span
                style={{
                  fontFamily: fontSerif,
                  fontWeight: 700,
                  fontSize: '15.5px',
                  color: GARNET_DEEP,
                  lineHeight: 1.35,
                  flex: 1,
                }}
              >
                {item.q}
              </span>
              <span
                aria-hidden
                style={{
                  fontSize: '14px',
                  color: GARNET_DEEP,
                  transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.2s ease',
                  flexShrink: 0,
                  marginTop: 2,
                }}
              >
                ▾
              </span>
            </button>
            {isOpen && (
              <div className="px-5 pb-5 pt-0">
                <p
                  style={{
                    fontFamily: fontSans,
                    fontSize: '14px',
                    fontWeight: 400,
                    color: SUBTITLE_GRAY,
                    lineHeight: 1.65,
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
