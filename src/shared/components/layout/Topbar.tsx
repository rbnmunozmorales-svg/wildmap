'use client'

import type { ReactNode } from 'react'

import { useTituloDeRuta } from './TituloDeRuta'

interface TopbarProps {
  /** Opcional: si no viene, se deduce de la ruta. */
  titulo?: string
  acciones?: ReactNode
  /** Lo que va antes del título. Hoy, el botón del menú en el móvil. */
  izquierda?: ReactNode
  /** La frase del día. Se calcula en el servidor y llega hecha. */
  frase?: string
}

export function Topbar({ titulo, acciones, izquierda, frase }: TopbarProps) {
  const tituloRuta = useTituloDeRuta()
  const texto = titulo ?? tituloRuta
  return (
    <header className="flex h-topbar flex-shrink-0 items-center gap-3 border-b border-neutral-100 bg-white px-4 shadow-soft sm:px-6">
      {izquierda}
      {/* `truncate`: un título largo en una pantalla estrecha se corta con
          puntos suspensivos en vez de partirse en tres líneas y empujar
          la campana y el retrato fuera de la vista. */}
      <h1 className="min-w-0 truncate font-display text-base font-semibold text-salvaje-deep">
        {texto}
      </h1>

      {/* LA FRASE DEL DÍA.
          En el centro y en voz baja. No compite con el título ni
          con la campana: si gritara, a la tercera mañana nadie la
          leería.

          Se esconde por debajo de `lg` a propósito. En un móvil esta
          barra ya va justa con el botón del menú, el título y el
          retrato, y meter aquí una línea más parte el renglón o
          empuja la campana fuera de la pantalla. Vale más no verla
          en el móvil que verla rompiendo la casa. */}
      <p className="hidden min-w-0 flex-1 truncate px-6 text-center text-[13px] italic leading-none text-neutral-400 lg:block">
        {frase}
      </p>

      {/* EL HUECO DEL MÓVIL.
          El título dejó de llevar `flex-1` para que la frase pudiera
          quedarse el centro. Pero en el móvil la frase no se pinta, y
          sin algo que empuje, el retrato y la campana se despegan del
          borde derecho y se pegan al título. Esto es ese empujón. */}
      <div className="flex-1 lg:hidden" />

      {acciones && <div className="flex flex-shrink-0 items-center gap-2">{acciones}</div>}
    </header>
  )
}
