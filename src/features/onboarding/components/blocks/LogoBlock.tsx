'use client'

import { useState, useTransition } from 'react'
import { uploadManualLogo, setLogoForLaunch } from '../../services/generateLogos'
import { generateLogosWithAI } from '../../services/generateLogosAI'

interface Props {
  launchId: string
  productName: string
  /** No se usa en V3 — antes era el avatar/nicho para textos. Mantenido por compat. */
  nicho?: string
  primaryColor: string
  secondaryColor: string
  /** Se mantiene por compat con OnboardingFinalizarForm pero no se usa. */
  tone?: string
  /** Idem — antes alimentaba taglines. */
  resultadoPrometido?: string
  initialLogoUrl: string | null
  onChange: (url: string | null) => void
}

const MAX_AI_REGEN = 2 // tras 2 regen, se oculta el botón

/**
 * V3 (2026-04-29). Dos opciones claras:
 *   1. "Sí, subo mi logo"   → drag & drop + click-to-upload visible.
 *   2. "No tengo logo"      → 5 opciones generadas por IA con
 *                             OpenRouter (Gemini Flash Image).
 *                             Regenerar hasta 2 veces.
 *
 * El SVG programático ha sido reemplazado por logos IA reales — tarda
 * más (10-30s en paralelo) pero el resultado es muchísimo más
 * profesional y refleja los colores que el usuario acaba de elegir.
 */
