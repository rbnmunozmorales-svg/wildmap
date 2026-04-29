'use client'

import type { ExtraElement } from '../../types'

/**
 * Renderiza un video embebido (YouTube o Vimeo) dentro del bounding box.
 * Convierte URLs comunes al formato `embed`:
 *   youtube.com/watch?v=ID  → youtube.com/embed/ID
 *   youtu.be/ID             → youtube.com/embed/ID
 *   vimeo.com/ID            → player.vimeo.com/video/ID
 *
 * Si la URL no es reconocida, muestra un placeholder.
 */
export function VideoRenderer({ ex }: { ex: ExtraElement }) {
  const url = ex.videoUrl ?? ''
  const embed = toEmbedUrl(url)

  if (!embed) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-neutral-900 text-[12px] text-neutral-300">
        URL no válida
      </div>
    )
  }

  return (
    // pointerEvents none + overlay clickeable es la forma de que el iframe
    // no se trague los pointer events del canvas (drag, select). Cuando
    // el usuario quiere reproducir el video debe abrirlo en otra pestaña
    // o usar la presentación final donde el iframe sí está activo.
    <div className="relative h-full w-full" style={{ pointerEvents: 'none' }}>
      <iframe
        src={embed}
        title="Video"
        frameBorder={0}
        allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        style={{
          width: '100%',
          height: '100%',
          display: 'block',
          background: '#000',
          pointerEvents: 'none',
        }}
      />
    </div>
  )
}

function toEmbedUrl(raw: string): string | null {
  if (!raw) return null
  const trimmed = raw.trim()

  // YouTube — youtube.com/watch?v=ID
  let m = trimmed.match(
    /(?:https?:\/\/)?(?:www\.)?youtube\.com\/watch\?(?:.*?&)?v=([a-zA-Z0-9_-]{6,})/
  )
  if (m) return `https://www.youtube.com/embed/${m[1]}`

  // YouTube short — youtu.be/ID
  m = trimmed.match(/(?:https?:\/\/)?youtu\.be\/([a-zA-Z0-9_-]{6,})/)
  if (m) return `https://www.youtube.com/embed/${m[1]}`

  // YouTube embed already
  m = trimmed.match(
    /(?:https?:\/\/)?(?:www\.)?youtube\.com\/embed\/([a-zA-Z0-9_-]{6,})/
  )
  if (m) return `https://www.youtube.com/embed/${m[1]}`

  // Vimeo — vimeo.com/ID
  m = trimmed.match(/(?:https?:\/\/)?(?:www\.)?vimeo\.com\/(\d+)/)
  if (m) return `https://player.vimeo.com/video/${m[1]}`

  // Vimeo player ya
  m = trimmed.match(/(?:https?:\/\/)?player\.vimeo\.com\/video\/(\d+)/)
  if (m) return `https://player.vimeo.com/video/${m[1]}`

  return null
}
