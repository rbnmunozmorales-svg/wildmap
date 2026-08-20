'use client'

import { useEffect, useRef, useState } from 'react'
import { FONT_LIBRARY } from '@/features/onboarding/components/FontPicker'

/**
 * Toolbar fija horizontal estilo Canva — V3 (2026-04-29).
 *
 * BUG FIXES vs V2:
 *  · Popovers ya NO se clipean (no hay `overflow-x-auto` en el root).
 *    Cada par botón+popover va dentro de un wrapper `position: relative`,
 *    así el popover queda anclado al botón.
 *  · `onMouseDown={e.preventDefault()}` en root y en CADA botón/popover.
 *    Esto evita que el click robe el focus del contentEditable. Sin
 *    preventDefault, el navegador mueve el focus al <button>, el
 *    contentEditable pierde su selección, y execCommand opera sobre
 *    nada. Patrón estándar de editores rich-text.
 *  · El click event SIGUE disparándose (preventDefault en mousedown
 *    no cancela el click), así que los handlers funcionan normal.
 *
 * VISUAL:
 *  · 52px alto · fondo blanco · border-bottom #E8E8E8 · sombra sutil
 *  · Separadores verticales 1px × 24px en #E0E0E0
 *  · Botones de formato 36×36, redondeados, hover gris, activo granate
 *  · Selector de tipografía 150px min-width, nombre en su propia fuente
 *  · Color de texto: A grande con barra gruesa del color actual
 */

export interface ToolbarStyle {
  fontFamily?: string
  fontSize?: number
  color?: string
  bgColor?: string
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
  canDelete: boolean
}

interface Props {
  style: ToolbarStyle
  selectedKind: 'text' | 'image' | null
  onStyle: (patch: ToolbarStyle) => void
  actions: ToolbarElementActions
  /** Solo cuando `selectedKind === 'image'`. */
  imageControls?: {
    opacity: number
    onOpacityChange: (n: number) => void
    onReplace: () => void
    /** True si la imagen seleccionada está en modo "Recortar". */
    isCropMode: boolean
    /** Toggle del modo recortar. */
    onToggleCrop: () => void
  }
}

type PanelName =
  | null
  | 'font'
  | 'size'
  | 'color'
  | 'bgColor'
  | 'case'
  | 'list'
  | 'lineHeight'
  | 'effects'
  | 'order'

const FONT_SIZES = [
  10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 44, 48, 56, 64, 72, 80, 96, 112, 128,
]

const COLOR_PRESETS = [
  '#000000', '#1F2937', '#374151', '#6B7280', '#9CA3AF', '#D1D5DB', '#E5E7EB', '#FFFFFF',
  '#2A5757', '#B91C1C', '#DC2626', '#EA580C', '#F59E0B', '#FBBF24', '#84CC16', '#16A34A',
  '#10B981', '#0891B2', '#0EA5E9', '#2563EB', '#4F46E5', '#7C3AED', '#A855F7', '#DB2777',
]

