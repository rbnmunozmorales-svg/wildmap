'use client'

import { useState, useTransition } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ikigaiQuestions, type IkigaiAnswers } from '../types'
import { submitIkigai } from '../services/onboardingService'
import { ImproveWithAI } from './ImproveWithAI'

type Answers = Partial<IkigaiAnswers>

export function IkigaiForm() {
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Answers>({})
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const total = ikigaiQuestions.length
  const current = ikigaiQuestions[step]
  const value = (answers[current.key] ?? '') as string
  const canAdvance = value.trim().length >= 10
  const isLast = step === total - 1

  function updateCurrent(v: string) {
    setAnswers((prev) => ({ ...prev, [current.key]: v }))
  }

  function next() {
    if (!canAdvance) return
    setError(null)
    if (isLast) {
      submit()
      return
    }
    setStep((s) => Math.min(s + 1, total - 1))
  }

  function back() {
    setError(null)
    setStep((s) => Math.max(s - 1, 0))
  }

  function submit() {
    startTransition(async () => {
      try {
        await submitIkigai(answers as IkigaiAnswers)
      } catch (e) {
        if (e instanceof Error && e.message === 'NEXT_REDIRECT') return
        setError(e instanceof Error ? e.message : 'Error inesperado')
      }
    })
  }

  const progress = ((step + 1) / total) * 100

  return (
    <div className="w-full max-w-2xl">
      {/* Barra de progreso — color cambia por pregunta (rojo/amarillo/verde/azul)
          para reforzar visualmente las 4 áreas del Ikigai */}
      <div className="mb-8">
        <div className="mb-2 flex items-center justify-between text-xs font-bold uppercase tracking-wide text-neutral-500">
          <span style={{ color: current.barColor }}>
            {current.emoji} {current.label} · Pregunta {step + 1} de {total}
          </span>
          <span>{Math.round(progress)}%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-200">
          <motion.div
            className="h-full"
            initial={false}
            animate={{ width: `${progress}%`, backgroundColor: current.barColor }}
            transition={{ duration: 0.35 }}
          />
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={current.key}
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -40 }}
          transition={{ duration: 0.3 }}
          className="space-y-4"
        >
          <h2 className="font-display text-2xl font-bold text-neutral-900 sm:text-3xl">
            {current.question}
          </h2>
          <p className="text-sm text-neutral-600">{current.helper}</p>

          <textarea
            autoFocus
            rows={6}
            value={value}
            onChange={(e) => updateCurrent(e.target.value)}
            placeholder="Escribe con detalle, sin prisa..."
            className="block w-full resize-none rounded-lg border border-neutral-300 px-4 py-3 text-base shadow-sm focus:border-garnet focus:outline-none focus:ring-1 focus:ring-garnet"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                e.preventDefault()
                next()
              }
            }}
          />
          <div className="flex items-start justify-between gap-4">
            <p className="text-xs text-neutral-400">
              ⌘/Ctrl + Enter para avanzar · Mínimo 10 caracteres
            </p>
            <ImproveWithAI
              pregunta={current.question}
              helper={current.helper}
              value={value}
              onApply={(text) => updateCurrent(text)}
            />
          </div>
        </motion.div>
      </AnimatePresence>

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

      <div className="mt-8 flex items-center justify-between">
        <button
          type="button"
          onClick={back}
          disabled={step === 0 || isPending}
          className="text-sm font-medium text-neutral-600 hover:text-neutral-900 disabled:opacity-30"
        >
          ← Atrás
        </button>
        <button
          type="button"
          onClick={next}
          disabled={!canAdvance || isPending}
          className="rounded-md bg-garnet px-8 py-2.5 font-display font-bold text-white transition-colors hover:bg-garnet-deep disabled:opacity-40"
        >
          {isPending
            ? 'Guardando...'
            : isLast
              ? 'Terminar onboarding →'
              : 'Siguiente →'}
        </button>
      </div>
    </div>
  )
}
