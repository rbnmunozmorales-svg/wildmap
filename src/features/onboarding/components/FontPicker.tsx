'use client'

import { useState, useMemo, useEffect } from 'react'

interface FontOption {
  name: string
  category: 'serif' | 'sans' | 'display' | 'mono' | 'script'
}

/** ~40 Google Fonts curadas para marcas. */
export const FONT_LIBRARY: readonly FontOption[] = [
  // Sans (modernas y neutras)
  { name: 'Inter', category: 'sans' },
  { name: 'Lato', category: 'sans' },
  { name: 'Poppins', category: 'sans' },
  { name: 'Montserrat', category: 'sans' },
  { name: 'DM Sans', category: 'sans' },
  { name: 'Open Sans', category: 'sans' },
  { name: 'Roboto', category: 'sans' },
  { name: 'Nunito', category: 'sans' },
  { name: 'Work Sans', category: 'sans' },
  { name: 'Manrope', category: 'sans' },
  { name: 'Plus Jakarta Sans', category: 'sans' },
  { name: 'Space Grotesk', category: 'sans' },
  { name: 'IBM Plex Sans', category: 'sans' },
  // Serif editoriales
  { name: 'Playfair Display', category: 'serif' },
  { name: 'Merriweather', category: 'serif' },
  { name: 'Lora', category: 'serif' },
  { name: 'Cormorant Garamond', category: 'serif' },
  { name: 'EB Garamond', category: 'serif' },
  { name: 'Libre Caslon Text', category: 'serif' },
  { name: 'DM Serif Display', category: 'serif' },
  { name: 'Crimson Pro', category: 'serif' },
  { name: 'Fraunces', category: 'serif' },
  // Display / impacto
  { name: 'Archivo Black', category: 'display' },
  { name: 'Bebas Neue', category: 'display' },
  { name: 'Anton', category: 'display' },
  { name: 'League Spartan', category: 'display' },
  { name: 'Oswald', category: 'display' },
  { name: 'Alfa Slab One', category: 'display' },
  { name: 'Passion One', category: 'display' },
  // Script / caligráficas
  { name: 'Great Vibes', category: 'script' },
  { name: 'Dancing Script', category: 'script' },
  { name: 'Pacifico', category: 'script' },
  { name: 'Caveat', category: 'script' },
  { name: 'Sacramento', category: 'script' },
  { name: 'Shadows Into Light', category: 'script' },
  // Mono (técnicas / código)
  { name: 'JetBrains Mono', category: 'mono' },
  { name: 'DM Mono', category: 'mono' },
  { name: 'Space Mono', category: 'mono' },
  { name: 'IBM Plex Mono', category: 'mono' },
]

const CATEGORY_LABELS: Record<FontOption['category'], string> = {
  sans: 'Sin serif',
  serif: 'Serif',
  display: 'Impacto',
  script: 'Caligrafía',
  mono: 'Mono',
}

interface Props {
  value: string
  onChange: (font: string) => void
}

export function FontPicker({ value, onChange }: Props) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<FontOption['category'] | 'all'>('all')

  // Inyecta <link> de todas las fuentes una sola vez (para preview)
  useEffect(() => {
    const href = `https://fonts.googleapis.com/css2?${FONT_LIBRARY.map(
      (f) => `family=${f.name.replace(/ /g, '+')}:wght@400;700`
    ).join('&')}&display=swap`
    if (!document.querySelector(`link[href="${href}"]`)) {
      const link = document.createElement('link')
      link.rel = 'stylesheet'
      link.href = href
      document.head.appendChild(link)
    }
  }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return FONT_LIBRARY.filter((f) => {
      if (filter !== 'all' && f.category !== filter) return false
      if (q && !f.name.toLowerCase().includes(q)) return false
      return true
    })
  }, [query, filter])

  return (
    <div>
      {/* Search + filtro categoría */}
      <div className="mb-3 space-y-2">
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
            🔍
          </span>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder='Prueba con "Playfair" o "Lato"'
            className="block w-full rounded-md border border-neutral-200 bg-neutral-50 py-2 pl-9 pr-3 text-[13px] focus:border-salvaje focus:bg-white focus:outline-none focus:ring-1 focus:ring-salvaje"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'sans', 'serif', 'display', 'script', 'mono'] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setFilter(c)}
              className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold transition-all ${
                filter === c
                  ? 'bg-salvaje text-white'
                  : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
              }`}
            >
              {c === 'all' ? 'Todas' : CATEGORY_LABELS[c]}
            </button>
          ))}
        </div>
      </div>

      {/* Lista scrollable con preview */}
      <div className="max-h-80 overflow-y-auto rounded-md border border-neutral-200 bg-white">
        {filtered.length === 0 && (
          <div className="p-4 text-center text-[12px] text-neutral-400">
            Sin resultados. Prueba otro nombre.
          </div>
        )}
        {filtered.map((f) => {
          const isSelected = f.name === value
          return (
            <button
              key={f.name}
              type="button"
              onClick={() => onChange(f.name)}
              className={`flex w-full items-center justify-between gap-3 border-b border-neutral-100 px-3 py-2.5 text-left transition-colors last:border-b-0 ${
                isSelected ? 'bg-salvaje-faint' : 'hover:bg-neutral-50'
              }`}
            >
              <div
                className="flex-1 truncate text-[15px] font-bold text-neutral-900"
                style={{ fontFamily: `'${f.name}', sans-serif` }}
              >
                {f.name}
              </div>
              <div
                className="text-[15px] text-neutral-400"
                style={{ fontFamily: `'${f.name}', sans-serif` }}
              >
                AaBbCc 123
              </div>
              {isSelected && (
                <span className="text-[10px] font-bold text-salvaje">✓</span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
