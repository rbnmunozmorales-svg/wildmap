'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

interface Tab {
  href: string
  label: string
}

interface TabsProps {
  tabs: Tab[]
}

/** Tabs estilo mockup: underline granate en la activa, hover granate en el resto. */
export function Tabs({ tabs }: TabsProps) {
  const pathname = usePathname()

  return (
    <div className="mb-6 flex gap-0 border-b-2 border-neutral-100">
      {tabs.map((t) => {
        const isActive =
          pathname === t.href || pathname.startsWith(`${t.href}/`)
        return (
          <Link
            key={t.href}
            href={t.href}
            className={`-mb-[2px] border-b-2 px-5 py-2 text-[13.5px] font-medium transition-colors ${
              isActive
                ? 'border-salvaje text-salvaje'
                : 'border-transparent text-neutral-500 hover:text-salvaje'
            }`}
          >
            {t.label}
          </Link>
        )
      })}
    </div>
  )
}
