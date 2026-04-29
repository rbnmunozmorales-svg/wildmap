'use client'

import { useEffect, useState } from 'react'
import type { CanvasApi } from './SlideEditorCanvas'
import type { SidebarPanelId } from './EditorSidebar'
import { PlantillasPanel } from './panels/PlantillasPanel'
import { ElementosPanel } from './panels/ElementosPanel'
import { TextoPanel } from './panels/TextoPanel'
import { SubidosPanel } from './panels/SubidosPanel'
import { FotosPanel } from './panels/FotosPanel'
import { VideoPanel } from './panels/VideoPanel'

/**
 * Wrapper del panel expandido (240px) que cambia de contenido según la
 * categoría activa de la sidebar. Animación suave de apertura/cierre
 * con CSS transitions (200ms ease).
 */

interface Props {
  /** Categoría activa o null si está cerrado. */
  active: SidebarPanelId | null
  api: CanvasApi | null
  slideId: string
  onClose: () => void
}

const TITLES: Record<SidebarPanelId, string> = {
  plantillas: 'Plantillas',
  elementos: 'Elementos',
  texto: 'Texto',
  subidos: 'Subidos',
  fotos: 'Fotos',
  video: 'Video',
  audio: 'Audio',
}

export function EditorSidePanel({ active, api, slideId, onClose }: Props) {
  // Mantenemos el último panel renderizado durante la animación de cierre
  // para que no desaparezca abruptamente. Cuando active vuelve a null,
  // el wrapper transitions out (width 0) pero `lastActive` sigue
  // mostrando contenido por 200ms.
  const [lastActive, setLastActive] = useState<SidebarPanelId | null>(null)
  useEffect(() => {
    if (active) setLastActive(active)
  }, [active])

  const isOpen = active !== null
  const renderId = active ?? lastActive

  return (
    <div
      className="relative h-full overflow-hidden bg-white"
      style={{
        width: isOpen ? 240 : 0,
        borderRight: isOpen ? '1px solid #E8E8E8' : 'none',
        boxShadow: isOpen ? '4px 0 12px rgba(0,0,0,0.04)' : 'none',
        transition: 'width 200ms ease',
      }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      {/* Contenido fijo a 240px aunque el wrapper esté en transición */}
      <div className="flex h-full w-[240px] flex-col">
        <div
          className="flex items-center justify-between px-4 py-3"
          style={{ borderBottom: '1px solid #E8E8E8' }}
        >
          <h3 className="text-[13px] font-bold text-neutral-900">
            {renderId ? TITLES[renderId] : ''}
          </h3>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={onClose}
            className="flex h-6 w-6 items-center justify-center rounded-md text-[14px] text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
            title="Cerrar panel"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          {renderId === 'plantillas' && <PlantillasPanel api={api} />}
          {renderId === 'elementos' && <ElementosPanel api={api} />}
          {renderId === 'texto' && <TextoPanel api={api} />}
          {renderId === 'subidos' && <SubidosPanel api={api} slideId={slideId} />}
          {renderId === 'fotos' && <FotosPanel api={api} />}
          {renderId === 'video' && <VideoPanel api={api} />}
          {renderId === 'audio' && (
            <div className="flex h-full items-center justify-center px-4 text-center text-[12px] text-neutral-400">
              🎵 Audio disponible próximamente.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
