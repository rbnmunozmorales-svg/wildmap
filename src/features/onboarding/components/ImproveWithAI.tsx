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

  return (
    <div className="mt-2">
      <button
        type="button"
        onClick={trigger}
        disabled={disabled}
        className="inline-flex items-center gap-1.5 rounded-sm border border-garnet-border bg-garnet-faint px-3 py-1.5 text-[11.5px] font-bold text-garnet transition-all hover:bg-garnet-pale disabled:opacity-40"
        title={value.trim().length < 3 ? 'Escribe algo primero' : 'Mejora tu respuesta con IA'}
      >
        {isPending ? (
          <>
            <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-garnet" />
            Pensando…
          </>
        ) : (
          <>✦ Mejorar con IA</>
        )}
      </button>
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
            <div className="rounded-sm border-l-[3px] border-garnet bg-garnet-faint p-3.5">
              <div className="mb-1.5 text-[10px] font-bold uppercase tracking-upper text-garnet">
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
