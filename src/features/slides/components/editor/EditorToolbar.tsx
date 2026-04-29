'use client'

import { useEffect, useRef, useState } from 'react'
import { FONT_LIBRARY } from '@/features/onboarding/components/FontPicker'
import type { ElementOverride } from '../../types'

/**
 * Toolbar fija horizontal estilo Canva. Siempre visible cuando hay un
 * elemento seleccionado (text/image). Se renderiza ARRIBA del slide
 * stage (no anclada al elemento como la antigua FloatingToolbar).
 *
 * Recibe el estilo "computado" del elemento seleccionado (o de la
 * selección de texto si la hay) y dispara callbacks parciales:
 *
 *   - `onStyle(patch)` → aplica el estilo a la SELECCIÓN de texto si
 *     existe, o al elemento entero si no hay selección.
 *   - `onElement` → acciones a nivel elemento (duplicate, delete, z).
 */

export interface ToolbarStyle {
  fontFamily?: string
  fontSize?: number
  color?: string
  bold?: boolean
  italic?: boolean
  underline?: boolean
  strike?: boolean
  align?: 'left' | 'center' | 'right' | 'justify'
  case?: 'none' | 'upper' | 'lower' | 'capitalize'
  lineHeight?: number
  listStyle?: 'none' | 'bullet' | 'number'
  shadow?: boolean
}

export interface ToolbarElementActions {
  onDuplicate: () => void
  onDelete: () => void
  onBringFront: () => void
  onSendBack: () => void
  /** True si el elemento seleccionado puede borrarse / duplicarse.
   *  Title y body NO pueden eliminarse — son slots fijos. */
  canDelete: boolean
}

interface Props {
  style: ToolbarStyle
  selectedKind: 'text' | 'image' | null
  onStyle: (patch: ToolbarStyle) => void
  actions: ToolbarElementActions
}

const FONT_SIZES = [
  10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 44, 48, 56, 64, 72, 80, 96, 112, 128,
]

const COLOR_PRESETS = [
  '#000000', '#1F2937', '#6B7280', '#9CA3AF', '#D1D5DB', '#FFFFFF',
  '#7A1F2B', '#DC2626', '#EA580C', '#F59E0B', '#16A34A', '#0891B2',
  '#2563EB', '#7C3AED', '#DB2777', '#FBBF24',
]

