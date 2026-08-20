'use client'

import { useState } from 'react'
import type { CanvasApi } from '../SlideEditorCanvas'

/**
 * Panel "Video" — pega URL de YouTube/Vimeo, ve preview y añade el
 * video como elemento extra a la slide.
 */
export function VideoPanel({ api }: { api: CanvasApi | null }) {
  const [url, setUrl] = useState('')
  const [error, setError] = useState<string | null>(null)

  const embed = toEmbedUrl(url)

  function handleAdd() {
    const t = url.trim()
    if (!t) {
      setError('Pega una URL de YouTube o Vimeo')
      return
    }
    if (!toEmbedUrl(t)) {
      setError('URL no reconocida')
      return
    }
    api?.addVideoFromUrl(t)
    setUrl('')
    setError(null)
  }

  return (
    <div>
      <p className="mb-2 text-[11px] text-neutral-500">
        Pega una URL de YouTube o Vimeo. Se incrustará como video
        redimensionable.
      </p>
      <input
        type="url"
        value={url}
        onChange={(e) => {
          setUrl(e.target.value)
          setError(null)
        }}
        placeholder="https://youtube.com/watch?v=…"
        className="block w-full rounded-md border border-neutral-200 bg-neutral-50 px-2.5 py-2 text-[12px] focus:border-salvaje focus:bg-white focus:outline-none focus:ring-1 focus:ring-salvaje"
      />
      {error && (
        <p className="mt-1 text-[11px] text-status-red">{error}</p>
      )}

      {embed && (
        <div className="mt-3 overflow-hidden rounded-md border border-neutral-200">
          <iframe
            src={embed}
            title="Preview"
            className="aspect-video w-full"
            allow="accelerometer; encrypted-media; picture-in-picture"
          />
        </div>
      )}

      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={handleAdd}
        disabled={!embed}
        className="mt-3 w-full rounded-md bg-salvaje-deep px-3 py-2 text-[12px] font-bold text-cream transition hover:bg-salvaje-mid disabled:cursor-not-allowed disabled:bg-neutral-300"
      >
        Añadir a la slide
      </button>
    </div>
  )
}

function toEmbedUrl(raw: string): string | null {
  if (!raw) return null
  const t = raw.trim()
  let m = t.match(
    /(?:https?:\/\/)?(?:www\.)?youtube\.com\/watch\?(?:.*?&)?v=([a-zA-Z0-9_-]{6,})/
  )
  if (m) return `https://www.youtube.com/embed/${m[1]}`
  m = t.match(/(?:https?:\/\/)?youtu\.be\/([a-zA-Z0-9_-]{6,})/)
  if (m) return `https://www.youtube.com/embed/${m[1]}`
  m = t.match(/(?:https?:\/\/)?(?:www\.)?vimeo\.com\/(\d+)/)
  if (m) return `https://player.vimeo.com/video/${m[1]}`
  return null
}
