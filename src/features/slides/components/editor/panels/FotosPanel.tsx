'use client'

import { useRef, useState, useTransition } from 'react'
import type { CanvasApi } from '../SlideEditorCanvas'
import { generateSlideImageAI } from '../../../services/generateSlideImageAI'

/**
 * Panel "Crear con IA" — generación de imágenes con OpenRouter Gemini
 * Flash Image (text-to-image puro). Reemplaza la integración anterior
 * con Unsplash. Sin Replicate, sin fal.ai (per memoria del proyecto).
 *
 * UX:
 *   1. Textarea con placeholder (ejemplo Spanish)
 *   2. Botón "Generar imagen" (granate)
 *   3. Tras generar: preview + "Añadir a la slide" + "Regenerar"
 *   4. Botón secundario "Subir desde mi ordenador" siempre visible
 */
export function FotosPanel({
  api,
  slideId,
}: {
  api: CanvasApi | null
  slideId: string
}) {
  const [prompt, setPrompt] = useState('')
  const [generated, setGenerated] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isGenerating, startGenerate] = useTransition()
  const [isUploading, startUpload] = useTransition()
  const fileRef = useRef<HTMLInputElement | null>(null)

  function handleGenerate() {
    if (!prompt.trim()) {
      setError('Describe la imagen que quieres generar')
      return
    }
    setError(null)
    startGenerate(async () => {
      const res = await generateSlideImageAI(prompt, slideId)
      if (res.error || !res.url) {
        setError(res.error ?? 'No se pudo generar')
        return
      }
      setGenerated(res.url)
    })
  }

  function handleAdd() {
    if (!generated || !api) return
    api.addImageFromUrl(generated)
    // Reseteo para próxima generación
    setGenerated(null)
    setPrompt('')
  }

  function handleUpload(file: File) {
    if (!api) return
    setError(null)
    startUpload(async () => {
      const url = await api.uploadAsset(file)
      if (!url) {
        setError('Error subiendo')
        return
      }
      api.addImageFromUrl(url)
    })
  }

  return (
    <div className="space-y-3">
      <p className="text-[11px] text-neutral-500">
        Describe la imagen que quieres y la IA la genera (OpenRouter +
        Gemini Flash Image).
      </p>

      <textarea
        value={prompt}
        onChange={(e) => {
          setPrompt(e.target.value)
          setError(null)
        }}
        rows={4}
        placeholder="Describe la imagen que quieres... Ej: mujer emprendedora trabajando en su laptop en una cafetería moderna"
        disabled={isGenerating}
        className="block w-full resize-none rounded-md border border-neutral-200 bg-neutral-50 px-2.5 py-2 text-[12px] focus:border-salvaje focus:bg-white focus:outline-none focus:ring-1 focus:ring-salvaje disabled:opacity-50"
      />

      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={handleGenerate}
        disabled={isGenerating || !prompt.trim()}
        className="flex w-full items-center justify-center gap-1.5 rounded-md bg-salvaje-deep px-3 py-2 text-[12px] font-bold text-cream transition hover:bg-salvaje-mid disabled:cursor-not-allowed disabled:bg-neutral-300"
      >
        {isGenerating ? (
          <>
            <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-cream/30 border-t-cream" />
            <span>Generando…</span>
          </>
        ) : (
          <>
            <span>✦</span>
            <span>Generar imagen</span>
          </>
        )}
      </button>

      {error && (
        <p className="rounded-md border border-status-red/30 bg-status-red-bg px-2.5 py-2 text-[11px] text-status-red">
          {error}
        </p>
      )}

      {generated && !isGenerating && (
        <div className="space-y-2 rounded-md border border-neutral-200 bg-white p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={generated}
            alt="Imagen generada"
            className="block aspect-video w-full rounded object-cover"
          />
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleAdd}
              className="rounded-md bg-salvaje-deep px-2 py-1.5 text-[11px] font-bold text-cream hover:bg-salvaje-mid"
            >
              Añadir a slide
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleGenerate}
              className="rounded-md border border-salvaje/40 bg-white px-2 py-1.5 text-[11px] font-bold text-salvaje hover:bg-salvaje-faint"
            >
              ↻ Regenerar
            </button>
          </div>
        </div>
      )}

      {/* Separador + botón secundario para subir manual */}
      <div className="border-t border-neutral-100 pt-3">
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => fileRef.current?.click()}
          disabled={isUploading}
          className="flex w-full items-center justify-center gap-1.5 rounded-md border border-neutral-200 bg-white px-3 py-2 text-[11.5px] font-bold text-neutral-700 transition hover:border-neutral-400 hover:bg-neutral-50 disabled:opacity-50"
        >
          {isUploading ? '⏳ Subiendo…' : '↑ Subir desde mi ordenador'}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) handleUpload(f)
            if (e.currentTarget) e.currentTarget.value = ''
          }}
        />
      </div>
    </div>
  )
}
