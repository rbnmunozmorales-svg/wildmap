'use client'

import { useEffect, useRef, useState } from 'react'
import { FONT_LIBRARY } from '@/features/onboarding/components/FontPicker'
import type { ElementOverride } from '../../types'

/**
 * Barra de herramientas flotante estilo Canva.
 *
 * Aparece cuando el usuario selecciona un elemento de texto. Posicionada
 * de forma absoluta SOBRE el slide, anclada al borde superior del
 * elemento seleccionado.
 *
 * Cada control llama a `onChange` con un patch parcial. El parent
 * acumula y persiste con debounce.
 */

interface Props {
  /** Override actual del elemento seleccionado. */
  value: ElementOverride
  /** Default heredado del layout — se muestra como placeholder en los pickers. */
  defaultColor: string
  defaultFontFamily: string
  onChange: (patch: Partial<ElementOverride>) => void
  /** Posición absoluta sobre el viewport del editor — top/left en píxels. */
  anchorTop: number
  anchorLeft: number
  /** Cierra la barra (deselecciona). */
  onClose: () => void
}

const FONT_SIZES = [12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 44, 48, 56, 64, 72, 80, 96, 112, 128]
const COLOR_PRESETS = [
  '#000000', '#1F2937', '#6B7280', '#9CA3AF', '#D1D5DB', '#FFFFFF',
  '#7A1F2B', '#DC2626', '#EA580C', '#F59E0B', '#16A34A', '#0891B2',
  '#2563EB', '#7C3AED', '#DB2777', '#FBBF24',
]

export function FloatingToolbar({
  value,
  defaultColor,
  defaultFontFamily,
  onChange,
  anchorTop,
  anchorLeft,
  onClose,
}: Props) {
  const [openPanel, setOpenPanel] = useState<
    null | 'color' | 'bg' | 'font' | 'size' | 'case' | 'align'
  >(null)
  const wrapRef = useRef<HTMLDivElement>(null)

  // Cerrar paneles al click fuera de la barra (pero no del propio popover)
  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!wrapRef.current) return
      if (!wrapRef.current.contains(e.target as Node)) setOpenPanel(null)
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  // Atajos: Esc cierra, b/i/u toggleable
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null
      const isEditing =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable
      if (isEditing) return
      if (e.key === 'Escape') {
        if (openPanel) setOpenPanel(null)
        else onClose()
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault()
        onChange({ bold: !value.bold })
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'i') {
        e.preventDefault()
        onChange({ italic: !value.italic })
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'u') {
        e.preventDefault()
        onChange({ underline: !value.underline })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [value, onChange, onClose, openPanel])

  const currentColor = value.color ?? defaultColor
  const currentFont = value.fontFamily ?? defaultFontFamily
  const currentSize = value.fontSize ?? 0
  const currentAlign = value.align ?? 'left'
  const currentCase = value.case ?? 'none'

  return (
    <div
      ref={wrapRef}
      className="absolute z-50 flex items-stretch gap-0.5 rounded-md bg-neutral-900 p-1 shadow-2xl ring-1 ring-white/10"
      style={{
        top: Math.max(8, anchorTop - 48),
        left: Math.max(8, anchorLeft),
      }}
      onClick={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
    >
      {/* Color de texto */}
      <ToolbarPopButton
        title="Color del texto"
        active={openPanel === 'color'}
        onClick={() => setOpenPanel(openPanel === 'color' ? null : 'color')}
      >
        <span className="text-[14px] font-bold text-white">A</span>
        <span
          className="mt-0.5 h-1 w-3.5 rounded-sm"
          style={{ background: currentColor }}
        />
      </ToolbarPopButton>
      {openPanel === 'color' && (
        <ColorPopover
          value={currentColor}
          onChange={(c) => onChange({ color: c })}
        />
      )}

      {/* Color de fondo del elemento */}
      <ToolbarPopButton
        title="Color de fondo del elemento"
        active={openPanel === 'bg'}
        onClick={() => setOpenPanel(openPanel === 'bg' ? null : 'bg')}
      >
        <span className="text-[12px] text-white" aria-hidden>▢</span>
      </ToolbarPopButton>
      {openPanel === 'bg' && (
        <ColorPopover
          value={value.bg ?? '#FFFFFF'}
          onChange={(c) => onChange({ bg: c })}
          allowTransparent
          onClear={() => onChange({ bg: undefined })}
        />
      )}

      <Sep />

      {/* Tipografía */}
      <ToolbarPopButton
        title="Tipografía"
        active={openPanel === 'font'}
        onClick={() => setOpenPanel(openPanel === 'font' ? null : 'font')}
      >
        <span
          className="text-[12px] text-white"
          style={{ fontFamily: `'${currentFont}', sans-serif` }}
        >
          {currentFont.length > 8 ? currentFont.slice(0, 8) + '…' : currentFont}
        </span>
        <span className="ml-1 text-[10px] text-white/50">▾</span>
      </ToolbarPopButton>
      {openPanel === 'font' && (
        <FontPopover
          value={currentFont}
          onChange={(f) => onChange({ fontFamily: f })}
        />
      )}

      {/* Tamaño */}
      <ToolbarPopButton
        title="Tamaño"
        active={openPanel === 'size'}
        onClick={() => setOpenPanel(openPanel === 'size' ? null : 'size')}
      >
        <span className="text-[12px] text-white">
          {currentSize > 0 ? currentSize : '—'}
        </span>
        <span className="ml-1 text-[10px] text-white/50">▾</span>
      </ToolbarPopButton>
      {openPanel === 'size' && (
        <SizePopover
          value={currentSize}
          onChange={(n) => onChange({ fontSize: n })}
        />
      )}

      <Sep />

      {/* Bold / Italic / Underline */}
      <ToolbarBtn
        title="Negrita (⌘B)"
        active={!!value.bold}
        onClick={() => onChange({ bold: !value.bold })}
      >
        <span className="text-[13px] font-black text-white">B</span>
      </ToolbarBtn>
      <ToolbarBtn
        title="Cursiva (⌘I)"
        active={!!value.italic}
        onClick={() => onChange({ italic: !value.italic })}
      >
        <span className="text-[13px] italic text-white">I</span>
      </ToolbarBtn>
      <ToolbarBtn
        title="Subrayado (⌘U)"
        active={!!value.underline}
        onClick={() => onChange({ underline: !value.underline })}
      >
        <span className="text-[13px] text-white underline">U</span>
      </ToolbarBtn>

      <Sep />

      {/* Mayús / Minús / Capitalize */}
      <ToolbarPopButton
        title="Mayúsculas / minúsculas"
        active={openPanel === 'case'}
        onClick={() => setOpenPanel(openPanel === 'case' ? null : 'case')}
      >
        <span className="text-[12px] text-white">Aa</span>
        <span className="ml-1 text-[10px] text-white/50">▾</span>
      </ToolbarPopButton>
      {openPanel === 'case' && (
        <CasePopover
          value={currentCase}
          onChange={(c) => onChange({ case: c })}
        />
      )}

      {/* Alineación */}
      <ToolbarPopButton
        title="Alineación"
        active={openPanel === 'align'}
        onClick={() => setOpenPanel(openPanel === 'align' ? null : 'align')}
      >
        <AlignIcon align={currentAlign} />
        <span className="ml-1 text-[10px] text-white/50">▾</span>
      </ToolbarPopButton>
      {openPanel === 'align' && (
        <AlignPopover
          value={currentAlign}
          onChange={(a) => onChange({ align: a })}
        />
      )}
    </div>
  )
}

