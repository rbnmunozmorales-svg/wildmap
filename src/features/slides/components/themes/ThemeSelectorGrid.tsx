'use client'

import { useMemo } from 'react'
import { ALL_THEMES, getResolvedTheme } from '../../themes'
import type { ThemeId } from '../../themes'
import { ThemePreview } from './ThemePreview'

/**
 * Grid de selección de tema visual — 6 cards clicables, cada una con
 * su preview real (con los colores del usuario aplicados).
 *
 * Diseñado para integrarse en:
 *   1. Onboarding finalizar (paso de "estilo visual de slides")
 *   2. Sidebar del editor de slides (futuro — botón "Cambiar estilo")
 *
 * El parent maneja la persistencia (vía updateDeckTheme o
 * finalizarOnboarding). Este componente es 100% controlado.
 */

interface Props {
  /** Tema actualmente seleccionado. */
  value: ThemeId | null
  /** Llamado al click sobre una card. */
  onChange: (id: ThemeId) => void
  /** Color primario de marca del usuario (hex #RRGGBB). */
  brandPrimary: string
  /** Color secundario de marca del usuario (hex #RRGGBB). */
  brandSecondary: string
}

export function ThemeSelectorGrid({
  value,
  onChange,
  brandPrimary,
  brandSecondary,
}: Props) {
  const resolvedAll = useMemo(
    () =>
      ALL_THEMES.map((base) => ({
        base,
        colors: base.applyBrand(brandPrimary, brandSecondary),
      })),
    [brandPrimary, brandSecondary]
  )

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {resolvedAll.map((theme) => {
        const selected = value === theme.base.id
        return (
          <button
            key={theme.base.id}
            type="button"
            onClick={() => onChange(theme.base.id)}
            className={`group relative overflow-hidden rounded-xl border-2 bg-white p-3 text-left transition ${
              selected
                ? 'border-salvaje shadow-lg ring-2 ring-salvaje/20'
                : 'border-neutral-200 hover:border-salvaje/40 hover:shadow-md'
            }`}
          >
            {/* Preview visual real */}
            <ThemePreview theme={theme} />

            {/* Etiquetas debajo */}
            <div className="mt-2.5 flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-bold text-neutral-900">
                  {theme.base.label}
                </div>
                <div className="mt-0.5 truncate text-[11px] text-neutral-500">
                  {theme.base.description}
                </div>
              </div>
              {selected && (
                <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-salvaje text-[10px] font-bold text-white">
                  ✓
                </span>
              )}
            </div>
          </button>
        )
      })}
    </div>
  )
}

export { getResolvedTheme }
