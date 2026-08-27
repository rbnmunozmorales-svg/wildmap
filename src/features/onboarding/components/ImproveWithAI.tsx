'use client'

import { useState, useTransition } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { improveAnswer } from '../services/improveAnswerService'

interface Props {
  pregunta: string
  helper?: string
  value: string
  onApply: (text: string) => void
  contextoExtra?: string
  /**
   * Visual variant. `default` = pequeño botón con borde y bg-faint
   * (LanzadorForm). `pill` = pill granate medio #5A9A9A alineado para
   * el nuevo IkigaiForm 2026-04-30. El panel de propuesta es idéntico
   * en ambas variantes.
   */
  variant?: 'default' | 'pill'
}

/**
 * Botón + panel expandible que propone una versión mejorada/expandida
 * de la respuesta actual del usuario. El usuario decide si aplicarla,
 * descartarla o volver a intentarlo.
 */
export function ImproveWithAI({
  pregunta,
  helper,
  value,
  onApply,
  contextoExtra,
  variant = 'default',
}: Props) {
  const [isPending, startTransition] = useTransition()
  const [proposal, setProposal] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  function trigger() {
    setError(null)
    startTransition(async () => {
      const res = await improveAnswer({
        pregunta,
        helper,
        respuesta: value,
        contextoExtra,
      })
      if (res.success && res.text) {
        setProposal(res.text)
      } else {
        setError(res.error ?? 'Error al mejorar')
      }
    })
  }

  function apply() {
    if (!proposal) return
    onApply(proposal)
    setProposal(null)
  }

  function discard() {
    setProposal(null)
  }

  const disabled = isPending || value.trim().length < 3

  const triggerButton =
    variant === 'pill' ? (
      <button
        type="button"
        onClick={trigger}
        disabled={disabled}
        className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[12.5px] font-semibold text-white transition-all disabled:cursor-not-allowed"
        style={{
          backgroundColor: '#5A9A9A',
          opacity: disabled ? 0.45 : 1,
          fontFamily: "'Inter', system-ui, sans-serif",
          letterSpacing: '0.01em',
          boxShadow: disabled ? 'none' : '0 4px 12px -6px rgba(90, 154, 154,0.55)',
        }}
        title={value.trim().length < 3 ? 'Escribe algo primero' : 'Mejora tu respuesta con IA'}
      >
        {isPending ? (
          <>
            <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-white" />
            Pensando…
          </>
        ) : (
          <>Mejorar con la IA ✦</>
        )}
      </button>
    ) : (
      <button
        type="button"
        onClick={trigger}
        disabled={disabled}
        className="inline-flex items-center gap-1.5 rounded-sm border border-salvaje-border bg-salvaje-faint px-3 py-1.5 text-[11.5px] font-bold text-salvaje transition-all hover:bg-salvaje-pale disabled:opacity-40"
        title={value.trim().length < 3 ? 'Escribe algo primero' : 'Mejora tu respuesta con IA'}
      >
        {isPending ? (
          <>
            <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-salvaje" />
            Pensando…
          </>
        ) : (
          <>✦ Mejorar con IA</>
        )}
      </button>
    )

  return (
    <div className={variant === 'pill' ? '' : 'mt-2'}>
      {triggerButton}
      {error && (
        <p className="mt-1 text-[11px] text-status-red">{error}</p>
      )}

      <AnimatePresence>
        {proposal && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="mt-3 overflow-hidden"
          >
            <div className="rounded-sm border-l-[3px] border-salvaje bg-salvaje-faint p-3.5">
              <div className="mb-1.5 text-[10px] font-bold uppercase tracking-upper text-salvaje">
                ✦ Propuesta IA
              </div>
              <p className="whitespace-pre-line text-[13px] leading-relaxed text-neutral-800">
                {proposal}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={apply}
                  className="btn-primary btn-sm"
                >
                  ✓ Aplicar
                </button>
                <button
                  type="button"
                  onClick={trigger}
                  disabled={isPending}
                  className="btn-ghost btn-sm"
                >
                  ↺ Mejorar otra vez
                </button>
                <button
                  type="button"
                  onClick={discard}
                  className="text-[11px] text-neutral-500 hover:text-neutral-700"
                >
                  Descartar
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
