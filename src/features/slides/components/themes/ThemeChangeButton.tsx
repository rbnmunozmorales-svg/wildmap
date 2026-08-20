'use client'

import { useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { ThemeSelectorGrid } from './ThemeSelectorGrid'
import { updateDeckTheme } from '../../services/deckCRUD'
import type { ThemeId } from '../../themes'

/**
 * Botón "Cambiar estilo" — abre un modal con `ThemeSelectorGrid` y al
 * confirmar persiste vía `updateDeckTheme`. Después `router.refresh`
 * para que el grid de slides se re-renderice con el tema nuevo.
 *
 * Vive en el header del editor de slides (`/slides`) para que el
 * usuario pueda cambiar de estilo sin volver al onboarding.
 */

interface Props {
  launchId: string
  currentThemeId: ThemeId | null
  brandPrimary: string
  brandSecondary: string
}

export function ThemeChangeButton({
  launchId,
  currentThemeId,
  brandPrimary,
  brandSecondary,
}: Props) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [picked, setPicked] = useState<ThemeId | null>(currentThemeId)
  const [isSaving, startSave] = useTransition()
  const [error, setError] = useState<string | null>(null)

  // Esc cierra el modal
  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  // Sincroniza picked si se abre y currentThemeId cambia
  useEffect(() => {
    if (open) setPicked(currentThemeId)
  }, [open, currentThemeId])

  function handleApply() {
    if (!picked || picked === currentThemeId) {
      setOpen(false)
      return
    }
    setError(null)
    startSave(async () => {
      const res = await updateDeckTheme(picked, { launchId })
      if (!res.success) {
        setError(res.error ?? 'No se pudo guardar el tema')
        return
      }
      setOpen(false)
      router.refresh()
    })
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 rounded-md border border-neutral-200 bg-white px-3 py-1.5 text-[12px] font-bold text-neutral-700 transition hover:border-salvaje/40 hover:text-salvaje-deep"
        title="Cambiar estilo visual del deck"
      >
        <span>✦</span>
        <span>Cambiar estilo</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-3xl overflow-hidden rounded-xl bg-cream shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
              <div>
                <h2 className="font-display text-lg font-bold text-neutral-900">
                  Cambiar estilo visual
                </h2>
                <p className="mt-0.5 text-[12px] text-neutral-500">
                  El cambio afectará a todas las slides del deck.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-200 text-[14px] text-neutral-700 hover:bg-neutral-300"
                title="Cerrar (Esc)"
              >
                ✕
              </button>
            </div>

            <div className="max-h-[65vh] overflow-y-auto p-5">
              <ThemeSelectorGrid
                value={picked}
                onChange={setPicked}
                brandPrimary={brandPrimary}
                brandSecondary={brandSecondary}
              />
            </div>

            {error && (
              <div className="mx-5 mb-3 rounded-md border border-status-red/30 bg-status-red-bg px-3 py-2 text-[12px] text-status-red">
                {error}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 border-t border-neutral-200 px-5 py-4">
              <button
                type="button"
                onClick={() => setOpen(false)}
                disabled={isSaving}
                className="rounded-md border border-neutral-200 bg-white px-4 py-2 text-[12px] font-bold text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleApply}
                disabled={isSaving || !picked || picked === currentThemeId}
                className="rounded-md bg-salvaje-deep px-4 py-2 text-[12px] font-bold text-cream hover:bg-salvaje-mid disabled:cursor-not-allowed disabled:bg-neutral-300"
              >
                {isSaving ? 'Aplicando…' : 'Aplicar estilo'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
