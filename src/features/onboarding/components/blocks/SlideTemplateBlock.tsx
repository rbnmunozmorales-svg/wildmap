'use client'

import { ThemeSelectorGrid } from '@/features/slides/components/themes/ThemeSelectorGrid'
import type { ThemeId } from '@/features/slides/themes'

/**
 * V6 (2026-04-30) — bloque del onboarding "estilo visual de slides".
 *
 * Reemplazó la grid de las 6 plantillas viejas (`minimalist_light`,
 * `dark_accent`, etc.) por el selector de los 6 nuevos TEMAS visuales
 * (`elegante_calido`, `dark_luxury`, etc.).
 *
 * Recibe los colores de marca del usuario para que cada preview se vea
 * con la paleta real que ha elegido — y NO un mock con colores fijos.
 *
 * Compat: la prop sigue llamándose `value`/`onChange` y devolviendo un
 * string ID, así que el parent solo cambia el tipo de string.
 */

interface Props {
  value: ThemeId | null
  onChange: (next: ThemeId) => void
  /** Color primario de marca (#RRGGBB). Required para preview real. */
  brandPrimary: string
  /** Color secundario de marca (#RRGGBB). Required. */
  brandSecondary: string
}

export function SlideTemplateBlock({
  value,
  onChange,
  brandPrimary,
  brandSecondary,
}: Props) {
  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-display text-xl font-bold text-neutral-900">
          Estilo visual de tus slides
        </h3>
        <p className="mt-1 text-sm text-neutral-600">
          Cada estilo tiene una composición visual distinta — tipografía,
          fondos, elementos decorativos. Los colores son los de tu marca.
        </p>
      </div>

      <ThemeSelectorGrid
        value={value}
        onChange={onChange}
        brandPrimary={brandPrimary}
        brandSecondary={brandSecondary}
      />
    </div>
  )
}