// ─── Sub-componentes ────────────────────────────────────────────────────────

function ToolbarBtn({
  children,
  onClick,
  active,
  title,
}: {
  children: React.ReactNode
  onClick: () => void
  active?: boolean
  title: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={`flex h-8 min-w-[32px] items-center justify-center rounded-sm px-2 transition ${
        active ? 'bg-garnet text-white' : 'text-white/90 hover:bg-white/10'
      }`}
    >
      {children}
    </button>
  )
}

function ToolbarPopButton({
  children,
  onClick,
  active,
  title,
}: {
  children: React.ReactNode
  onClick: () => void
  active?: boolean
  title: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={`flex h-8 min-w-[36px] flex-col items-center justify-center rounded-sm px-2 transition ${
        active ? 'bg-white/20 text-white' : 'text-white/90 hover:bg-white/10'
      }`}
    >
      {children}
    </button>
  )
}

function Sep() {
  return <span className="mx-0.5 my-1 w-px bg-white/15" />
}

function Popover({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute left-0 top-full z-50 mt-1 min-w-[220px] rounded-md border border-neutral-200 bg-white p-2 shadow-2xl">
      {children}
    </div>
  )
}

function ColorPopover({
  value,
  onChange,
  allowTransparent,
  onClear,
}: {
  value: string
  onChange: (c: string) => void
  allowTransparent?: boolean
  onClear?: () => void
}) {
  return (
    <Popover>
      <div className="grid grid-cols-8 gap-1">
        {allowTransparent && (
          <button
            type="button"
            onClick={() => onClear?.()}
            title="Sin fondo (transparente)"
            className="flex h-6 w-6 items-center justify-center rounded border border-neutral-300 bg-white text-[12px] text-neutral-400 hover:border-garnet"
          >
            ⊘
          </button>
        )}
        {COLOR_PRESETS.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => onChange(c)}
            title={c}
            className={`h-6 w-6 rounded border-2 transition ${
              value.toLowerCase() === c.toLowerCase()
                ? 'border-garnet shadow-sm'
                : 'border-neutral-200 hover:border-garnet/40'
            }`}
            style={{ background: c }}
          />
        ))}
      </div>
      <div className="mt-2 flex items-center gap-2">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-7 w-7 cursor-pointer rounded border border-neutral-200"
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 rounded border border-neutral-200 px-2 py-1 text-[12px] font-mono"
        />
      </div>
    </Popover>
  )
}

