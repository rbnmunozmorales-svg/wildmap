'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import {
  searchUnsplashImages,
  type StockImage,
} from '../../services/searchStockImages'

interface Props {
  /** Subir archivo desde el ordenador. Devuelve URL pública o null. */
  onUpload: (file: File) => Promise<string | null>
  /** Confirmar imagen elegida (URL + crédito opcional). */
  onPick: (url: string, credit?: string) => void
  onClose: () => void
}

/**
 * Modal para añadir imagen a la slide. Dos pestañas:
 *   1. Subir — drag & drop + file picker (existente)
 *   2. Buscar — búsqueda en Unsplash (necesita UNSPLASH_ACCESS_KEY)
 *
 * Si la key no está configurada, la pestaña Buscar muestra un mensaje
 * con instrucciones para registrarse gratis (50 búsquedas/hora).
 */
export function ImagePickerModal({ onUpload, onPick, onClose }: Props) {
  const [tab, setTab] = useState<'upload' | 'search'>('upload')
  const [dragOver, setDragOver] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isUploading, startUpload] = useTransition()
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [results, setResults] = useState<StockImage[]>([])
  const [searchError, setSearchError] = useState<string | null>(null)
  const [needsKey, setNeedsKey] = useState(false)
  const [isSearching, startSearch] = useTransition()
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  // Esc para cerrar
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // Debounce de búsqueda 400ms
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 400)
    return () => clearTimeout(t)
  }, [query])

  useEffect(() => {
    if (tab !== 'search' || !debouncedQuery) {
      setResults([])
      return
    }
    startSearch(async () => {
      const res = await searchUnsplashImages(debouncedQuery)
      setResults(res.images)
      setSearchError(res.error ?? null)
      setNeedsKey(res.needsKey ?? false)
    })
  }, [debouncedQuery, tab])

  function handleFile(file: File) {
    setError(null)
    if (file.size > 10 * 1024 * 1024) {
      setError('Máximo 10 MB')
      return
    }
    if (!/^image\/(png|jpeg|webp|svg\+xml)/.test(file.type)) {
      setError(`Formato no soportado: ${file.type}`)
      return
    }
    startUpload(async () => {
      const url = await onUpload(file)
      if (!url) {
        setError('Error subiendo')
        return
      }
      onPick(url)
    })
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setDragOver(false)
    const f = e.dataTransfer.files?.[0]
    if (f) handleFile(f)
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl rounded-xl bg-white p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-neutral-900">
            Añadir imagen
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-200 text-[14px] text-neutral-700 hover:bg-neutral-300"
            title="Cerrar (Esc)"
          >
            ✕
          </button>
        </div>

        {/* Tabs */}
        <div className="mb-4 flex gap-1 rounded-md bg-neutral-100 p-1">
          {(['upload', 'search'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setTab(t)}
              className={`flex-1 rounded px-3 py-1.5 text-[12.5px] font-bold transition ${
                tab === t
                  ? 'bg-white text-neutral-900 shadow-sm'
                  : 'text-neutral-500 hover:text-neutral-700'
              }`}
            >
              {t === 'upload' ? '↑ Subir mi imagen' : '🔍 Buscar (Unsplash)'}
            </button>
          ))}
        </div>

        {/* Tab: upload */}
        {tab === 'upload' && (
          <div>
            <label
              onDragOver={(e) => {
                e.preventDefault()
                setDragOver(true)
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-12 transition ${
                dragOver
                  ? 'border-garnet bg-garnet-faint/30'
                  : 'border-neutral-300 bg-neutral-50 hover:border-garnet/40 hover:bg-white'
              }`}
            >
              <span className="text-4xl">
                {isUploading ? '⏳' : dragOver ? '⤵️' : '📤'}
              </span>
              <div className="text-[14px] font-bold text-neutral-900">
                {isUploading
                  ? 'Subiendo…'
                  : dragOver
                    ? 'Suelta para subir'
                    : 'Arrastra una imagen aquí'}
              </div>
              <div className="text-[12px] text-neutral-500">
                o click para seleccionar archivo
              </div>
              <div className="mt-1 text-[10px] text-neutral-400">
                PNG · JPG · WEBP · SVG · máx 10 MB
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                hidden
                disabled={isUploading}
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) handleFile(f)
                  if (e.currentTarget) e.currentTarget.value = ''
                }}
              />
            </label>
            {error && (
              <p className="mt-3 rounded-md border border-status-red/30 bg-status-red-bg px-3 py-2 text-[12px] text-status-red">
                {error}
              </p>
            )}
          </div>
        )}

        {/* Tab: search */}
        {tab === 'search' && (
          <div>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                🔍
              </span>
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ej. mountains, coffee, business meeting..."
                className="block w-full rounded-md border border-neutral-200 bg-neutral-50 py-2.5 pl-9 pr-3 text-[13px] focus:border-garnet focus:bg-white focus:outline-none focus:ring-1 focus:ring-garnet"
              />
            </div>

            <div className="mt-3 max-h-[400px] min-h-[200px] overflow-y-auto">
              {needsKey && (
                <div className="rounded-lg border border-status-orange/30 bg-status-orange-bg/30 p-4 text-[12.5px] text-neutral-700">
                  <div className="mb-2 font-bold text-status-orange">
                    Búsqueda no configurada
                  </div>
                  <p className="mb-2">
                    Para buscar imágenes, configura{' '}
                    <code className="rounded bg-white px-1 py-0.5 text-[11px]">
                      UNSPLASH_ACCESS_KEY
                    </code>{' '}
                    en <code className="rounded bg-white px-1 py-0.5 text-[11px]">.env.local</code>.
                  </p>
                  <p>
                    Regístrate gratis en{' '}
                    <a
                      href="https://unsplash.com/developers"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-garnet underline"
                    >
                      unsplash.com/developers
                    </a>{' '}
                    — 50 búsquedas/hora sin coste.
                  </p>
                </div>
              )}

              {!needsKey && searchError && (
                <p className="rounded-md border border-status-red/30 bg-status-red-bg px-3 py-2 text-[12px] text-status-red">
                  {searchError}
                </p>
              )}

              {!debouncedQuery && !needsKey && (
                <div className="flex h-32 items-center justify-center text-[12px] text-neutral-400">
                  Escribe algo para buscar imágenes…
                </div>
              )}

              {isSearching && (
                <div className="grid grid-cols-3 gap-2">
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <div
                      key={i}
                      className="aspect-[4/3] animate-pulse rounded-md bg-neutral-100"
                    />
                  ))}
                </div>
              )}

              {!isSearching && results.length > 0 && (
                <div className="grid grid-cols-3 gap-2">
                  {results.map((img) => (
                    <button
                      key={img.id}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => onPick(img.url, img.credit)}
                      className="group relative aspect-[4/3] overflow-hidden rounded-md border border-neutral-200 transition hover:border-garnet hover:shadow-md"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={img.thumb}
                        alt={img.credit}
                        className="h-full w-full object-cover transition group-hover:scale-105"
                        loading="lazy"
                      />
                      <span className="absolute bottom-0 left-0 right-0 truncate bg-black/60 px-2 py-1 text-[9px] text-white opacity-0 transition group-hover:opacity-100">
                        {img.credit}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
