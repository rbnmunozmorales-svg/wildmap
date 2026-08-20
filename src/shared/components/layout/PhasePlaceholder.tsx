import type { ReactNode } from 'react'
import { AppShell } from './AppShell'

interface PhasePlaceholderProps {
  title: string
  phase: string
  subtitle: string
  description: string
  features: string[]
  icon?: ReactNode
}

/** Placeholder para pantallas aún no construidas (Fase 3-6). */
export async function PhasePlaceholder({
  title,
  phase,
  subtitle,
  description,
  features,
}: PhasePlaceholderProps) {
  return (
    <AppShell title={title}>
      <div className="accent-line mb-6" />
      <div className="mx-auto max-w-2xl">
        <div className="rounded border border-neutral-100 bg-white p-8 shadow-soft">
          <div className="mb-4 inline-block rounded-full border border-salvaje-border bg-salvaje-faint px-3 py-1 text-[11px] font-bold uppercase tracking-upper text-salvaje">
            ✦ Próximamente · {phase}
          </div>
          <h1 className="text-2xl font-bold text-salvaje-deep">{subtitle}</h1>
          <p className="mt-3 text-[13.5px] leading-relaxed text-neutral-500">
            {description}
          </p>

          <ul className="mt-6 space-y-2.5">
            {features.map((f, i) => (
              <li
                key={i}
                className="flex items-start gap-3 rounded-sm border border-neutral-100 bg-neutral-50 px-3 py-2.5 text-[13px] text-neutral-700"
              >
                <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border border-salvaje-border bg-salvaje-faint text-[10px] text-salvaje">
                  ✓
                </span>
                <span>{f}</span>
              </li>
            ))}
          </ul>

          <div className="mt-6 rounded-sm border border-dashed border-neutral-200 bg-neutral-50 p-4 text-center text-[12px] text-neutral-500">
            Estamos en {phase}. Esta sección se habilita en esa fase del desarrollo.
          </div>
        </div>
      </div>
    </AppShell>
  )
}
