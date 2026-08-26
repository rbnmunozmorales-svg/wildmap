'use client'

import type { ReactNode } from 'react'

import { useTituloDeRuta } from './TituloDeRuta'

interface TopbarProps {
  /** Opcional: si no viene, se deduce de la ruta. */
  title?: string
  actions?: ReactNode
}

export function Topbar({ title, actions }: TopbarProps) {
  const tituloRuta = useTituloDeRuta()
  const texto = title ?? tituloRuta
  return (
    <header className="flex h-topbar flex-shrink-0 items-center gap-3 border-b border-neutral-100 bg-white px-6 shadow-soft">
      <h1 className="flex-1 font-display text-base font-semibold text-salvaje-deep">
        {texto}
      </h1>
      {actions && (
        <div className="flex items-center gap-2">{actions}</div>
      )}
    </header>
  )
}
