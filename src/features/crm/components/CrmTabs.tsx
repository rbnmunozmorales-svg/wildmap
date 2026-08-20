'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const TABS = [
  { href: '/crm/leads', label: 'Tabla de Leads', kicker: 'Lanzamiento activo' },
  { href: '/crm/pipeline', label: 'Pipeline', kicker: 'Por producto' },
]

/**
 * Tabs de navegación del módulo CRM (mockup §2.12). Conviven en el mismo
 * módulo: Tabla de Leads (lanzamiento activo) y Pipeline kanban (por producto).
 */
export function CrmTabs() {
  const pathname = usePathname()
  return (
    <div className="mb-5 flex items-center gap-1 border-b border-neutral-200">
      {TABS.map((t) => {
        const active = pathname === t.href || pathname.startsWith(`${t.href}/`)
        return (
          <Link
            key={t.href}
            href={t.href}
            className={`group relative flex flex-col gap-0.5 px-4 py-2.5 transition-colors ${
              active
                ? 'text-salvaje-deep'
                : 'text-neutral-500 hover:text-salvaje-deep'
            }`}
          >
            <span className="text-[9.5px] font-bold uppercase tracking-[0.12em] text-neutral-300 group-hover:text-salvaje-mid">
              {t.kicker}
            </span>
            <span className="text-[14px] font-bold">{t.label}</span>
            {active && (
              <span className="absolute bottom-[-1px] left-0 right-0 h-[2px] bg-salvaje-deep" />
            )}
          </Link>
        )
      })}
    </div>
  )
}
