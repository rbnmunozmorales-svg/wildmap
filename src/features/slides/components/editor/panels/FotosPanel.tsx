'use client'

import { useEffect, useState, useTransition } from 'react'
import type { CanvasApi } from '../SlideEditorCanvas'
import {
  searchUnsplashImages,
  type StockImage,
} from '../../../services/searchStockImages'

/**
 * Panel "Fotos" — buscador de imágenes de Unsplash. Misma lógica que
 * el modal anterior (que se eliminó al pasar a la sidebar). Necesita
 * UNSPLASH_ACCESS_KEY en .env.local.
 */
export function FotosPanel({ api }: { api: CanvasApi | null }) {
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [results, setResults] = useState<StockImage[]>([])
  const [error, setError] = useState<string | null>(null)
  const [needsKey, setNeedsKey] = useState(false)
  const [isSearching, startSearch] = useTransition()

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim()), 400)
    return () => clearTimeout(t)
  }, [query])

  useEffect(() => {
    if (!debounced) {
      setResults([])
      return
    }
    startSearch(async () => {
      const res = await searchUnsplashImages(debounced)
      setResults(res.images)
      setError(res.error ?? null)
      setNeedsKey(res.needsKey ?? false)
    })
  }, [debounced])

  return (
    <div>
      <p className="mb-2 text-[11px] text-neutral-500">
        Busca imágenes de Unsplash. Click en una para añadirla.
      </p>
      <div className="relative mb-3">
        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[12px] text-neutral-400">
          🔍
        </span>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="mountains, business…"
          className="block w-full rounded-md border border-neutral-200 bg-neutral-50 py-2 pl-7 pr-2.5 text-[12px] focus:border-garnet focus:bg-white focus:outline-none focus:ring-1 focus:ring-garnet"
        />
      </div>

      {needsKey && (
        <div className="rounded-md border border-status-orange/30 bg-status-orange-bg/30 p-2.5 text-[11px] text-neutral-700">
          <div className="mb-1 font-bold text-status-orange">Búsqueda no configurada</div>
          <p>
            Configura{' '}
            <code className="rounded bg-white px-1 text-[10px]">
              UNSPLASH_ACCESS_KEY
            </code>{' '}
            en <code className="rounded bg-white px-1 text-[10px]">.env.local</code>.
          </p>
          <p className="mt-1">
            Registro gratis:{' '}
            <a
              href="https://unsplash.com/developers"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-garnet underline"
            >
              unsplash.com/developers
            </a>
          </p>
        </div>
      )}

      {!needsKey && error && (
        <p className="rounded-md border border-status-red/30 bg-status-red-bg px-2.5 py-2 text-[11px] text-status-red">
          {error}
        </p>
      )}

      {!debounced && !needsKey && (
        <div className="flex h-24 items-center justify-center text-[11px] text-neutral-400">
          Escribe para buscar…
        </div>
      )}

      {isSearching && (
        <div className="grid grid-cols-2 gap-2">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="aspect-square animate-pulse rounded-md bg-neutral-100"
            />
          ))}
        </div>
      )}

      {!isSearching && results.length > 0 && (
        <div className="grid grid-cols-2 gap-2">
          {results.map((img) => (
            <button
              key={img.id}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => api?.addImageFromUrl(img.url, img.credit)}
              title={img.credit}
              className="aspect-square overflow-hidden rounded-md border border-neutral-200 transition hover:border-garnet hover:shadow-sm"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.thumb}
                alt={img.credit}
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
