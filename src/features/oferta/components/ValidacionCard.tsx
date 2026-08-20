'use client'

import { BlockMarkdown } from './BlockMarkdown'

interface ParsedValidacion {
  veredicto: 'SOLIDA' | 'MEJORABLE' | 'DEBIL'
  puntos_fuertes: string[]
  puntos_debiles: string[]
  siguientes_pasos: string[]
}

interface Props {
  raw: string | null
}

/**
 * Bloque 8 — Validación cruzada. Mismo lenguaje visual que el resto:
 * header rosa-salvaje con badge 8 + pill veredicto, body con dos columnas
 * (verde/rojo) y "siguientes pasos" enumerados.
 */
export function ValidacionCard({ raw }: Props) {
  if (!raw) {
    return (
      <article className="block-card">
        <header className="block-head">
          <div className="flex items-center gap-2.5">
            <span className="block-num">8</span>
            <span className="block-name">Validación cruzada</span>
          </div>
          <span className="block-pill">Pendiente</span>
        </header>
        <div className="block-body">
          <p className="text-[13px] italic text-neutral-400">
            Se genera automáticamente tras crear los bloques 1–7.
          </p>
        </div>
      </article>
    )
  }

  let parsed: ParsedValidacion | null = null
  try {
    parsed = JSON.parse(raw) as ParsedValidacion
  } catch {
    parsed = null
  }

  if (!parsed) {
    return (
      <article className="block-card">
        <header className="block-head">
          <div className="flex items-center gap-2.5">
            <span className="block-num">8</span>
            <span className="block-name">Validación cruzada</span>
          </div>
        </header>
        <div className="block-body">
          <BlockMarkdown text={raw} />
        </div>
      </article>
    )
  }

  const verdictBadge =
    parsed.veredicto === 'SOLIDA'
      ? { label: 'Sólida', cls: 'bg-status-green-bg text-status-green border border-status-green/30' }
      : parsed.veredicto === 'MEJORABLE'
        ? { label: 'Mejorable', cls: 'bg-status-orange-bg text-status-orange border border-status-orange/30' }
        : { label: 'Débil', cls: 'bg-status-red-bg text-status-red border border-status-red/30' }

  return (
    <article className="block-card">
      <header className="block-head">
        <div className="flex items-center gap-2.5">
          <span className="block-num">8</span>
          <span className="block-name">Validación cruzada</span>
        </div>
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-upper ${verdictBadge.cls}`}
        >
          {verdictBadge.label}
        </span>
      </header>

      <div className="block-body">
        <div className="grid gap-5 sm:grid-cols-2">
          <Column
            label="Puntos fuertes"
            tone="strong"
            items={parsed.puntos_fuertes}
          />
          <Column
            label="Puntos débiles"
            tone="weak"
            items={parsed.puntos_debiles}
          />
        </div>

        {parsed.siguientes_pasos.length > 0 && (
          <div className="mt-6 border-t border-neutral-100 pt-4">
            <div className="mb-2 text-[10px] font-bold uppercase tracking-upper text-neutral-500">
              Siguientes pasos
            </div>
            <ol className="space-y-1.5 pl-1">
              {parsed.siguientes_pasos.map((s, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2.5 text-[13px] leading-[1.6] text-neutral-900"
                >
                  <span className="mt-0.5 inline-flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-salvaje-faint font-mono text-[10px] font-bold text-salvaje">
                    {i + 1}
                  </span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </article>
  )
}

function Column({
  label,
  items,
  tone,
}: {
  label: string
  items: string[]
  tone: 'strong' | 'weak'
}) {
  const headerCls =
    tone === 'strong' ? 'text-status-green' : 'text-status-red'
  const dotCls = tone === 'strong' ? 'bg-status-green' : 'bg-status-red'

  return (
    <div>
      <div
        className={`mb-2.5 flex items-center gap-2 text-[10px] font-bold uppercase tracking-upper ${headerCls}`}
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