export function LogoBlock({
  launchId,
  productName,
  primaryColor,
  secondaryColor,
  nicho,
  initialLogoUrl,
  onChange,
}: Props) {
  const [logoUrl, setLogoUrl] = useState<string | null>(initialLogoUrl)
  const [mode, setMode] = useState<'choose' | 'upload' | 'ai'>(
    initialLogoUrl ? 'choose' : 'choose'
  )
  const [aiUrls, setAiUrls] = useState<string[]>([])
  const [aiAttempts, setAiAttempts] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const [isUp, startUp] = useTransition()
  const [isAiGen, startAi] = useTransition()
  const [isPick, startPick] = useTransition()

  function clear() {
    setLogoUrl(null)
    onChange(null)
  }

  // ─── Upload manual ───────────────────────────────────────────────────────
  function handleFile(file: File) {
    setError(null)
    const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']
    if (!allowed.includes(file.type)) {
      setError(`Formato no soportado (${file.type}). Usa PNG, JPG, WEBP o SVG.`)
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Máximo 10 MB.')
      return
    }
    const fd = new FormData()
    fd.append('file', file)
    startUp(async () => {
      const res = await uploadManualLogo(launchId, fd)
      if (res.error || !res.url) {
        setError(res.error ?? 'Error subiendo logo')
        return
      }
      setLogoUrl(res.url)
      onChange(res.url)
    })
  }

  function handleDrop(e: React.DragEvent<HTMLLabelElement>) {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file) handleFile(file)
  }

  // ─── Generación IA ───────────────────────────────────────────────────────
  function generateAI() {
    if (!productName.trim()) {
      setError('Necesito el nombre del producto antes de generar logos')
      return
    }
    if (aiAttempts > MAX_AI_REGEN) return
    setError(null)
    startAi(async () => {
      const res = await generateLogosWithAI({
        launchId,
        productName: productName.trim(),
        primaryColor,
        secondaryColor,
        count: 5,
        // Inyectamos el nicho/sector si lo tenemos (skill logo-generation
        // lo usa para anclar el feel del logo al sector).
        sector: nicho?.trim() || undefined,
      })
      if (res.error || res.urls.length === 0) {
        setError(res.error ?? 'No se generaron logos')
        return
      }
      setAiUrls(res.urls)
      setAiAttempts((n) => n + 1)
    })
  }

  function pickAi(url: string) {
    setError(null)
    startPick(async () => {
      const res = await setLogoForLaunch(launchId, url)
      if (!res.success) {
        setError(res.error ?? 'No se pudo guardar el logo')
        return
      }
      setLogoUrl(url)
      onChange(url)
    })
  }

  return (
    <div className="space-y-5">
      <div>
        <h3 className="font-display text-xl font-bold text-neutral-900">¿Tienes logo?</h3>
        <p className="mt-1 text-sm text-neutral-600">
          Sube el tuyo o deja que la IA genere 5 propuestas con tus colores.
        </p>
      </div>

      {/* Logo actual (si existe) */}
      {logoUrl && (
        <div className="flex items-center gap-4 rounded-xl border border-neutral-200 bg-white p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={logoUrl}
            alt="Logo elegido"
            className="h-24 w-24 rounded border border-neutral-100 bg-neutral-50 object-contain p-2"
          />
          <div className="flex-1">
            <div className="text-xs font-bold uppercase tracking-wider text-status-green">
              ✓ Logo configurado
            </div>
            <p className="mt-1 text-sm text-neutral-600">
              Puedes cambiarlo eligiendo otra opción abajo.
            </p>
          </div>
          <button
            type="button"
            onClick={clear}
            className="text-xs font-bold text-status-red hover:underline"
          >
            Quitar
          </button>
        </div>
      )}

      {/* Selector de modo: Sí / No */}
      <div className="grid gap-3 md:grid-cols-2">
        <button
          type="button"
          onClick={() => setMode('upload')}
          className={`rounded-xl border-2 p-4 text-left transition ${
            mode === 'upload'
              ? 'border-salvaje bg-salvaje-faint/30'
              : 'border-neutral-200 bg-white hover:border-salvaje/40'
          }`}
        >
          <div className="text-2xl">📤</div>
          <div className="mt-2 text-sm font-bold text-neutral-900">Sí, subo mi logo</div>
          <div className="mt-0.5 text-xs text-neutral-500">PNG, JPG, WEBP o SVG · 10 MB máx.</div>
        </button>
        <button
          type="button"
          onClick={() => setMode('ai')}
          className={`rounded-xl border-2 p-4 text-left transition ${
            mode === 'ai'
              ? 'border-salvaje bg-salvaje-faint/30'
              : 'border-neutral-200 bg-white hover:border-salvaje/40'
          }`}
        >
          <div className="text-2xl">✨</div>
          <div className="mt-2 text-sm font-bold text-neutral-900">No tengo logo</div>
          <div className="mt-0.5 text-xs text-neutral-500">
            La IA genera 5 propuestas con tus colores.
          </div>
        </button>
      </div>

      {/* Modo: subir */}
      {mode === 'upload' && (
        <label
          onDragOver={(e) => {
            e.preventDefault()
            setDragOver(true)
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-8 transition ${
            dragOver
              ? 'border-salvaje bg-salvaje-faint/30'
              : 'border-neutral-300 bg-white hover:border-salvaje/40'
          }`}
        >
          <span className="text-3xl">{isUp ? '⏳' : dragOver ? '⤵️' : '📤'}</span>
          <div className="text-sm font-bold text-neutral-900">
            {isUp
              ? 'Subiendo…'
              : dragOver
                ? 'Suelta para subir'
                : 'Arrastra tu logo aquí'}
          </div>
          <div className="text-xs text-neutral-500">o click para elegir archivo</div>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            className="hidden"
            disabled={isUp}
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) handleFile(f)
            }}
          />
        </label>
      )}

      {/* Modo: generar IA */}
      {mode === 'ai' && (
        <div className="space-y-3">
          {aiUrls.length === 0 && !isAiGen && (
            <button
              type="button"
              onClick={generateAI}
              disabled={!productName.trim() || isAiGen}
              className="w-full rounded-xl border-2 border-dashed border-salvaje/40 bg-salvaje-faint/20 p-6 text-center transition hover:bg-salvaje-faint/40 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <div className="text-2xl">✦</div>
              <div className="mt-2 text-sm font-bold text-salvaje">
                {productName.trim()
                  ? `Generar 5 logos con IA para "${productName}"`
                  : 'Escribe primero el nombre del producto'}
              </div>
              <div className="mt-1 text-[11px] text-neutral-500">
                Tarda 10-30s · usa tus colores: {primaryColor} + {secondaryColor}
              </div>
            </button>
          )}

          {isAiGen && (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
              {[0, 1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="aspect-square animate-pulse rounded-lg border border-neutral-200 bg-neutral-100"
                />
              ))}
            </div>
          )}

          {aiUrls.length > 0 && !isAiGen && (
            <>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
                {aiUrls.map((url, i) => (
                  <button
                    key={url}
                    type="button"
                    onClick={() => pickAi(url)}
                    disabled={isPick}
                    className={`group aspect-square overflow-hidden rounded-lg border-2 bg-white transition hover:border-salvaje hover:shadow-md disabled:opacity-50 ${
                      logoUrl === url ? 'border-salvaje ring-2 ring-salvaje/30' : 'border-neutral-200'
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt={`Logo opción ${i + 1}`}
                      className="h-full w-full object-contain p-2"
                    />
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-neutral-500">
                  Click en una para usarla. Regeneración {aiAttempts}/{MAX_AI_REGEN + 1}.
                </span>
                {aiAttempts <= MAX_AI_REGEN ? (
                  <button
                    type="button"
                    onClick={generateAI}
                    disabled={isAiGen || isPick}
                    className="text-xs font-bold text-salvaje hover:underline disabled:cursor-not-allowed disabled:text-neutral-400 disabled:no-underline"
                  >
                    ↻ Generar otras 5
                  </button>
                ) : (
                  <span className="text-[11px] text-neutral-400">
                    Sin más regeneraciones
                  </span>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-status-red bg-status-red-bg p-3 text-sm text-status-red">
          {error}
        </div>
      )}
    </div>
  )
}
