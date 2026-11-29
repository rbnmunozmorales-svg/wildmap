'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { regenerateAvatarBlock } from '../services/avatarService'
import type { TuAutoridad } from '../prompts'

interface Props {
  launchId: string
  data: TuAutoridad | null
}

/**
 * Tu autoridad — patrón block-card claro (mismo lenguaje que oferta) con
 * posicionamiento destacado, historia y dos columnas (pruebas / señales).
 */
export function TuAutoridadCard({ launchId, data }: Props) {
  const [isPending, startTransition] = useTransition()
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)

  function regenerate() {
    setError(null)
    startTransition(async () => {
      const res = await regenerateAvatarBlock(launchId, 'tu_autoridad')
      if (!res.success) {
        setError(res.error ?? 'Error al regenerar')
        return
      }
      // Se refresca en sitio, sin recargar la página entera. Una
      // recarga apaga y vuelve a encender la pantalla, se lleva por
      // delante el sitio donde estabas y tarda el doble.
      router.refresh()
    })
  }

  return (
    <article className="block-card">
      <header className="block-head">
        <div className="flex items-center gap-2.5">
          <span className="block-num">2</span>
          <span className="block-name">Tu autoridad</span>
        </div>
        <span className="block-pill">Posicionamiento + historia</span>
      </header>

      <div className="block-body">
        {!data ? (
          <p className="text-[13px] italic text-neutral-400">
            Aún no generado.
          </p>
        ) : (
          <div className="space-y-5">
            {/* Posicionamiento — bloque destacado izquierda */}
            <div className="rounded-[10px] border-l-[3px] border-salvaje bg-salvaje-faint/60 px-4 py-3">
              <div className="mb-1 text-[10px] font-bold uppercase tracking-upper text-salvaje">
                Posicionamiento
              </div>
              <p className="text-[15px] font-bold leading-[1.5] text-neutral-900">
                {data.posicionamiento_una_linea}
              </p>
            </div>

            {/* Historia */}
            <div>
              <div className="mb-2 text-[10px] font-bold uppercase tracking-upper text-neutral-500">
                Historia de origen
              </div>
              <p className="block-text whitespace-pre-line">
                {data.historia_origen}
              </p>
            </div>

            {/* Pruebas / Señales */}
            <div className="grid gap-5 sm:grid-cols-2">
              <Bullets
                label="Pruebas medibles"
                items={data.pruebas}
                tone="green"
              />
              <Bullets
                label="Señales visibles"
                items={data.señales_visibles}
                tone="salvaje"
              />
            </div>

            {/* Preguntas */}
            <div className="border-t border-neutral-100 pt-4">
              <div className="mb-2.5 text-[10px] font-bold uppercase tracking-upper text-neutral-500">
                Preguntas para recopilar testimonios
              </div>
              <ol className="space-y-2">
                {data.preguntas_para_recopilar_testimonios.map((q, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2.5 text-[13px] leading-[1.55] text-neutral-900"
                  >
                    <span className="mt-0.5 inline-flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-salvaje-faint font-mono text-[10px] font-bold text-salvaje">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span>{q}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}

        {error && <p className="mt-2 text-[12px] text-status-red">{error}</p>}
      </div>

      <footer className="block-foot">
        <button
          type="button"
          onClick={regenerate}
          disabled={isPending}
          className="act-btn act-btn-ai"
        >
          {isPending ? 'Generando…' : '✦ Regenerar con IA'}
        </button>
      </footer>
    </article>
  )
}

function Bullets({
  label,
  items,
  tone,
}: {
  label: string
  items: string[]
  tone: 'green' | 'salvaje'
}) {
  const headerCls = tone === 'green' ? 'text-status-green' : 'text-salvaje'
  const dotCls = tone === 'green' ? 'bg-status-green' : 'bg-salvaje'

  return (
    <div>
      <div
        className={`mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-upper ${headerCls}`}
      >
        <span className={`block h-1.5 w-1.5 rounded-full ${dotCls}`} />
        {label}
      </div>
      <ul className="space-y-1.5">
        {items.map((it, i) => (
          <li
            key={i}
            className="flex items-start gap-2 text-[13px] leading-[1.55] text-neutral-900"
          >
            <span className="mt-1 block h-1 w-1 flex-shrink-0 rounded-full bg-neutral-300" />
            <span>{it}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
