'use client'

/**
 * Barra lateral izquierda fija estilo Canva — V3 (2026-04-29).
 * Reemplaza el botón "+" flotante con dropdown.
 *
 * 7 categorías como botones verticales (icono arriba + label pequeño).
 * Click en una abre el `EditorSidePanel` adyacente con su contenido.
 * Click en la activa la cierra. Audio queda deshabilitado (futuro).
 *
 * 72px wide · fondo blanco · border-derecho 1px #E8E8E8 · 100% altura.
 */

export type SidebarPanelId =
  | 'plantillas'
  | 'elementos'
  | 'texto'
  | 'subidos'
  | 'fotos'
  | 'video'
  | 'audio'

interface Props {
  active: SidebarPanelId | null
  onSelect: (id: SidebarPanelId | null) => void
}

interface Item {
  id: SidebarPanelId
  label: string
  icon: React.ReactNode
  disabled?: boolean
  /** Tooltip cuando está disabled. */
  comingSoon?: string
}

const ITEMS: Item[] = [
  { id: 'plantillas', label: 'Plantillas', icon: <PlantillasIcon /> },
  { id: 'elementos', label: 'Elementos', icon: <ElementosIcon /> },
  { id: 'texto', label: 'Texto', icon: <TextoIcon /> },
  { id: 'subidos', label: 'Subidos', icon: <SubidosIcon /> },
  { id: 'fotos', label: 'Fotos', icon: <FotosIcon /> },
  { id: 'video', label: 'Video', icon: <VideoIcon /> },
  {
    id: 'audio',
    label: 'Audio',
    icon: <AudioIcon />,
    disabled: true,
    comingSoon: 'Próximamente',
  },
]

export function EditorSidebar({ active, onSelect }: Props) {
  return (
    <div
      // 72px ancho · fondo blanco · borde derecho · ocupa altura disponible
      // del contenedor flex padre. Alto se adapta al row del editor.
      className="flex h-full w-[72px] flex-col items-stretch overflow-y-auto bg-white"
      style={{ borderRight: '1px solid #E8E8E8' }}
      onMouseDown={(e) => e.preventDefault()}
    >
      <div className="flex flex-col gap-1 p-2">
        {ITEMS.map((item) => (
          <SidebarButton
            key={item.id}
            item={item}
            active={active === item.id}
            onClick={() => {
              if (item.disabled) return
              // Toggle: misma activa → cerrar; otra → abrir esa
              onSelect(active === item.id ? null : item.id)
            }}
          />
        ))}
      </div>
    </div>
  )
}

function SidebarButton({
  item,
  active,
  onClick,
}: {
  item: Item
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      disabled={item.disabled}
      title={item.disabled ? item.comingSoon ?? 'Deshabilitado' : item.label}
      className={`flex flex-col items-center justify-center gap-1 rounded-lg py-2.5 transition ${
        item.disabled
          ? 'cursor-not-allowed opacity-40'
          : active
            ? 'bg-[#F0F0F0] text-[#1A1A1A]'
            : 'text-[#636363] hover:bg-[#F5F5F5] hover:text-[#1A1A1A]'
      }`}
    >
      <span className="flex h-6 w-6 items-center justify-center">{item.icon}</span>
      <span className="text-[10px] font-medium leading-none">{item.label}</span>
    </button>
  )
}

// ─── Iconos (24x24) ────────────────────────────────────────────────────

function PlantillasIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <rect x="2" y="2" width="8" height="8" rx="1.5" />
      <rect x="12" y="2" width="8" height="8" rx="1.5" />
      <rect x="2" y="12" width="8" height="8" rx="1.5" />
      <rect x="12" y="12" width="8" height="8" rx="1.5" />
    </svg>
  )
}

function ElementosIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <rect x="2" y="2" width="9" height="9" rx="1.5" />
      <circle cx="15.5" cy="14.5" r="5" />
    </svg>
  )
}

function TextoIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="currentColor" aria-hidden>
      <path d="M3 3h16v3h-2V5H12v13h2v2H8v-2h2V5H5v1H3V3z" />
    </svg>
  )
}

function SubidosIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M5 17a4 4 0 010-8 5 5 0 019.9-1A4 4 0 0118 17H5z" />
      <path d="M11 14V8" />
      <path d="M8.5 10.5L11 8l2.5 2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function FotosIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <rect x="2" y="3" width="18" height="16" rx="1.5" />
      <circle cx="7.5" cy="9" r="1.5" fill="currentColor" />
      <path d="M2 16l5-5 5 5 3-3 5 5" />
    </svg>
  )
}

function VideoIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <rect x="2" y="4" width="18" height="14" rx="1.5" />
      <path d="M9 8.5L14 11l-5 2.5V8.5z" fill="currentColor" />
    </svg>
  )
}

function AudioIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M9 16V4l9-2v12" />
      <circle cx="6" cy="17" r="3" />
      <circle cx="15" cy="15" r="3" />
    </svg>
  )
}
