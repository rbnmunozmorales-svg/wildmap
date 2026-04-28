'use client'

import { useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { TemplateSelector } from './TemplateSelector'
import { ImageSelector } from './ImageSelector'
import { generateDeck } from '../services/generateDeck'
import type { ImageMode, SlideTemplate } from '../types'

interface Props {
  brandAccent?: string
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
export function SlideCreationFlow({ brandAccent }: Props) {
  const router = useRouter()
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [template, setTemplate] = useState<SlideTemplate>('minimalist_light')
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
        console.log('[Slides] 1. Llamando a generateDeck...', { template, imageMode })
        const res = await generateDeck({ template, imageMode })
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
                  ? 'bg-garnet-deep text-cream'
                  : 'border border-neutral-200 bg-cream text-neutral-400'
              }`}
            >
              {step > n ? '✓' : n}
            </span>
            <span
              className={`text-[11px] font-bold uppercase tracking-[0.06em] ${
                step >= n ? 'text-garnet-deep' : 'text-neutral-300'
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
        <TemplateSelector
          value={template}
          onChange={setTemplate}
          brandAccent={brandAccent}
        />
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
              className="rounded-md border border-neutral-200 bg-cream px-3 py-2 text-[12px] font-bold text-neutral-700 hover:border-garnet-deep"
            >
              ← Volver
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={() => (step === 1 ? go(2) : startGeneration())}
            className="rounded-md bg-garnet-deep px-4 py-2 text-[12px] font-bold text-cream hover:bg-garnet-mid"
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
    <div className="rounded-[14px] border border-garnet-pale bg-garnet-faint p-10 text-center">
      <div className="mb-4 text-[32px]">✦</div>
      <h2 className="text-[20px] font-black text-garnet-deep">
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
          className="h-full bg-garnet-deep transition-all duration-700"
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.1em] text-neutral-500">
        {pct}% · La generación completa puede tardar {hasImages ? '90-120' : '30-60'} segundos
      </p>
    </div>
  )
}
