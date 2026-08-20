'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { SlideCard } from './SlideCard'
import { ScriptPanel } from './ScriptPanel'
import { SlideFullscreen } from './SlideFullscreen'
import { ThemeChangeButton } from './themes/ThemeChangeButton'
import { deleteDeckForActiveLaunch } from '../services/deckCRUD'
import type { DeckWithSlides } from '../types'
import { PHASE_LABELS } from '../types'

interface Props {
  data: DeckWithSlides
  eventName: string
  brandAccent: string
  /** V6 — color secundario de marca, requerido por el sistema de temas. */
  brandSecondary?: string
  /** V6 — id del tema visual del deck (null = sistema legacy). */
  themeId?: import('../themes').ThemeId | null
  /** Logo del usuario para decoración logoCorner. */
  logoUrl?: string | null
}

/**
 * Vista principal del módulo Slides una vez generado el deck.
 *   · Grid de miniaturas a 4 columnas, agrupadas por fase
 *   · Click en miniatura → abre ScriptPanel a la derecha
 *   · Barra inferior fija con: Descargar PPTX · Descargar PDF · Regenerar
 */
export function SlideGrid({
  data,
  eventName,
  brandAccent,
  brandSecondary,
  themeId,
  logoUrl,
}: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [fullscreenId, setFullscreenId] = useState<string | null>(null)
  const [exporting, setExporting] = useState<null | 'pptx' | 'pdf'>(null)
  const [error, setError] = useState<string | null>(null)

  const selectedSlide = data.slides.find((s) => s.id === selectedId) ?? null

  // Agrupar por fase manteniendo orden interno
  const phases: Array<{ key: string; slides: typeof data.slides }> = []
  for (const slide of data.slides) {
    let last = phases[phases.length - 1]
    if (!last || last.key !== slide.phase) {
      phases.push({ key: slide.phase, slides: [] })
      last = phases[phases.length - 1]
    }
    last.slides.push(slide)
  }

  /**
   * El export corre 100% en server (pptxgenjs y jspdf usan APIs de Node).
   * Llamamos al API route, recibimos un blob binario y disparamos la
   * descarga vía un <a download> efímero.
   */
  async function handleExport(kind: 'pptx' | 'pdf') {
    setError(null)
    setExporting(kind)
    try {
      const res = await fetch('/api/slides/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deckId: data.deck.id, format: kind }),
      })
      if (!res.ok) {
        // El API devuelve JSON con { error } en errores
        const errBody = await res.json().catch(() => ({ error: `HTTP ${res.status}` }))
        throw new Error(errBody.error ?? 'Error al exportar')
      }

      // Filename desde Content-Disposition
      const cd = res.headers.get('content-disposition') ?? ''
      const m = cd.match(/filename="?([^";]+)"?/)
      const safeName = sanitizeFilename(eventName) || 'presentacion'
      const fallbackName = `${safeName}_presentacion.${kind}`
      const filename = m?.[1] ?? fallbackName

      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al exportar')
    } finally {
      setExporting(null)
    }
  }

  function handleRegenerate() {
    if (!confirm('Esto borra el deck actual y vuelve al wizard. ¿Seguro?')) return
    startTransition(async () => {
      const res = await deleteDeckForActiveLaunch()
      if (res.success) router.push('/slides/new')
      else setError(res.error ?? 'No se pudo borrar el deck')
    })
  }

  return (
    <div className="flex flex-1">
      {/* Columna principal */}
      <main className="flex-1 overflow-y-auto pb-24">
        {/* Header del deck — nombre + botón "Cambiar estilo" del tema. */}
        <div className="mb-5 flex items-center justify-between">
          <div className="text-[11px] uppercase tracking-[0.18em] text-neutral-500">
            {data.slides.length} slides · 4 fases
          </div>
          <ThemeChangeButton
            launchId={data.deck.launch_id}
            currentThemeId={themeId ?? null}
            brandPrimary={brandAccent}
            brandSecondary={brandSecondary ?? '#F1E8DC'}
          />
        </div>

        {error && (
          <div className="mb-4 rounded-[10px] border border-status-red/30 bg-status-red-bg px-3.5 py-2 text-[12.5px] text-status-red">
            {error}
          </div>
        )}

        {phases.map((p) => (
          <section key={p.key} className="mb-8">
            <header className="mb-3 flex items-center gap-3">
              <h3 className="text-[12px] font-bold uppercase tracking-[0.12em] text-salvaje-mid">
                Fase {phaseNum(p.key)} · {PHASE_LABELS[p.key as keyof typeof PHASE_LABELS]}
              </h3>
              <span className="font-mono text-[11px] text-neutral-400">
                {p.slides.length} slides
              </span>
              <span className="flex-1 border-t border-dashed border-neutral-200" />
            </header>

            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
              {p.slides.map((slide) => (
                <SlideCard
                  key={slide.id}
                  slide={slide}
                  template={data.deck.template}
                  brandAccent={brandAccent}
                  brandSecondary={brandSecondary}
                  themeId={themeId}
                  logoUrl={logoUrl}
                  slideTotal={data.slides.length}
                  selected={slide.id === selectedId}
                  onClick={() => setSelectedId(slide.id)}
                  onDoubleClick={() => setFullscreenId(slide.id)}
                />
              ))}
            </div>
          </section>
        ))}
      </main>

      {/* Panel lateral (solo si hay selección y NO está abierto fullscreen) */}
      {selectedSlide && !fullscreenId && (
        <ScriptPanel slide={selectedSlide} onClose={() => setSelectedId(null)} />
      )}

      {/* Vista fullscreen (estilo Canva/Gamma) — abre con doble click */}
      <SlideFullscreen
        open={fullscreenId !== null}
        slides={data.slides}
        initialSlideId={fullscreenId}
        template={data.deck.template}
        brandAccent={brandAccent}
        brandSecondary={brandSecondary}
        themeId={themeId}
        logoUrl={logoUrl}
        onClose={() => setFullscreenId(null)}
      />

      {/* Barra inferior fija — left=228px coincide con el ancho del sidebar */}
      <div className="fixed bottom-0 left-[228px] right-0 z-30 flex items-center gap-2 border-t border-neutral-200 bg-cream px-6 py-3 shadow-[0_-4px_12px_rgba(0,0,0,0.04)]">
        <span className="font-mono text-[11px] text-neutral-400">
          {data.slides.length} slides · {data.deck.template}
        </span>
        <span className="ml-auto" />
        <button
          type="button"
          onClick={handleRegenerate}
          disabled={isPending}
          className="rounded-md border border-neutral-200 bg-cream px-3 py-2 text-[12px] font-bold text-neutral-700 hover:border-salvaje-deep hover:text-salvaje-deep disabled:opacity-50"
        >
          ↻ Regenerar
        </button>
        <Link
          href="#"
          onClick={(e) => {
            e.preventDefault()
            // Por ahora abre el panel del primer slide para "editar guión"
            if (data.slides.length > 0) setSelectedId(data.slides[0].id)
          }}
          className="rounded-md border border-neutral-200 bg-cream px-3 py-2 text-[12px] font-bold text-neutral-700 hover:border-salvaje-deep hover:text-salvaje-deep"
        >
          ✎ Editar guión
        </Link>
        <button
          type="button"
          onClick={() => handleExport('pdf')}
          disabled={exporting !== null}
          className="rounded-md border border-neutral-200 bg-cream px-3 py-2 text-[12px] font-bold text-neutral-700 hover:border-salvaje-deep hover:text-salvaje-deep disabled:opacity-50"
        >
          {exporting === 'pdf' ? 'Generando PDF…' : '↓ Descargar PDF'}
        </button>
        <button
          type="button"
          onClick={() => handleExport('pptx')}
          disabled={exporting !== null}
          className="rounded-md bg-salvaje-deep px-3.5 py-2 text-[12px] font-bold text-cream hover:bg-salvaje-mid disabled:opacity-50"
        >
          {exporting === 'pptx' ? 'Generando PPTX…' : '↓ Descargar PPTX'}
        </button>
      </div>
    </div>
  )
}

function phaseNum(p: string): number {
  return { despegue: 1, vuelo: 2, aterrizaje: 3, cierre: 4 }[p] ?? 0
}

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9-_]/g, '_').slice(0, 40)
}