function FontPopover({
  value,
  onChange,
}: {
  value: string
  onChange: (f: string) => void
}) {
  // Preview live: aseguramos que las fuentes están cargadas (FontPicker
  // ya inyecta el <link> al global cuando se monta; aquí renderizamos
  // siempre con el style override para que se vea inline).
  return (
    <Popover>
      <div className="max-h-72 overflow-y-auto">
        {FONT_LIBRARY.map((f) => (
          <button
            key={f.name}
            type="button"
            onClick={() => onChange(f.name)}
            className={`flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-[13px] transition ${
              value === f.name
                ? 'bg-garnet-faint text-garnet-deep'
                : 'hover:bg-neutral-100'
            }`}
            style={{ fontFamily: `'${f.name}', sans-serif` }}
          >
            <span>{f.name}</span>
            {value === f.name && <span className="text-[10px] font-bold">✓</span>}
          </button>
        ))}
      </div>
    </Popover>
  )
}

function SizePopover({
  value,
  onChange,
}: {
  value: number
  onChange: (n: number) => void
}) {
  return (
    <Popover>
      <div className="grid max-h-72 grid-cols-3 gap-1 overflow-y-auto">
        {FONT_SIZES.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => onChange(s)}
            className={`rounded px-2 py-1.5 text-center text-[12px] font-bold transition ${
              value === s ? 'bg-garnet text-white' : 'hover:bg-neutral-100 text-neutral-700'
            }`}
          >
            {s}
          </button>
        ))}
      </div>
    </Popover>
  )
}

function CasePopover({
  value,
  onChange,
}: {
  value: NonNullable<ElementOverride['case']>
  onChange: (c: NonNullable<ElementOverride['case']>) => void
}) {
  const opts: Array<{ value: NonNullable<ElementOverride['case']>; label: string }> = [
    { value: 'none', label: 'Original (Aa)' },
    { value: 'upper', label: 'MAYÚSCULAS' },
    { value: 'lower', label: 'minúsculas' },
    { value: 'capitalize', label: 'Capitalizar' },
  ]
  return (
    <Popover>
      <div className="space-y-0.5">
        {opts.map((o) => (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className={`block w-full rounded px-2 py-1.5 text-left text-[12px] transition ${
              value === o.value
                ? 'bg-garnet-faint text-garnet-deep'
                : 'hover:bg-neutral-100 text-neutral-700'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </Popover>
  )
}

function AlignPopover({
  value,
  onChange,
}: {
  value: NonNullable<ElementOverride['align']>
  onChange: (a: NonNullable<ElementOverride['align']>) => void
}) {
  return (
    <Popover>
      <div className="flex gap-1">
        {(['left', 'center', 'right'] as const).map((a) => (
          <button
            key={a}
            type="button"
            onClick={() => onChange(a)}
            className={`flex h-9 flex-1 items-center justify-center rounded transition ${
              value === a
                ? 'bg-garnet text-white'
                : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-700'
            }`}
            title={a === 'left' ? 'Izquierda' : a === 'center' ? 'Centro' : 'Derecha'}
          >
            <AlignIcon align={a} />
          </button>
        ))}
      </div>
    </Popover>
  )
}

function AlignIcon({ align }: { align: 'left' | 'center' | 'right' }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden>
      <rect x="1" y="2" width="12" height="1.5" rx="0.5" />
      <rect
        x={align === 'left' ? 1 : align === 'center' ? 3 : 5}
        y="5"
        width="8"
        height="1.5"
        rx="0.5"
      />
      <rect x="1" y="8" width="12" height="1.5" rx="0.5" />
      <rect
        x={align === 'left' ? 1 : align === 'center' ? 4 : 7}
        y="11"
        width="6"
        height="1.5"
        rx="0.5"
      />
    </svg>
  )
}
