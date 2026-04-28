'use client'

import { useState, useTransition } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { regeneratePropuestas, selectPropuesta } from '../services/propuestasService'
import { MAX_REGEN_INTENTOS, type Propuesta } from '../types/propuestas'

interface Props {
  launchId: string
  launchName: string
  propuestasIniciales: Propuesta[]
  intentoInicial: number
}

export function PropuestasClient({
  launchId,
  launchName,
  propuestasIniciales,
  intentoInicial,
}: Props) {
  const [propuestas, setPropuestas] = useState<Propuesta[]>(propuestasIniciales)
  const [intento, setIntento] = useState(intentoInicial)
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isRegen, startRegen] = useTransition()
  const [isSelect, startSelect] = useTransition()

  const max = MAX_REGEN_INTENTOS
  const canRegen = intento < max

  function handleRegen() {
    if (!canRegen) return
    setError(null)
    startRegen(async () => {
      try {
        const res = await regeneratePropuestas(launchId)
        setPropuestas(res.propuestas)
        setIntento(res.intento)
        setSelectedIdx(null)
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Error regenerando propuestas')
      }
    })
  }

  function handleConfirm() {
    if (selectedIdx === null) return
    setError(null)
    startSelect(async () => {
      try {
        await selectPropuesta(launchId, propuestas[selectedIdx])
      } catch (e) {
        if (e instanceof Error && e.message === 'NEXT_REDIRECT') return
        setError(e instanceof Error ? e.message : 'Error guardando elección')
      }
    })
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-10">
      <header className="mb-8 text-center">
        <div className="mx-auto mb-3 inline-block rounded-full bg-garnet-faint px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-garnet">
          ✦ Tu Ikigai · {launchName}
        </div>
        <h1 className="font-display text-3xl font-bold text-neutral-900 sm:text-4xl">
          Tres caminos posibles para tu negocio digital
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm text-neutral-600">
          A partir de tus respuestas y la metodología del micronicho hemos generado 3 propuestas
          concretas. Elige la que más te resuene; si ninguna encaja, regenera (hasta {max} intentos).
        </p>
      </header>

      <div className="mb-6 flex items-center justify-between">
        <div className="text-xs font-bold uppercase tracking-wider text-neutral-500">
          Intento {intento}/{max}
        </div>
        <button
          type="button"
          onClick={handleRegen}
          disabled={!canRegen || isRegen || isSelect}
          className="rounded-full border border-garnet/40 bg-white px-4 py-1.5 text-xs font-bold text-garnet transition hover:bg-garnet-faint disabled:cursor-not-allowed disabled:border-neutral-200 disabled:bg-neutral-100 disabled:text-neutral-400"
        >
          {isRegen ? '✦ Regenerando…' : !canRegen ? 'Sin más intentos' : '↻ Generar otras 3 propuestas'}
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {propuestas.map((p, idx) => {
            const selected = selectedIdx === idx
            return (
              <motion.button
                key={`${intento}-${idx}-${p.titulo}`}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                disabled={isRegen || isSelect}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.25, delay: idx * 0.06 }}
                className={`group relative flex h-full flex-col rounded-2xl border-2 p-5 text-left transition ${
                  selected
                    ? 'border-garnet bg-garnet-faint/40 shadow-lg ring-2 ring-garnet/20'
                    : 'border-neutral-200 bg-white hover:border-garnet/40 hover:shadow-md'
                } disabled:cursor-not-allowed disabled:opacity-50`}
              >
                {selected && (
                  <span className="absolute -top-3 right-3 rounded-full bg-garnet px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cream">
                    ✓ Elegida
                  </span>
                )}
                <h2 className="mb-3 font-display text-lg font-bold leading-tight text-neutral-900">
                  {p.titulo}
                </h2>
                <Field label="Nicho">{p.nicho}</Field>
                <Field label="Avatar">{p.avatar}</Field>
                <Field label="Producto">{p.producto}</Field>
                <Field label="Transformación">{p.transformacion}</Field>
                <Field label="Por qué encaja contigo" muted>
                  {p.por_que_encaja}
                </Field>
              </motion.button>
            )
          })}
        </AnimatePresence>
      </div>

      {error && (
        <div className="mt-5 rounded-lg border border-status-red bg-status-red-bg p-3 text-sm text-status-red">
          {error}
        </div>
      )}

      <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={handleConfirm}
          disabled={selectedIdx === null || isSelect || isRegen}
          className="rounded-full bg-garnet-deep px-8 py-3 text-sm font-bold text-cream shadow-md transition hover:bg-garnet-mid disabled:cursor-not-allowed disabled:bg-neutral-300 disabled:text-neutral-500"
        >
          {isSelect ? 'Avanzando…' : 'Elegir esta propuesta →'}
        </button>
      </div>
    </div>
  )
}

function Field({
  label,
  children,
  muted,
}: {
  label: string
  children: React.ReactNode
  muted?: boolean
}) {
  return (
    <div className="mt-2">
      <div className="mb-0.5 text-[10px] font-bold uppercase tracking-wider text-garnet">
        {label}
      </div>
      <div className={`text-sm leading-snug ${muted ? 'text-neutral-500' : 'text-neutral-800'}`}>
        {children}
      </div>
    </div>
  )
}
