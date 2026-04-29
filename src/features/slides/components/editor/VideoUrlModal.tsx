'use client'

import { useEffect, useState } from 'react'

interface Props {
  onConfirm: (url: string) => void
  onClose: () => void
}

/**
 * Modal pequeño para pegar una URL de YouTube o Vimeo. Valida el
 * formato antes de confirmar — el VideoRenderer acepta los mismos
 * patrones (youtube.com/watch, youtu.be, vimeo.com).
 */
export function VideoUrlModal({ onConfirm, onClose }: Props) {
  const [url, setUrl] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  function handleConfirm() {
    const t = url.trim()
    if (!t) {
      setError('Pega una URL de YouTube o Vimeo')
      return
    }
    if (!/youtube\.com|youtu\.be|vimeo\.com/.test(t)) {
      setError('URL no reconocida — debe ser de YouTube o Vimeo')
      return
    }
    onConfirm(t)
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-xl bg-white p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-neutral-900">
            Añadir video
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-200 text-[14px] text-neutral-700 hover:bg-neutral-300"
          >
            ✕
          </button>
        </div>
        <p className="mb-3 text-[12px] text-neutral-600">
          Pega una URL de YouTube o Vimeo. El video se incrustará en la
          slide y podrá redimensionarse / moverse como cualquier elemento.
        </p>
        <input
          type="url"
          autoFocus
          value={url}
          onChange={(e) => {
            setUrl(e.target.value)
            setError(null)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleConfirm()
          }}
          placeholder="https://youtube.com/watch?v=..."
          className="block w-full rounded-md border border-neutral-200 bg-neutral-50 px-3 py-2 text-[13px] focus:border-garnet focus:bg-white focus:outline-none focus:ring-1 focus:ring-garnet"
        />
        {error && (
          <p className="mt-2 text-[12px] text-status-red">{error}</p>
        )}
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-neutral-200 bg-white px-3 py-1.5 text-[12px] font-bold text-neutral-700 hover:bg-neutral-100"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="rounded-md bg-garnet-deep px-4 py-1.5 text-[12px] font-bold text-cream hover:bg-garnet-mid"
          >
            Añadir video
          </button>
        </div>
      </div>
    </div>
  )
}