export function EditorToolbar({ style, selectedKind, onStyle, actions }: Props) {
  const [openPanel, setOpenPanel] = useState<
    | null
    | 'font'
    | 'size'
    | 'color'
    | 'case'
    | 'align'
    | 'list'
    | 'lineHeight'
    | 'effects'
    | 'order'
  >(null)
  const ref = useRef<HTMLDivElement>(null)
  const isText = selectedKind === 'text'
  const disabled = !selectedKind

  // Cerrar panel abierto al click fuera
  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!ref.current) return
      if (!ref.current.contains(e.target as Node)) setOpenPanel(null)
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  return (
    <div
      ref={ref}
      className="relative z-30 flex h-12 w-full items-center gap-1 overflow-x-auto rounded-md border border-neutral-200 bg-white px-2 shadow-[0_2px_8px_rgba(0,0,0,0.06)]"
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      {!selectedKind && (
        <div className="flex h-full items-center px-3 text-[12px] text-neutral-400">
          Selecciona un elemento de la slide para editarlo
        </div>
      )}

      {/* ─── Tipografía ─── */}
      {isText && (
        <>
          <ToolbarButton
            disabled={disabled}
            active={openPanel === 'font'}
            onClick={() => setOpenPanel(openPanel === 'font' ? null : 'font')}
            title="Tipografía"
            wide
          >
            <span
              className="truncate text-[13px]"
              style={{ fontFamily: `'${style.fontFamily ?? 'Inter'}', sans-serif` }}
            >
              {style.fontFamily ?? 'Inter'}
            </span>
            <Caret />
          </ToolbarButton>
          {openPanel === 'font' && (
            <Popover>
              <div className="max-h-80 w-72 overflow-y-auto">
                {FONT_LIBRARY.map((f) => (
                  <button
                    key={f.name}
                    type="button"
                    onClick={() => {
                      onStyle({ fontFamily: f.name })
                      setOpenPanel(null)
                    }}
                    className={`flex w-full items-center justify-between rounded px-3 py-2 text-left text-[14px] transition ${
                      style.fontFamily === f.name
                        ? 'bg-garnet-faint text-garnet-deep'
                        : 'hover:bg-neutral-100'
                    }`}
                    style={{ fontFamily: `'${f.name}', sans-serif` }}
                  >
                    <span>{f.name}</span>
                    {style.fontFamily === f.name && (
                      <span className="text-[10px] font-bold">✓</span>
                    )}
                  </button>
                ))}
              </div>
            </Popover>
          )}

          {/* ─── Tamaño con +/- ─── */}
          <FontSizeControl
            value={style.fontSize}
            open={openPanel === 'size'}
            onOpen={() => setOpenPanel(openPanel === 'size' ? null : 'size')}
            onClose={() => setOpenPanel(null)}
            onChange={(n) => onStyle({ fontSize: n })}
          />

          <Sep />

          {/* ─── Color de texto ─── */}
          <ToolbarButton
            disabled={disabled}
            active={openPanel === 'color'}
            onClick={() => setOpenPanel(openPanel === 'color' ? null : 'color')}
            title="Color del texto"
          >
            <span className="flex flex-col items-center justify-center">
              <span className="text-[14px] font-bold leading-none text-neutral-700">A</span>
              <span
                className="mt-0.5 h-1.5 w-4 rounded-sm"
                style={{ background: style.color ?? '#1F2937' }}
              />
            </span>
          </ToolbarButton>
          {openPanel === 'color' && (
            <ColorPopover
              value={style.color ?? '#1F2937'}
              onChange={(c) => {
                onStyle({ color: c })
              }}
              onClose={() => setOpenPanel(null)}
            />
          )}

          <Sep />

          {/* ─── B / I / U / S ─── */}
          <ToolbarButton
            disabled={disabled}
            active={!!style.bold}
            onClick={() => onStyle({ bold: !style.bold })}
            title="Negrita (⌘B)"
          >
            <span className="text-[14px] font-black text-neutral-700">B</span>
          </ToolbarButton>
          <ToolbarButton
            disabled={disabled}
            active={!!style.italic}
            onClick={() => onStyle({ italic: !style.italic })}
            title="Cursiva (⌘I)"
          >
            <span className="text-[14px] italic text-neutral-700">I</span>
          </ToolbarButton>
          <ToolbarButton
            disabled={disabled}
            active={!!style.underline}
            onClick={() => onStyle({ underline: !style.underline })}
            title="Subrayado (⌘U)"
          >
            <span className="text-[14px] text-neutral-700 underline">U</span>
          </ToolbarButton>
          <ToolbarButton
            disabled={disabled}
            active={!!style.strike}
            onClick={() => onStyle({ strike: !style.strike })}
            title="Tachado"
          >
            <span className="text-[14px] text-neutral-700 line-through">S</span>
          </ToolbarButton>

          <Sep />

          {/* ─── Mayús / Minús / Capitalize ─── */}
          <ToolbarButton
            disabled={disabled}
            active={openPanel === 'case'}
            onClick={() => setOpenPanel(openPanel === 'case' ? null : 'case')}
            title="Mayúsculas / minúsculas"
          >
            <span className="text-[13px] font-bold text-neutral-700">aA</span>
            <Caret />
          </ToolbarButton>
          {openPanel === 'case' && (
            <Popover>
              <div className="w-44 space-y-0.5">
                {(
                  [
                    { v: 'none' as const, label: 'Original' },
                    { v: 'upper' as const, label: 'MAYÚSCULAS' },
                    { v: 'lower' as const, label: 'minúsculas' },
                    { v: 'capitalize' as const, label: 'Capitalizar' },
                  ]
                ).map((o) => (
                  <button
                    key={o.v}
                    type="button"
                    onClick={() => {
                      onStyle({ case: o.v })
                      setOpenPanel(null)
                    }}
                    className={`block w-full rounded px-3 py-1.5 text-left text-[13px] transition ${
                      (style.case ?? 'none') === o.v
                        ? 'bg-garnet-faint text-garnet-deep'
                        : 'hover:bg-neutral-100'
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </Popover>
          )}

          {/* ─── Alineación ─── */}
          <ToolbarButton
            disabled={disabled}
            active={openPanel === 'align'}
            onClick={() => setOpenPanel(openPanel === 'align' ? null : 'align')}
            title="Alineación"
          >
            <AlignIcon align={style.align ?? 'left'} />
            <Caret />
          </ToolbarButton>
          {openPanel === 'align' && (
            <Popover>
              <div className="flex gap-1">
                {(['left', 'center', 'right', 'justify'] as const).map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => {
                      onStyle({ align: a })
                      setOpenPanel(null)
                    }}
                    className={`flex h-9 w-10 items-center justify-center rounded transition ${
                      (style.align ?? 'left') === a
                        ? 'bg-garnet text-white'
                        : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                    }`}
                    title={
                      a === 'left'
                        ? 'Izquierda'
                        : a === 'center'
                          ? 'Centro'
                          : a === 'right'
                            ? 'Derecha'
                            : 'Justificado'
                    }
                  >
                    <AlignIcon align={a} />
                  </button>
                ))}
              </div>
            </Popover>
          )}

          {/* ─── Listas ─── */}
          <ToolbarButton
            disabled={disabled}
            active={openPanel === 'list'}
            onClick={() => setOpenPanel(openPanel === 'list' ? null : 'list')}
            title="Listas"
          >
            <ListIcon kind={style.listStyle ?? 'bullet'} />
            <Caret />
          </ToolbarButton>
          {openPanel === 'list' && (
            <Popover>
              <div className="flex gap-1">
                {(
                  [
                    { v: 'none' as const, label: 'Sin lista', icon: '—' },
                    { v: 'bullet' as const, label: 'Viñetas', icon: '•' },
                    { v: 'number' as const, label: 'Numerada', icon: '1.' },
                  ]
                ).map((o) => (
                  <button
                    key={o.v}
                    type="button"
                    onClick={() => {
                      onStyle({ listStyle: o.v })
                      setOpenPanel(null)
                    }}
                    className={`flex h-9 min-w-[44px] items-center justify-center rounded px-3 transition ${
                      (style.listStyle ?? 'none') === o.v
                        ? 'bg-garnet text-white'
                        : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                    }`}
                    title={o.label}
                  >
                    <span className="text-[13px] font-bold">{o.icon}</span>
                  </button>
                ))}
              </div>
            </Popover>
          )}

          {/* ─── Espaciado de línea ─── */}
          <ToolbarButton
            disabled={disabled}
            active={openPanel === 'lineHeight'}
            onClick={() =>
              setOpenPanel(openPanel === 'lineHeight' ? null : 'lineHeight')
            }
            title="Espaciado entre líneas"
          >
            <LineHeightIcon />
            <Caret />
          </ToolbarButton>
          {openPanel === 'lineHeight' && (
            <Popover>
              <div className="grid w-44 grid-cols-3 gap-1">
                {[1, 1.15, 1.25, 1.4, 1.5, 1.75, 2, 2.25, 2.5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      onStyle({ lineHeight: n })
                      setOpenPanel(null)
                    }}
                    className={`rounded px-2 py-1.5 text-center text-[12px] font-bold transition ${
                      style.lineHeight === n
                        ? 'bg-garnet text-white'
                        : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </Popover>
          )}

          <Sep />

          {/* ─── Efectos ─── */}
          <ToolbarButton
            disabled={disabled}
            active={openPanel === 'effects'}
            onClick={() => setOpenPanel(openPanel === 'effects' ? null : 'effects')}
            title="Efectos"
          >
            <span className="text-[12px] font-bold text-neutral-700">Fx</span>
            <Caret />
          </ToolbarButton>
          {openPanel === 'effects' && (
            <Popover>
              <div className="w-52 space-y-2">
                <button
                  type="button"
                  onClick={() => onStyle({ shadow: !style.shadow })}
                  className={`flex w-full items-center justify-between rounded px-3 py-2 text-[13px] transition ${
                    style.shadow
                      ? 'bg-garnet-faint text-garnet-deep'
                      : 'hover:bg-neutral-100 text-neutral-700'
                  }`}
                >
                  <span>Sombra de texto</span>
                  <span className="text-[10px] font-bold">{style.shadow ? '✓' : ''}</span>
                </button>
              </div>
            </Popover>
          )}
        </>
      )}

      {/* Para imágenes: solo posición/duplicar/borrar */}
      {selectedKind === 'image' && (
        <div className="flex h-full items-center px-3 text-[12px] text-neutral-500">
          Imagen seleccionada — arrastra para mover, usa los botones de la
          derecha para reordenar / duplicar / borrar.
        </div>
      )}

      {/* Spacer empuja las acciones de elemento a la derecha */}
      <div className="flex-1" />

      {/* ─── Z-index ─── */}
      <ToolbarButton
        disabled={disabled}
        active={openPanel === 'order'}
        onClick={() => setOpenPanel(openPanel === 'order' ? null : 'order')}
        title="Orden (capas)"
      >
        <LayersIcon />
        <Caret />
      </ToolbarButton>
      {openPanel === 'order' && (
        <Popover right>
          <div className="w-48 space-y-0.5">
            <button
              type="button"
              onClick={() => {
                actions.onBringFront()
                setOpenPanel(null)
              }}
              className="block w-full rounded px-3 py-1.5 text-left text-[13px] hover:bg-neutral-100 text-neutral-700"
            >
              ↑ Traer al frente
            </button>
            <button
              type="button"
              onClick={() => {
                actions.onSendBack()
                setOpenPanel(null)
              }}
              className="block w-full rounded px-3 py-1.5 text-left text-[13px] hover:bg-neutral-100 text-neutral-700"
            >
              ↓ Enviar atrás
            </button>
          </div>
        </Popover>
      )}

      <Sep />

      <ToolbarButton
        disabled={disabled}
        onClick={actions.onDuplicate}
        title="Duplicar elemento (⌘D)"
      >
        <CopyIcon />
      </ToolbarButton>
      <ToolbarButton
        disabled={disabled || !actions.canDelete}
        onClick={actions.onDelete}
        title={actions.canDelete ? 'Eliminar elemento' : 'Este elemento no se puede borrar'}
        danger
      >
        <TrashIcon />
      </ToolbarButton>
    </div>
  )
}

// ─── Sub-componentes ─────────────────────────────────────────────────────

function ToolbarButton({
  children,
  onClick,
  active,
  disabled,
  title,
  wide,
  danger,
}: {
  children: React.ReactNode
  onClick?: () => void
  active?: boolean
  disabled?: boolean
  title: string
  wide?: boolean
  danger?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`flex h-9 items-center gap-1 rounded-md px-2 transition ${
        wide ? 'min-w-[110px] justify-between' : 'min-w-[36px] justify-center'
      } ${
        disabled
          ? 'cursor-not-allowed opacity-30'
          : active
            ? 'bg-garnet/10 text-garnet'
            : danger
              ? 'text-neutral-700 hover:bg-status-red-bg hover:text-status-red'
              : 'text-neutral-700 hover:bg-neutral-100'
      }`}
    >
      {children}
    </button>
  )
}

function Sep() {
  return <span className="mx-1 h-6 w-px bg-neutral-200" aria-hidden />
}

function Caret() {
  return (
    <span className="ml-0.5 text-[8px] text-neutral-400" aria-hidden>
      ▾
    </span>
  )
}

function Popover({ children, right }: { children: React.ReactNode; right?: boolean }) {
  return (
    <div
      className={`absolute top-full z-40 mt-1 rounded-md border border-neutral-200 bg-white p-2 shadow-2xl ${
        right ? 'right-0' : ''
      }`}
    >
      {children}
    </div>
  )
}

function ColorPopover({
  value,
  onChange,
  onClose,
}: {
  value: string
  onChange: (c: string) => void
  onClose: () => void
}) {
  return (
    <Popover>
      <div className="w-60">
        <div className="grid grid-cols-8 gap-1">
          {COLOR_PRESETS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                onChange(c)
                onClose()
              }}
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
      </div>
    </Popover>
  )
}

function FontSizeControl({
  value,
  open,
  onOpen,
  onClose,
  onChange,
}: {
  value?: number
  open: boolean
  onOpen: () => void
  onClose: () => void
  onChange: (n: number) => void
}) {
  const v = value ?? 0
  return (
    <div className="flex items-center">
      <button
        type="button"
        onClick={() => onChange(Math.max(8, (v || 24) - 2))}
        title="Menos tamaño"
        className="flex h-7 w-7 items-center justify-center rounded text-neutral-700 hover:bg-neutral-100"
      >
        −
      </button>
      <button
        type="button"
        onClick={onOpen}
        className="relative h-7 w-12 rounded border border-neutral-200 bg-white text-center text-[12px] text-neutral-700 hover:border-neutral-300"
      >
        {v > 0 ? v : '—'}
      </button>
      <button
        type="button"
        onClick={() => onChange((v || 24) + 2)}
        title="Más tamaño"
        className="flex h-7 w-7 items-center justify-center rounded text-neutral-700 hover:bg-neutral-100"
      >
        +
      </button>
      {open && (
        <Popover>
          <div className="grid w-44 grid-cols-3 gap-1">
            {FONT_SIZES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  onChange(s)
                  onClose()
                }}
                className={`rounded px-2 py-1 text-center text-[12px] font-bold transition ${
                  v === s
                    ? 'bg-garnet text-white'
                    : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-700'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </Popover>
      )}
    </div>
  )
}

function AlignIcon({ align }: { align: 'left' | 'center' | 'right' | 'justify' }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden>
      <rect x="1" y="2" width="12" height="1.5" rx="0.5" />
      {align === 'justify' ? (
        <rect x="1" y="5" width="12" height="1.5" rx="0.5" />
      ) : (
        <rect
          x={align === 'left' ? 1 : align === 'center' ? 3 : 5}
          y="5"
          width="8"
          height="1.5"
          rx="0.5"
        />
      )}
      <rect x="1" y="8" width="12" height="1.5" rx="0.5" />
      {align === 'justify' ? (
        <rect x="1" y="11" width="12" height="1.5" rx="0.5" />
      ) : (
        <rect
          x={align === 'left' ? 1 : align === 'center' ? 4 : 7}
          y="11"
          width="6"
          height="1.5"
          rx="0.5"
        />
      )}
    </svg>
  )
}

function ListIcon({ kind }: { kind: 'none' | 'bullet' | 'number' }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden>
      {kind === 'bullet' && (
        <>
          <circle cx="2" cy="3" r="1" />
          <circle cx="2" cy="7" r="1" />
          <circle cx="2" cy="11" r="1" />
        </>
      )}
      {kind === 'number' && (
        <>
          <text x="0" y="4.5" fontSize="4" fontWeight="bold">1.</text>
          <text x="0" y="8.5" fontSize="4" fontWeight="bold">2.</text>
          <text x="0" y="12.5" fontSize="4" fontWeight="bold">3.</text>
        </>
      )}
      <rect x="5" y="2" width="9" height="1.5" rx="0.5" />
      <rect x="5" y="6" width="9" height="1.5" rx="0.5" />
      <rect x="5" y="10" width="9" height="1.5" rx="0.5" />
    </svg>
  )
}

function LineHeightIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden>
      <path d="M1 2v10M3 2L1 0M3 2L1 4M3 12L1 10M3 12L1 14" stroke="currentColor" strokeWidth="1" fill="none" />
      <rect x="6" y="2" width="8" height="1.5" rx="0.5" />
      <rect x="6" y="6" width="8" height="1.5" rx="0.5" />
      <rect x="6" y="10" width="8" height="1.5" rx="0.5" />
    </svg>
  )
}

function LayersIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden>
      <path d="M7 1.5L1.5 4 7 6.5 12.5 4 7 1.5z" />
      <path d="M1.5 7L7 9.5 12.5 7" />
      <path d="M1.5 10L7 12.5 12.5 10" />
    </svg>
  )
}

function CopyIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden>
      <rect x="3.5" y="3.5" width="8" height="8" rx="1" />
      <path d="M2 9V2.5C2 1.95 2.45 1.5 3 1.5H9" />
    </svg>
  )
}

function TrashIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden>
      <path d="M2 4h10" />
      <path d="M5 4V2.5h4V4" />
      <path d="M3 4l.5 8c0 .5.5 1 1 1h5c.5 0 1-.5 1-1L11 4" />
    </svg>
  )
}
