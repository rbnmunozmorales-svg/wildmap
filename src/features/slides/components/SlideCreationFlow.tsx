'use client'

import { useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { ThemeSelectorGrid } from './themes/ThemeSelectorGrid'
import { ImageSelector } from './ImageSelector'
import { generateDeck } from '../services/generateDeck'
import { DEFAULT_THEME_ID, type ThemeId } from '../themes'
import type { ImageMode } from '../types'

interface Props {
  brandAccent?: string
  /** V6 — color secundario para los previews del selector de temas. */
  brandSecondary?: string
  /** V6 — tema actualmente elegido (de launches.theme_id). */
  currentThemeId?: ThemeId | null
}

const PROGRESS_BASE = [
  'Analizando tu oferta…',
  'Definiendo el avatar para los slides…',
  'Construyendo la fase de Despegue…',
  'Creando las 3 claves del Vuelo…',
  'Diseñando el Aterrizaje y la presentación de la oferta…',
  'Preparando el Cierre con CTAs y testimonios…',
  'Añadiendo el guión del presentador…',
  'Compilando indicaciones de dirección…',
]

const PROGRESS_WITH_IMAGES = [
  ...PROGRESS_BASE,
  'Lanzando 12 imágenes en paralelo…',
  'Generando Bienvenida + Cierre de Poder en paralelo…',
  'Generando 3 imágenes de tu historia personal en paralelo…',
  'Generando 3 imágenes de las historias del Vuelo en paralelo…',
  'Generando Historia de transición + 2 testimonios en paralelo…',
  'Subiendo todas las imágenes a tu deck…',
  'Esperando a que terminen las últimas imágenes…',
]

/**
 * Wizard estilo Gamma: 3 pasos antes de generar (Plantilla → Imágenes →
 * Generación con barra de progreso). Al terminar, redirige a /slides para
 * mostrar la cuadrícula con el deck recién creado.
 */
export function SlideCreationFlow({
  brandAccent,
  brandSecondary,
  currentThemeId,
}: Props) {
  const router = useRouter()
  const [step, setStep] = useState<1 | 2 | 3>(1)
  // V6: el wizard ahora elige TEMAS visuales (Elegante Cálido, Dark Luxury…)
  // en lugar de los 6 templates legacy. La elección se persiste en
  // launches.theme_id + slide_decks.theme_id vía generateDeck.
  const [themeId, setThemeId] = useState<ThemeId>(currentThemeId ?? DEFAULT_THEME_ID)
  const [imageMode, setImageMode] = useState<ImageMode>('none')
  const [error, setError] = useState<string | null>(null)
  const [progressIdx, setProgressIdx] = useState(0)
  const [, startTransition] = useTransition()
  const [busy, setBusy] = useState(false)

  // Lista de mensajes según si vamos a generar imágenes IA o no.
  const progressMessages = imageMode === 'ai' ? PROGRESS_WITH_IMAGES : PROGRESS_BASE
  const tickMs = imageMode === 'ai' ? 4200 : 2200

  // Rotar mensajes de progreso mientras se genera. La barra NUNCA llega al
  // 100% por sí sola — se queda en el penúltimo mensaje hasta que el server
  // confirma que terminó (ahí saltamos al último).
  useEffect(() => {
    if (step !== 3 || !busy) return
    const id = setInterval(() => {
      setProgressIdx((i) => Math.min(i + 1, progressMessages.length - 2))
    }, tickMs)
    return () => clearInterval(id)
  }, [step, busy, progressMessages.length, tickMs])

  function go(next: 1 | 2 | 3) {
    setError(null)
    setStep(next)
  }

  function startGeneration() {
    setStep(3)
    setBusy(true)
    setProgressIdx(0)
    setError(null)
    startTransition(async () => {
      // Try/catch global — si CUALQUIER cosa rompe entre la llamada y el
      // redirect, el usuario ve el error en pantalla en vez de quedarse
      // colgado en silencio.
      try {
        console.log('[Slides] 1. Llamando a generateDeck...', { themeId, imageMode })
        // template legacy queda en 'minimalist_light' por compat de schema —
        // el renderer prioriza theme_id cuando está presente, así que no
        // afecta visualmente.
        const res = await generateDeck({
          template: 'minimalist_light',
          imageMode,
          themeId,
        })
        console.log('[Slides] 2. generateDeck devolvió:', res)

        if (!res.success) {
          console.error('[Slides] generateDeck error:', res.error)
          setBusy(false)
          setError(res.error ?? 'Error al generar el deck')
          return
        }

        if (!res.deckId) {
          console.error('[Slides] generateDeck OK pero sin deckId')
          setBusy(false)
          setError('Generación completada pero sin ID de deck')
          return
        }

        console.log(
          '[Slides] 3. Deck creado:',
          res.deckId,
          'slides insertados:',
          res.insertedCount
        )
        setProgressIdx(progressMessages.length - 1)

        // Pausa breve para que el último mensaje sea visible y luego redirige
        await new Promise((r) => setTimeout(r, 400))
        console.log('[Slides] 4. Redirigiendo a /slides…')
        router.push('/slides')
        // Forzamos un refresh por si el RSC cache estaba sirviendo /slides
        // como redirect a /slides/new (deck antes en estado generating).
        router.refresh()
      } catch (e) {
        console.error('[Slides] Excepción no capturada:', e)
        setBusy(false)
        setError(
          e instanceof Error
            ? `Error inesperado: ${e.message}`
            : 'Error inesperado durante la generación'
        )
      }
    })
  }

  return (
    <div className="mx-auto max-w-4xl">
      {/* Stepper visual */}
      <div className="mb-8 flex items-center gap-2">
        {[1, 2, 3].map((n) => (
          <div key={n} className="flex flex-1 items-center gap-2">
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-black ${
                step >= n
                  ? 'bg-salvaje-deep text-cream'
                  : 'border border-neutral-200 bg-cream text-neutral-400'
              }`}
            >
              {step > n ? '✓' : n}
            </span>
            <span
              className={`text-[11px] font-bold uppercase tracking-[0.06em] ${
                step >= n ? 'text-salvaje-deep' : 'text-neutral-300'
              }`}
            >
              {n === 1 ? 'Plantilla' : n === 2 ? 'Imágenes' : 'Generando'}
            </span>
            {n < 3 && <span className="flex-1 border-t border-dashed border-neutral-200" />}
          </div>
        ))}
      </div>

      {error && (
        <div className="mb-4 rounded-[10px] border border-status-red/30 bg-status-red-bg px-3.5 py-2 text-[12.5px] text-status-red">
          {error}
        </div>
      )}

      {step === 1 && (
        <div>
          <header className="mb-5">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-salvaje-mid">
              Paso 1 / 3
            </p>
            <h2 className="mt-0.5 text-[24px] font-black text-salvaje-deep">
              Elige tu estilo visual
            </h2>
            <p className="mt-1 text-[13px] text-neutral-500">
              Cada estilo tiene una composición y decoraciones propias. Los
              colores se aplican desde tu marca automáticamente.
            </p>
          </header>
          <ThemeSelectorGrid
            value={themeId}
            onChange={setThemeId}
            brandPrimary={brandAccent ?? '#2A5757'}
            brandSecondary={brandSecondary ?? '#F1E8DC'}
          />
        </div>
      )}
      {step === 2 && (
        <ImageSelector value={imageMode} onChange={setImageMode} />
      )}
      {step === 3 && (
        <Generating idx={progressIdx} messages={progressMessages} hasImages={imageMode === 'ai'} />
      )}

      {step !== 3 && (
        <footer className="mt-6 flex items-center justify-between gap-2 border-t border-neutral-200 pt-4">
          {step === 2 ? (
            <button
              type="button"
              onClick={() => go(1)}
              className="rounded-md border border-neutral-200 bg-cream px-3 py-2 text-[12px] font-bold text-neutral-700 hover:border-salvaje-deep"
            >
              ← Volver
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={() => (step === 1 ? go(2) : startGeneration())}
            className="rounded-md bg-salvaje-deep px-4 py-2 text-[12px] font-bold text-cream hover:bg-salvaje-mid"
          >
            {step === 1 ? 'Siguiente →' : '✦ Generar mi presentación'}
          </button>
        </footer>
      )}
    </div>
  )
}

// ─── Pantalla de generación (paso 3) ────────────────────────────────────────

function Generating({
  idx,
  messages,
  hasImages,
}: {
  idx: number
  messages: string[]
  hasImages: boolean
}) {
  const total = messages.length
  const pct = Math.round(((idx + 1) / total) * 100)
  return (
    <div className="rounded-[14px] border border-salvaje-pale bg-salvaje-faint p-10 text-center">
      <div className="mb-4 text-[32px]">✦</div>
      <h2 className="text-[20px] font-black text-salvaje-deep">
        Generando tu presentación…
      </h2>
      <p className="mx-auto mt-2 max-w-md text-[13px] text-neutral-700">
        {messages[idx]}
      </p>
      {hasImages && (
        <p className="mx-auto mt-1 max-w-md text-[10.5px] text-neutral-500">
          Las imágenes IA tardan más — paciencia, valen la pena.
        </p>
      )}

      <div className="mx-auto mt-6 h-2 max-w-md overflow-hidden rounded-full bg-cream/70">
        <div
          className="h-full bg-salvaje-deep transition-all duration-700"
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.1em] text-neutral-500">
        {pct}% · La generación completa puede tardar {hasImages ? '90-120' : '30-60'} segundos
      </p>
    </div>
  )
}
