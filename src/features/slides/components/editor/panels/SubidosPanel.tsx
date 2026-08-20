'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import type { CanvasApi } from '../SlideEditorCanvas'
import { listLaunchAssets } from '../../../services/deckCRUD'

/**
 * Panel "Subidos" — galería de imágenes que el usuario ha subido en
 * este lanzamiento (path `slides/{launchId}/`). Click en una añade
 * el extra a la slide. Botón "Subir imagen" arriba para añadir más.
 */

export function SubidosPanel({
  api,
  slideId,
}: {
  api: CanvasApi | null
  slideId: string
}) {
  const [urls, setUrls] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isUploading, startUpload] = useTransition()
  const fileRef = useRef<HTMLInputElement | null>(null)

  async function load() {
    setLoading(true)
    setError(null)
    const res = await listLaunchAssets(slideId)
    setLoading(false)
    if (res.error) setError(res.error)
    setUrls(res.urls)
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slideId])

  function handleFile(file: File) {
    if (!api) return
    setError(null)
    startUpload(async () => {
      const url = await api.uploadAsset(file)
      if (!url) {
        setError('Error subiendo')
        return
      }
      api.addImageFromUrl(url)
      // Recargar la lista
      load()
    })
  }

  return (
    <div>
      <p className="mb-2 text-[11px] text-neutral-500">
        Tus imágenes subidas. Click en una para añadirla a la slide.
      </p>
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => fileRef.current?.click()}
        disabled={isUploading}
        className="mb-3 flex w-full items-center justify-center gap-2 rounded-md border border-dashed border-neutral-300 bg-neutral-50 px-3 py-2.5 text-[12px] font-bold text-neutral-700 transition hover:border-salvaje hover:bg-white disabled:opacity-50"
      >
        {isUploading ? '⏳ Subiendo…' : '↑ Subir imagen'}
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) handleFile(f)
          if (e.currentTarget) e.currentTarget.value = ''
        }}
      />

      {loading && (
        <div className="grid grid-cols-2 gap-2">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="aspect-square animate-pulse rounded-md bg-neutral-100"
            />
          ))}
        </div>
      )}

      {error && (
        <p className="rounded-md border border-status-red/30 bg-status-red-bg px-2.5 py-2 text-[11px] text-status-red">
          {error}
        </p>
      )}

      {!loading && !error && urls.length === 0 && (
        <div className="rounded-md border border-dashed border-neutral-200 bg-neutral-50 p-4 text-center text-[11px] text-neutral-400">
          Aún no has subido imágenes. Pulsa "Subir imagen" arriba.
        </div>
      )}

      {!loading && urls.length > 0 && (
        <div className="grid grid-cols-2 gap-2">
          {urls.map((url) => (
            <button
              key={url}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => api?.addImageFromUrl(url)}
              className="aspect-square overflow-hidden rounded-md border border-neutral-200 transition hover:border-salvaje hover:shadow-sm"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt=""
                className="h-full w-full object-cover"
                loading="lazy"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
