'use client'

import { useState, useTransition } from 'react'
import { regenerateOfertaBlock } from '../services/ofertaService'
import type { IncluyeItem } from '../prompts'

interface Props {
  launchId: string
  items: IncluyeItem[]
}

export function IncluyeCard({ launchId, items }: Props) {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function regenerate() {
    setError(null)
    startTransition(async () => {
      const res = await regenerateOfertaBlock(launchId, 'incluye')
      if (!res.success) {
        setError(res.error ?? 'Error al regenerar')
        return
      }
      window.location.reload()
    })
  }

  return (
    <article className="block-card">
      <header className="block-head">
        <div className="flex items-center gap-2.5">
          <span className="block-num">4</span>
          <span className="block-name">Qué incluye tu oferta</span>
        </div>
        <span className="block-pill">
          {items.length} {items.length === 1 ? 'componente' : 'componentes'}
        </span>
      </header>

      <div className="block-body">
        {items.length === 0 ? (
          <p className="text-[13px] italic text-neutral-400">
            Aún no generado.
          </p>
        ) : (
          <ul className="space-y-2.5">
            {items.map((item, i) => (
              <li
                key={i}
                className="flex items-start gap-3 rounded-[10px] border border-neutral-100 bg-off-white px-4 py-3"
              >
                <span className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-salvaje text-[11px] font-bold text-white">
                  {i + 1}
                </span>
                <div className="flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-[14px] font-bold text-neutral-900">
                      {item.titulo}
                    </h3>
                    {item.valor_percibido && (
                      <span className="badge badge-salvaje shrink-0">
                        {item.valor_percibido}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-[13px] leading-[1.6] text-neutral-700">
                    {item.descripcion}
                  </p>
                </div>
              </li>
            ))}
          </ul>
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
