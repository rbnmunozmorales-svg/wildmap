'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Logo } from './Logo'
import { LaunchSelector } from '@/features/launch/components/LaunchSelector'
import type { Launch } from '@/types/database'

type Nivel = 'marca' | 'monetiza' | 'sistematiza'

interface NavItemConfig {
  href: string
  label: string
  icon: string
  badge?: { value: string; color?: 'salvaje' | 'green' }
  /** Sin construir todavia. Se ve, no se pulsa. */
  proximamente?: boolean
}

interface NavSectionConfig {
  label: string
  nivel: Nivel
  items: NavItemConfig[]
}

/**
 * LA ESCALERA
 *
 * Un color por escalon de producto. El usuario ve SIEMPRE el menu
 * entero: lo que no ha comprado sale apagado y con candado, porque
 * esas secciones son la mejor pagina de ventas del escalon siguiente.
 *
 *   marca        Aura Dorada  ·  oro          ·  crea tu marca
 *   monetiza     11.10K       ·  verde marca  ·  monetiza tu marca
 *   sistematiza  11.100K      ·  negro metal  ·  sistematiza tu negocio
 *
 * El orden NO es cronologico, es de construccion: el sistema se monta
 * de atras hacia delante. No puedes sembrar en el calentamiento lo que
 * aun no sabes que diras en el evento, ni prometer en la captacion un
 * bonus que no has decidido.
 */
const NIVEL_META: Record<Nivel, { producto: string; promesa: string; color: string; punto: string }> = {
  marca: {
    producto: 'Aura Dorada',
    promesa: 'crea tu marca',
    color: 'text-nivel-marca',
    punto: 'bg-nivel-marca',
  },
  monetiza: {
    producto: '11.10K',
    promesa: 'monetiza tu marca',
    color: 'text-white/45',
    punto: 'bg-white/45',
  },
  sistematiza: {
    producto: '11.100K',
    promesa: 'sistematiza tu negocio',
    color: 'text-white/25',
    punto: 'bg-white/25',
  },
}

const sections: NavSectionConfig[] = [
  {
    label: 'Resultados',
    nivel: 'marca',
    items: [
      { href: '/resultados', label: 'Tus números', icon: '◫', proximamente: true },
    ],
  },
  {
    label: 'Fundamentos',
    nivel: 'marca',
    items: [
      { href: '/mi-lanzamiento/avatar', label: 'Avatar', icon: '◉' },
      { href: '/mi-lanzamiento/oferta', label: 'Oferta', icon: '◇' },
      { href: '/fundamentos/negocio', label: 'Tu negocio', icon: '⬡', proximamente: true },
    ],
  },
  {
    label: 'Marca',
    nivel: 'marca',
    items: [
      { href: '/marca/identidad', label: 'Identidad', icon: '✦', proximamente: true },
      { href: '/marca/contenido', label: 'Ideas de contenido', icon: '✎', proximamente: true },
    ],
  },
  {
    label: 'Ventas',
    nivel: 'monetiza',
    items: [
      { href: '/ventas/ofrenda', label: 'Guion OFRENDA', icon: '☎', proximamente: true },
      { href: '/landing/venta', label: 'Página de venta', icon: '⬚', proximamente: true },
      { href: '/ventas', label: 'Cobros', icon: '$' },
    ],
  },
  {
    label: 'Evento',
    nivel: 'monetiza',
    items: [
      { href: '/mi-lanzamiento/evento', label: 'Fecha y checklist', icon: '◈' },
      { href: '/slides', label: 'Diapositivas', icon: '▭' },
    ],
  },
  {
    label: 'Calentamiento',
    nivel: 'monetiza',
    items: [
      { href: '/mi-lanzamiento/calentamiento', label: 'Plan', icon: '◍' },
      { href: '/email', label: 'Correos', icon: '✉' },
      { href: '/whatsapp', label: 'WhatsApp', icon: '◍' },
    ],
  },
  {
    label: 'Captación',
    nivel: 'monetiza',
    items: [
      { href: '/mi-lanzamiento/captacion', label: 'Contenido y anuncios', icon: '⬚' },
      { href: '/landing/captacion', label: 'Página de registro', icon: '⌗' },
      { href: '/crm', label: 'Personas', icon: '◉' },
    ],
  },
  {
    label: 'Tu negocio en marcha',
    nivel: 'sistematiza',
    items: [
      { href: '/clientes', label: 'Tus clientes', icon: '☰', proximamente: true },
      { href: '/automatizacion', label: 'Automatización', icon: '⟳', proximamente: true },
    ],
  },
]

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
          <div className="text-base font-bold leading-none text-white">Tu negocio</div>
          <div className="mt-[3px] text-[9.5px] uppercase tracking-wider text-white/45">
            Emprendimiento Salvaje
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

      {sections.map((section) => (
        <div key={section.label} className="px-2 pb-0.5 pt-2.5">
          <div className="mb-1 flex items-center gap-1.5 px-2">
            <span
              className={`h-1.5 w-1.5 flex-shrink-0 rounded-full ${NIVEL_META[section.nivel].punto}`}
              title={`${NIVEL_META[section.nivel].producto} · ${NIVEL_META[section.nivel].promesa}`}
            />
            <span
              className={`text-[9.5px] uppercase tracking-wider ${NIVEL_META[section.nivel].color}`}
            >
              {section.label}
            </span>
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
  proximamente,
  isActive,
}: NavItemConfig & { isActive: boolean }) {
  if (proximamente) {
    return (
      <div
        className="mb-px flex cursor-default items-center gap-2.5 rounded-sm px-2.5 py-2 text-[13.5px] text-white/22"
        title="Todavía no está construido"
      >
        <span className="w-[17px] text-center text-[13px] opacity-60">{icon}</span>
        <span className="flex-1">{label}</span>
        <span className="text-[10px] opacity-70">·</span>
      </div>
    )
  }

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
