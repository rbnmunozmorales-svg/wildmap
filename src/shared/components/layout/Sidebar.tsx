'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Logo } from './Logo'
import { LaunchSelector } from '@/features/launch/components/LaunchSelector'
import type { Launch } from '@/types/database'

interface NavItemConfig {
  href: string
  label: string
  icon: string
  badge?: { value: string; color?: 'salvaje' | 'green' }
  /** True si el ítem está disponible en MVP_MODE. Default false. */
  mvp?: boolean
}

interface NavSectionConfig {
  label: string
  items: NavItemConfig[]
}

/**
 * MVP_MODE: cuando es true, oculta los módulos no marcados con `mvp: true`
 * en el array de secciones. Cambio de UNA línea para reactivar todo:
 * borrar `NEXT_PUBLIC_MVP_MODE` de .env.local o ponerlo a 'false'.
 *
 * Lectura segura: hacer toggle por env y no por feature flag para que NO
 * haya código a más no entregado en el MVP.
 */
const MVP_MODE =
  process.env.NEXT_PUBLIC_MVP_MODE === 'true' ||
  process.env.NEXT_PUBLIC_MVP_MODE === '1'

const sections: NavSectionConfig[] = [
  {
    label: 'Principal',
    items: [
      { href: '/dashboard', label: 'Dashboard', icon: '⊞', mvp: true },
    ],
  },
  {
    label: 'Mi Lanzamiento',
    items: [
      { href: '/mi-lanzamiento/evento', label: 'Evento', icon: '◈', mvp: true },
      { href: '/mi-lanzamiento/oferta', label: 'Oferta', icon: '◇', mvp: true },
      { href: '/mi-lanzamiento/avatar', label: 'Avatar', icon: '◉', mvp: true },
      { href: '/mi-lanzamiento/captacion', label: 'Captación', icon: '⬚', mvp: true },
      { href: '/mi-lanzamiento/calentamiento', label: 'Calentamiento', icon: '◍', mvp: true },
      { href: '/slides', label: 'Slides del Evento', icon: '▭', mvp: true },
    ],
  },
  {
    label: 'Captación',
    items: [
      { href: '/landing/captacion', label: 'Landing Pages', icon: '⬚' },
      { href: '/crm', label: 'CRM · Leads', icon: '◉' },
    ],
  },
  {
    label: 'Comunicación',
    items: [
      { href: '/email', label: 'Email Marketing', icon: '✉' },
      { href: '/whatsapp', label: 'WhatsApp', icon: '◍', mvp: true },
    ],
  },
  {
    label: 'Monetización',
    items: [
      { href: '/ventas', label: 'Ventas', icon: '$' },
      { href: '/calendario', label: 'Calendario', icon: '▦' },
    ],
  },
  {
    label: 'Cuenta',
    items: [{ href: '/cuenta', label: 'Configuración', icon: '◎' }],
  },
]

/** Filtra secciones según MVP_MODE — oculta secciones que queden vacías. */
function visibleSections(): NavSectionConfig[] {
  if (!MVP_MODE) return sections
  return sections
    .map((s) => ({ ...s, items: s.items.filter((i) => i.mvp) }))
    .filter((s) => s.items.length > 0)
}

interface SidebarProps {
  launches: Launch[]
  activeLaunchId: string | null
  canCreate: boolean
  planLabel: string
  used: number
  max: number
  userName?: string | null
  userInitial?: string
  userPlanLabel?: string
}

export function Sidebar({
  launches,
  activeLaunchId,
  canCreate,
  planLabel,
  used,
  max,
  userName = 'Usuario',
  userInitial = 'U',
  userPlanLabel = 'Plan Starter',
}: SidebarProps) {
  const pathname = usePathname()

  return (
    <nav className="flex h-screen w-sidebar flex-shrink-0 flex-col overflow-y-auto bg-salvaje-deep text-white">
      <div className="flex items-center gap-2.5 border-b border-white/10 px-4 pb-4 pt-5">
        <Logo size={36} className="flex-shrink-0 rounded" />
        <div>
          <div className="text-base font-bold leading-none text-white">WildsLaunch</div>
          <div className="mt-[3px] text-[9.5px] uppercase tracking-wider text-white/45">
            Lanzamientos con IA
          </div>
        </div>
      </div>

      <LaunchSelector
        launches={launches}
        activeLaunchId={activeLaunchId}
        canCreate={canCreate}
        planLabel={planLabel}
        used={used}
        max={max}
      />

      {visibleSections().map((section) => (
        <div key={section.label} className="px-2 pb-0.5 pt-2.5">
          <div className="mb-1 px-2 text-[9.5px] uppercase tracking-wider text-white/30">
            {section.label}
          </div>
          {section.items.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== '/dashboard' && pathname.startsWith(item.href))
            return <NavItem key={item.href} {...item} isActive={isActive} />
          })}
        </div>
      ))}

      <div className="mt-auto border-t border-white/10 p-2">
        <div className="flex items-center gap-2.5 rounded-sm px-2.5 py-1.5 transition-colors hover:bg-white/[0.07]">
          <div className="flex h-[30px] w-[30px] flex-shrink-0 items-center justify-center rounded-full border-[1.5px] border-white/25 bg-white/15 text-xs font-bold text-white">
            {userInitial}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-bold text-white/85">{userName}</div>
            <div className="truncate text-[11px] text-white/40">{userPlanLabel}</div>
          </div>
        </div>
      </div>
    </nav>
  )
}

function NavItem({
  href,
  label,
  icon,
  badge,
  isActive,
}: NavItemConfig & { isActive: boolean }) {
  return (
    <Link
      href={href}
      className={`mb-px flex items-center gap-2.5 rounded-sm px-2.5 py-2 text-[13.5px] transition-all ${
        isActive
          ? 'bg-white/[0.13] font-bold text-white'
          : 'text-white/55 hover:bg-white/[0.07] hover:text-white/85'
      }`}
    >
      <span className="w-[17px] text-center text-[13px] opacity-80">{icon}</span>
      <span className="flex-1">{label}</span>
      {badge && (
        <span
          className={`ml-auto rounded-full px-1.5 py-px text-[10px] font-bold text-white ${
            badge.color === 'green' ? 'bg-status-green' : 'bg-salvaje-light'
          }`}
        >
          {badge.value}
        </span>
      )}
    </Link>
  )
}