export function EditorToolbar({
  style,
  selectedKind,
  onStyle,
  actions,
  imageControls,
}: Props) {
  const [openPanel, setOpenPanel] = useState<PanelName>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const isText = selectedKind === 'text'
  const disabled = !selectedKind

  // Cerrar panel al hacer click fuera de la toolbar
  useEffect(() => {
    function onDocPointer(e: PointerEvent) {
      if (!rootRef.current) return
      if (!rootRef.current.contains(e.target as Node)) setOpenPanel(null)
    }
    document.addEventListener('pointerdown', onDocPointer)
    return () => document.removeEventListener('pointerdown', onDocPointer)
  }, [])

  // CRÍTICO: preventDefault sobre TODA la toolbar para que ningún click
  // dentro robe focus al contentEditable. Cada botón individual aplica
  // adicionalmente su propio preventDefault para mayor robustez.
  function preventFocus(e: React.PointerEvent | React.MouseEvent) {
    e.preventDefault()
  }

  return (
    <div
      ref={rootRef}
      onMouseDown={preventFocus}
      className="flex h-[52px] w-full items-center gap-1 border-b border-[#E8E8E8] bg-white px-4"
      style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}
    >
      {!selectedKind && (
        <div className="flex h-full items-center text-[12.5px] text-neutral-400">
          Selecciona un elemento de la slide para editarlo
        </div>
      )}

      {isText && (
        <>
          {/* ─── Tipografía ─── */}
          <PopoverGroup>
            <ToolbarBox
              wide
              active={openPanel === 'font'}
              onClick={() => setOpenPanel(openPanel === 'font' ? null : 'font')}
              title="Tipografía"
            >
              <span
                className="flex-1 truncate text-left text-[13px] text-neutral-900"
                style={{ fontFamily: `'${style.fontFamily ?? 'Inter'}', sans-serif` }}
              >
                {style.fontFamily ?? 'Inter'}
              </span>
              <Caret />
            </ToolbarBox>
            {openPanel === 'font' && (
              <Popover width={300}>
                <div className="max-h-[360px] overflow-y-auto">
                  {FONT_LIBRARY.map((f) => (
                    <button
                      key={f.name}
                      type="button"
                      onMouseDown={preventFocus}
                      onClick={() => {
                        onStyle({ fontFamily: f.name })
                        setOpenPanel(null)
                      }}
                      className={`flex w-full items-center justify-between rounded px-3 py-2 text-left text-[15px] transition ${
                        style.fontFamily === f.name
                          ? 'bg-salvaje-faint text-salvaje-deep'
                          : 'hover:bg-neutral-100 text-neutral-800'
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
          </PopoverGroup>

          {/* ─── Tamaño ─── */}
          <PopoverGroup>
            <SizeBox
              value={style.fontSize}
              open={openPanel === 'size'}
              onOpen={() =>
                setOpenPanel(openPanel === 'size' ? null : 'size')
              }
              onChange={(n) => onStyle({ fontSize: n })}
            />
            {openPanel === 'size' && (
              <Popover width={180}>
                <div className="grid grid-cols-3 gap-1">
                  {FONT_SIZES.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onMouseDown={preventFocus}
                      onClick={() => {
                        onStyle({ fontSize: s })
                        setOpenPanel(null)
                      }}
                      className={`rounded px-2 py-1.5 text-center text-[12px] font-bold transition ${
                        style.fontSize === s
                          ? 'bg-salvaje text-white'
                          : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-700'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </Popover>
            )}
          </PopoverGroup>

          <Sep />

          {/* ─── Color de texto ─── */}
          <PopoverGroup>
            <ColorIconButton
              kind="text"
              color={style.color ?? '#1F2937'}
              active={openPanel === 'color'}
              onClick={() =>
                setOpenPanel(openPanel === 'color' ? null : 'color')
              }
            />
            {openPanel === 'color' && (
              <Popover width={272}>
                <ColorPickerBody
                  value={style.color ?? '#1F2937'}
                  onChange={(c) => onStyle({ color: c })}
                />
              </Popover>
            )}
          </PopoverGroup>

          {/* ─── Color de fondo del elemento ─── */}
          <PopoverGroup>
            <ColorIconButton
              kind="bg"
              color={style.bgColor ?? '#FFFFFF'}
              active={openPanel === 'bgColor'}
              onClick={() =>
                setOpenPanel(openPanel === 'bgColor' ? null : 'bgColor')
              }
            />
            {openPanel === 'bgColor' && (
              <Popover width={272}>
                <ColorPickerBody
                  value={style.bgColor ?? '#FFFFFF'}
                  allowClear
                  onClear={() => onStyle({ bgColor: undefined })}
                  onChange={(c) => onStyle({ bgColor: c })}
                />
              </Popover>
            )}
          </PopoverGroup>

          <Sep />

          {/* ─── B / I / U / S ─── */}
          <FormatBtn
            active={!!style.bold}
            onClick={() => onStyle({ bold: !style.bold })}
            title="Negrita (⌘B)"
          >
            <span className="text-[15px] font-black">B</span>
          </FormatBtn>
          <FormatBtn
            active={!!style.italic}
            onClick={() => onStyle({ italic: !style.italic })}
            title="Cursiva (⌘I)"
          >
            <span className="text-[15px] italic">I</span>
          </FormatBtn>
          <FormatBtn
            active={!!style.underline}
            onClick={() => onStyle({ underline: !style.underline })}
            title="Subrayado (⌘U)"
          >
            <span className="text-[15px] underline">U</span>
          </FormatBtn>
          <FormatBtn
            active={!!style.strike}
            onClick={() => onStyle({ strike: !style.strike })}
            title="Tachado"
          >
            <span className="text-[15px] line-through">S</span>
          </FormatBtn>

          <Sep />

          {/* ─── Mayús/Minús/Capitalize ─── */}
          <PopoverGroup>
            <ToolbarBox
              active={openPanel === 'case'}
              onClick={() => setOpenPanel(openPanel === 'case' ? null : 'case')}
              title="Mayúsculas / minúsculas"
            >
              <span className="text-[13px] font-bold text-neutral-700">aA</span>
              <Caret />
            </ToolbarBox>
            {openPanel === 'case' && (
              <Popover width={184}>
                {(
                  [
                    { v: 'none', label: 'Original' },
                    { v: 'upper', label: 'MAYÚSCULAS' },
                    { v: 'lower', label: 'minúsculas' },
                    { v: 'capitalize', label: 'Capitalizar' },
                  ] as const
                ).map((o) => (
                  <button
                    key={o.v}
                    type="button"
                    onMouseDown={preventFocus}
                    onClick={() => {
                      onStyle({ case: o.v })
                      setOpenPanel(null)
                    }}
                    className={`block w-full rounded px-3 py-2 text-left text-[13px] transition ${
                      (style.case ?? 'none') === o.v
                        ? 'bg-salvaje-faint text-salvaje-deep'
                        : 'hover:bg-neutral-100 text-neutral-700'
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </Popover>
            )}
          </PopoverGroup>

          {/* ─── Alineación (grupo de 4 inline) ─── */}
          <div className="flex items-center gap-0.5 rounded-md bg-neutral-50 p-0.5">
            {(['left', 'center', 'right', 'justify'] as const).map((a) => (
              <button
                key={a}
                type="button"
                onMouseDown={preventFocus}
                onClick={() => onStyle({ align: a })}
                title={
                  a === 'left'
                    ? 'Izquierda'
                    : a === 'center'
                      ? 'Centro'
                      : a === 'right'
                        ? 'Derecha'
                        : 'Justificar'
                }
                className={`flex h-8 w-8 items-center justify-center rounded transition ${
                  (style.align ?? 'left') === a
                    ? 'bg-white text-salvaje shadow-sm'
                    : 'text-neutral-600 hover:bg-white hover:text-neutral-900'
                }`}
              >
                <AlignIcon align={a} />
              </button>
            ))}
          </div>

          <Sep />

          {/* ─── Listas ─── */}
          <PopoverGroup>
            <ToolbarBox
              active={openPanel === 'list'}
              onClick={() => setOpenPanel(openPanel === 'list' ? null : 'list')}
              title="Listas"
            >
              <ListIcon kind={style.listStyle ?? 'bullet'} />
              <Caret />
            </ToolbarBox>
            {openPanel === 'list' && (
              <Popover width={140}>
                <div className="flex gap-1">
                  {(
                    [
                      { v: 'none', icon: '—', label: 'Sin lista' },
                      { v: 'bullet', icon: '•', label: 'Viñetas' },
                      { v: 'number', icon: '1.', label: 'Numerada' },
                    ] as const
                  ).map((o) => (
                    <button
                      key={o.v}
                      type="button"
                      onMouseDown={preventFocus}
                      onClick={() => {
                        onStyle({ listStyle: o.v })
                        setOpenPanel(null)
                      }}
                      className={`flex h-9 w-9 items-center justify-center rounded text-[13px] font-bold transition ${
                        (style.listStyle ?? 'none') === o.v
                          ? 'bg-salvaje text-white'
                          : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-700'
                      }`}
                      title={o.label}
                    >
                      {o.icon}
                    </button>
                  ))}
                </div>
              </Popover>
            )}
          </PopoverGroup>

          {/* ─── Espaciado de línea ─── */}
          <PopoverGroup>
            <ToolbarBox
              active={openPanel === 'lineHeight'}
              onClick={() =>
                setOpenPanel(openPanel === 'lineHeight' ? null : 'lineHeight')
              }
              title="Espaciado entre líneas"
            >
              <LineHeightIcon />
              <Caret />
            </ToolbarBox>
            {openPanel === 'lineHeight' && (
              <Popover width={184}>
                <div className="grid grid-cols-3 gap-1">
                  {[1, 1.15, 1.25, 1.4, 1.5, 1.75, 2, 2.25, 2.5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onMouseDown={preventFocus}
                      onClick={() => {
                        onStyle({ lineHeight: n })
                        setOpenPanel(null)
                      }}
                      className={`rounded px-2 py-1.5 text-center text-[12px] font-bold transition ${
                        style.lineHeight === n
                          ? 'bg-salvaje text-white'
                          : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-700'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </Popover>
            )}
          </PopoverGroup>

          <Sep />

          {/* ─── Efectos ─── */}
          <PopoverGroup>
            <ToolbarBox
              active={openPanel === 'effects'}
              onClick={() =>
                setOpenPanel(openPanel === 'effects' ? null : 'effects')
              }
              title="Efectos"
            >
              <span className="text-[12px] font-bold text-neutral-700">Fx</span>
              <Caret />
            </ToolbarBox>
            {openPanel === 'effects' && (
              <Popover width={208}>
                <button
                  type="button"
                  onMouseDown={preventFocus}
                  onClick={() => onStyle({ shadow: !style.shadow })}
                  className={`flex w-full items-center justify-between rounded px-3 py-2 text-[13px] transition ${
                    style.shadow
                      ? 'bg-salvaje-faint text-salvaje-deep'
                      : 'hover:bg-neutral-100 text-neutral-700'
                  }`}
                >
                  <span>Sombra de texto</span>
                  <span className="text-[10px] font-bold">
                    {style.shadow ? '✓' : ''}
                  </span>
                </button>
              </Popover>
            )}
          </PopoverGroup>
        </>
      )}

      {selectedKind === 'image' && imageControls && (
        <>
          {/* Recortar — toggle de modo crop */}
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={imageControls.onToggleCrop}
            title={imageControls.isCropMode ? 'Salir del modo recortar' : 'Recortar imagen'}
            className={`flex h-9 items-center gap-1.5 rounded-md px-2.5 text-[12px] font-bold transition ${
              imageControls.isCropMode
                ? 'bg-salvaje text-white hover:bg-salvaje-mid'
                : 'border border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400 hover:bg-neutral-50'
            }`}
          >
            <CropIcon />
            <span>{imageControls.isCropMode ? 'Listo' : 'Recortar'}</span>
          </button>

          <Sep />

          {/* Opacidad — slider 0-100% */}
          <div className="flex items-center gap-2 px-1">
            <span className="text-[11px] font-bold text-neutral-700">Opacidad</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(imageControls.opacity * 100)}
              onChange={(e) =>
                imageControls.onOpacityChange(Number(e.target.value) / 100)
              }
              onMouseDown={(e) => e.stopPropagation()}
              className="h-2 w-28 cursor-pointer accent-salvaje"
              title="Opacidad"
            />
            <span className="w-8 text-right text-[11px] font-mono text-neutral-600">
              {Math.round(imageControls.opacity * 100)}%
            </span>
          </div>

          <Sep />

          {/* Reemplazar */}
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={imageControls.onReplace}
            title="Reemplazar imagen (subir otra)"
            className="flex h-9 items-center gap-1.5 rounded-md border border-neutral-200 bg-white px-2.5 text-[12px] font-bold text-neutral-700 transition hover:border-neutral-400 hover:bg-neutral-50"
          >
            <ReplaceIcon />
            <span>Reemplazar</span>
          </button>
        </>
      )}

      {/* Spacer empuja las acciones de elemento a la derecha */}
      <div className="flex-1" />

      {/* ─── Z-index ─── */}
      {selectedKind && (
        <>
          <PopoverGroup>
            <ToolbarBox
              active={openPanel === 'order'}
              onClick={() =>
                setOpenPanel(openPanel === 'order' ? null : 'order')
              }
              title="Orden de capas"
            >
              <LayersIcon />
              <Caret />
            </ToolbarBox>
            {openPanel === 'order' && (
              <Popover width={188} right>
                <button
                  type="button"
                  onMouseDown={preventFocus}
                  onClick={() => {
                    actions.onBringFront()
                    setOpenPanel(null)
                  }}
                  className="block w-full rounded px-3 py-2 text-left text-[13px] hover:bg-neutral-100 text-neutral-700"
                >
                  ↑ Traer al frente
                </button>
                <button
                  type="button"
                  onMouseDown={preventFocus}
                  onClick={() => {
                    actions.onSendBack()
                    setOpenPanel(null)
                  }}
                  className="block w-full rounded px-3 py-2 text-left text-[13px] hover:bg-neutral-100 text-neutral-700"
                >
                  ↓ Enviar atrás
                </button>
              </Popover>
            )}
          </PopoverGroup>

          <Sep />

          <FormatBtn
            onClick={actions.onDuplicate}
            title="Duplicar (⌘D)"
          >
            <CopyIcon />
          </FormatBtn>
          <FormatBtn
            onClick={actions.onDelete}
            disabled={!actions.canDelete}
            title={actions.canDelete ? 'Eliminar' : 'No se puede borrar (slot fijo)'}
            danger
          >
            <TrashIcon />
          </FormatBtn>
        </>
      )}
    </div>
  )
}

// ─── Sub-componentes ────────────────────────────────────────────────────

function PopoverGroup({ children }: { children: React.ReactNode }) {
  return <div className="relative flex items-center">{children}</div>
}

/** Caja de botón con borde sutil — para tipografía, tamaño, dropdowns. */
function ToolbarBox({
  children,
  onClick,
  active,
  disabled,
  title,
  wide,
}: {
  children: React.ReactNode
  onClick: () => void
  active?: boolean
  disabled?: boolean
  title: string
  wide?: boolean
}) {
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`flex h-9 items-center gap-1.5 rounded-md border px-2.5 transition ${
        wide ? 'min-w-[150px] justify-between' : ''
      } ${
        disabled
          ? 'cursor-not-allowed border-neutral-200 opacity-30'
          : active
            ? 'border-salvaje bg-salvaje-faint text-salvaje-deep'
            : 'border-neutral-200 bg-white text-neutral-800 hover:border-neutral-400 hover:bg-neutral-50'
      }`}
    >
      {children}
    </button>
  )
}

/** Botón de formato 36×36 — para B/I/U/S y acciones rápidas. */
function FormatBtn({
  children,
  onClick,
  active,
  disabled,
  title,
  danger,
}: {
  children: React.ReactNode
  onClick: () => void
  active?: boolean
  disabled?: boolean
  title: string
  danger?: boolean
}) {
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`flex h-9 w-9 items-center justify-center rounded-md transition ${
        disabled
          ? 'cursor-not-allowed opacity-30 text-neutral-400'
          : active
            ? 'bg-salvaje-faint text-salvaje-deep'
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
  // 1px × 24px en #E0E0E0, centrado vertical en una toolbar de 52px
  return (
    <span
      className="mx-1.5 inline-block"
      style={{ width: 1, height: 24, background: '#E0E0E0' }}
      aria-hidden
    />
  )
}

function Caret() {
  return (
    <span className="text-[8px] text-neutral-400" aria-hidden>
      ▾
    </span>
  )
}

function Popover({
  children,
  width,
  right,
}: {
  children: React.ReactNode
  width: number
  right?: boolean
}) {
  return (
    <div
      onMouseDown={(e) => e.preventDefault()}
      className={`absolute top-full z-50 mt-2 rounded-lg border border-neutral-200 bg-white p-2 ${
        right ? 'right-0' : 'left-0'
      }`}
      style={{ width, boxShadow: '0 8px 24px rgba(0,0,0,0.12)' }}
    >
      {children}
    </div>
  )
}

/** Selector de tamaño con − N + */
function SizeBox({
  value,
  open,
  onOpen,
  onChange,
}: {
  value?: number
  open: boolean
  onOpen: () => void
  onChange: (n: number) => void
}) {
  const [draft, setDraft] = useState<string>(value ? String(value) : '')

  // Sync cuando value cambia desde el parent
  useEffect(() => {
    setDraft(value ? String(value) : '')
  }, [value])

  function commit() {
    const n = parseInt(draft, 10)
    if (!isNaN(n) && n >= 6 && n <= 400) onChange(n)
    else setDraft(value ? String(value) : '')
  }

  return (
    <div className="flex h-9 items-center overflow-hidden rounded-md border border-neutral-200 bg-white">
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => onChange(Math.max(8, (value || 24) - 2))}
        className="flex h-full w-7 items-center justify-center text-[14px] text-neutral-700 hover:bg-neutral-100"
        title="Reducir"
      >
        −
      </button>
      <input
        type="text"
        value={draft}
        onChange={(e) => setDraft(e.target.value.replace(/[^\d]/g, ''))}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit()
        }}
        onMouseDown={(e) => e.stopPropagation()}
        className="h-full w-10 border-l border-r border-neutral-200 bg-white text-center text-[12px] font-bold text-neutral-800 outline-none focus:bg-neutral-50"
      />
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => onChange((value || 24) + 2)}
        className="flex h-full w-7 items-center justify-center text-[14px] text-neutral-700 hover:bg-neutral-100"
        title="Aumentar"
      >
        +
      </button>
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={onOpen}
        className={`flex h-full w-6 items-center justify-center text-neutral-400 transition hover:bg-neutral-100 ${
          open ? 'bg-neutral-100' : ''
        }`}
        title="Tamaños predefinidos"
      >
        <span className="text-[8px]">▾</span>
      </button>
    </div>
  )
}

/** Botón de color — A grande con barra de color, o cuadrado relleno para bg. */
function ColorIconButton({
  kind,
  color,
  active,
  onClick,
}: {
  kind: 'text' | 'bg'
  color: string
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      title={kind === 'text' ? 'Color del texto' : 'Color de fondo'}
      className={`flex h-9 w-9 flex-col items-center justify-center rounded-md transition ${
        active
          ? 'bg-salvaje-faint'
          : 'hover:bg-neutral-100'
      }`}
    >
      {kind === 'text' ? (
        <>
          <span className="text-[15px] font-black leading-none text-neutral-800">A</span>
          <span
            className="mt-1 h-1.5 w-5 rounded-sm"
            style={{ background: color }}
          />
        </>
      ) : (
        <span
          className="h-5 w-5 rounded border border-neutral-300"
          style={{ background: color }}
        />
      )}
    </button>
  )
}

/** Cuerpo del color picker — paleta amplia + hex input + native picker. */
function ColorPickerBody({
  value,
  onChange,
  allowClear,
  onClear,
}: {
  value: string
  onChange: (c: string) => void
  allowClear?: boolean
  onClear?: () => void
}) {
  const [hex, setHex] = useState(value)
  useEffect(() => setHex(value), [value])

  return (
    <div>
      <div className="grid grid-cols-8 gap-1.5">
        {allowClear && (
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onClear?.()}
            title="Sin fondo"
            className="flex h-7 w-7 items-center justify-center rounded border border-neutral-300 bg-white text-[12px] text-neutral-400 hover:border-salvaje"
          >
            ⊘
          </button>
        )}
        {COLOR_PRESETS.map((c) => (
          <button
            key={c}
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onChange(c)}
            title={c}
            className={`h-7 w-7 rounded border-2 transition ${
              value.toLowerCase() === c.toLowerCase()
                ? 'border-salvaje shadow-sm'
                : 'border-neutral-200 hover:border-salvaje/40'
            }`}
            style={{ background: c }}
          />
        ))}
      </div>
      <div className="mt-3 flex items-center gap-2">
        <label className="relative h-8 w-8 flex-shrink-0 cursor-pointer overflow-hidden rounded border border-neutral-200">
          <input
            type="color"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="absolute -left-1 -top-1 h-12 w-12 cursor-pointer border-0 p-0"
          />
        </label>
        <input
          type="text"
          value={hex}
          onChange={(e) => setHex(e.target.value)}
          onMouseDown={(e) => e.stopPropagation()}
          onBlur={() => {
            if (/^#[0-9A-Fa-f]{6}$/.test(hex)) onChange(hex)
            else setHex(value)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              if (/^#[0-9A-Fa-f]{6}$/.test(hex)) onChange(hex)
              else setHex(value)
            }
          }}
          placeholder="#000000"
          className="h-8 flex-1 rounded border border-neutral-200 px-2 text-[12px] font-mono uppercase outline-none focus:border-salvaje"
        />
      </div>
    </div>
  )
}

// ─── Iconos SVG ─────────────────────────────────────────────────────────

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
      <path
        d="M2 2v10M3 2L1 0M3 2L1 4M3 12L1 10M3 12L1 14"
        stroke="currentColor"
        strokeWidth="1"
        fill="none"
      />
      <rect x="6" y="2" width="8" height="1.5" rx="0.5" />
      <rect x="6" y="6" width="8" height="1.5" rx="0.5" />
      <rect x="6" y="10" width="8" height="1.5" rx="0.5" />
    </svg>
  )
}

function LayersIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      aria-hidden
    >
      <path d="M7 1.5L1.5 4 7 6.5 12.5 4 7 1.5z" />
      <path d="M1.5 7L7 9.5 12.5 7" />
      <path d="M1.5 10L7 12.5 12.5 10" />
    </svg>
  )
}

function CopyIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      aria-hidden
    >
      <rect x="3.5" y="3.5" width="8" height="8" rx="1" />
      <path d="M2 9V2.5C2 1.95 2.45 1.5 3 1.5H9" />
    </svg>
  )
}

function TrashIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      aria-hidden
    >
      <path d="M2 4h10" />
      <path d="M5 4V2.5h4V4" />
      <path d="M3 4l.5 8c0 .5.5 1 1 1h5c.5 0 1-.5 1-1L11 4" />
    </svg>
  )
}

function CropIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {/* Esquinas de un crop rectangle */}
      <path d="M3 1v10a1 1 0 001 1h10" />
      <path d="M1 3h10a1 1 0 011 1v10" />
    </svg>
  )
}

function ReplaceIcon() {
  // Dos flechas curvadas en círculo
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      aria-hidden
    >
      <path d="M2 6a5 5 0 019.5-1" />
      <polyline points="11.5 2 11.5 5 8.5 5" />
      <path d="M12 8a5 5 0 01-9.5 1" />
      <polyline points="2.5 12 2.5 9 5.5 9" />
    </svg>
  )
}
