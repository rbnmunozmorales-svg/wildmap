'use client'

import { useState, useTransition } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { regeneratePropuestas, selectPropuesta } from '../services/propuestasService'
import { MAX_REGEN_INTENTOS, type Propuesta } from '../types/propuestas'

interface Props {
  launchId: string
  launchName: string
  /** Las 3 propuestas más recientes — se renderizan arriba destacadas. */
  currentInicial: Propuesta[]
  /** Histórico acumulado de regeneraciones previas (vacío en 1er render). */
  previousInicial: Propuesta[]
  /** Nº del intento actual (1 = primera generación, 2 = primera regen, …). */
  intentoInicial: number
}

interface SelectedRef {
  /** 'current' = del grupo más reciente · 'previous' = de los acumulados. */
  source: 'current' | 'previous'
  index: number
}

export function PropuestasClient({
  launchId,
  launchName,
  currentInicial,
  previousInicial,
  intentoInicial,
}: Props) {
  const [current, setCurrent] = useState<Propuesta[]>(currentInicial)
  const [previous, setPrevious] = useState<Propuesta[]>(previousInicial)
  const [intento, setIntento] = useState(intentoInicial)
  const [selected, setSelected] = useState<SelectedRef | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isRegen, startRegen] = useTransition()
  const [isSelect, startSelect] = useTransition()

  const max = MAX_REGEN_INTENTOS
  // Permitimos hasta 3 REGENERACIONES (intento 1 = primera tirada, intento
  // 2/3/4 son las 3 regeneraciones permitidas). Tras intento 4 (= 3 regen
  // hechas), el botón desaparece.
  const canRegen = intento <= max

  function pickedPropuesta(): Propuesta | null {
    if (!selected) return null
    return selected.source === 'current'
      ? current[selected.index] ?? null
      : previous[selected.index] ?? null
  }

  function handleRegen() {
    if (!canRegen) return
    setError(null)
    startRegen(async () => {
      try {
        const res = await regeneratePropuestas(launchId)
        // Las anteriores `current` pasan a engrosar `previous`.
        setPrevious(res.previous)
        setCurrent(res.current)
        setIntento(res.intento)
        setSelected(null)
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Error regenerando propuestas')
      }
    })
  }

  function handleConfirm() {
    const p = pickedPropuesta()
    if (!p) return
    setError(null)
    startSelect(async () => {
      try {
        await selectPropuesta(launchId, p)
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
          A partir de tus respuestas y la metodología del micronicho hemos generado 3
          propuestas concretas. Elige la que más te resuene; si ninguna encaja, regenera
          (hasta {max} regeneraciones — las anteriores se mantienen visibles).
        </p>
      </header>

      <div className="mb-6 flex items-center justify-between">
        <div className="text-xs font-bold uppercase tracking-wider text-neutral-500">
          {previous.length === 0
            ? 'Propuestas iniciales'
            : `Regeneración ${intento - 1}/${max}`}
        </div>
        {canRegen ? (
          <button
            type="button"
            onClick={handleRegen}
            disabled={isRegen || isSelect}
            className="rounded-full border border-garnet/40 bg-white px-4 py-1.5 text-xs font-bold text-garnet transition hover:bg-garnet-faint disabled:cursor-not-allowed disabled:border-neutral-200 disabled:bg-neutral-100 disabled:text-neutral-400"
          >
            {isRegen ? '✦ Regenerando…' : '↻ Regenerar ideas'}
          </button>
        ) : (
          <div className="rounded-full border border-neutral-200 bg-neutral-50 px-4 py-1.5 text-xs font-bold text-neutral-500">
            Elige una de las opciones para continuar
          </div>
        )}
      </div>

      {/* Grupo activo (las 3 nuevas, destacadas) */}
      <PropuestasGrid
        propuestas={current}
        source="current"
        selected={selected}
        onPick={(i) => setSelected({ source: 'current', index: i })}
        disabled={isRegen || isSelect}
        intentoKey={intento}
      />

      {/* Histórico acumulado (las anteriores, atenuadas) */}
      {previous.length > 0 && (
        <div className="mt-10">
          <div className="mb-4 flex items-center gap-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
              Propuestas anteriores
            </span>
            <span className="h-px flex-1 bg-neutral-200" />
            <span className="text-[11px] text-neutral-400">
              {previous.length} acumuladas — también puedes elegir cualquiera de estas
            </span>
          </div>
          <PropuestasGrid
            propuestas={previous}
            source="previous"
            selected={selected}
            onPick={(i) => setSelected({ source: 'previous', index: i })}
            disabled={isRegen || isSelect}
            intentoKey={-1}
            muted
          />
        </div>
      )}

      {error && (
        <div className="mt-5 rounded-lg border border-status-red bg-status-red-bg p-3 text-sm text-status-red">
          {error}
        </div>
      )}

      <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={handleConfirm}
          disabled={!selected || isSelect || isRegen}
          className="rounded-full bg-garnet-deep px-8 py-3 text-sm font-bold text-cream shadow-md transition hover:bg-garnet-mid disabled:cursor-not-allowed disabled:bg-neutral-300 disabled:text-neutral-500"
        >
          {isSelect ? 'Avanzando…' : 'Elegir esta propuesta →'}
        </button>
      </div>
    </div>
  )
}

function PropuestasGrid({
  propuestas,
  source,
  selected,
  onPick,
  disabled,
  intentoKey,
  muted = false,
}: {
  propuestas: Propuesta[]
  source: 'current' | 'previous'
  selected: SelectedRef | null
  onPick: (idx: number) => void
  disabled: boolean
  intentoKey: number
  muted?: boolean
}) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <AnimatePresence mode="popLayout">
        {propuestas.map((p, idx) => {
          const isSelected = selected?.source === source && selected.index === idx
          return (
            <motion.button
              key={`${source}-${intentoKey}-${idx}-${p.titulo}`}
              type="button"
              onClick={() => onPick(idx)}
              disabled={disabled}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.25, delay: idx * 0.06 }}
              className={`group relative flex h-full flex-col rounded-2xl border-2 p-5 text-left transition ${
                isSelected
                  ? 'border-garnet bg-garnet-faint/40 shadow-lg ring-2 ring-garnet/20'
                  : muted
                    ? 'border-neutral-200 bg-neutral-50/60 hover:border-garnet/40 hover:bg-white hover:shadow-md'
                    : 'border-neutral-200 bg-white hover:border-garnet/40 hover:shadow-md'
              } disabled:cursor-not-allowed disabled:opacity-50`}
            >
              {isSelected && (
                <span className="absolute -top-3 right-3 rounded-full bg-garnet px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cream">
                  ✓ Elegida
                </span>
              )}

              {/* Icono grande arriba */}
              <div className="mb-2 text-[32px] leading-none" aria-hidden>
                {p.icono || '✨'}
              </div>

              <h2 className="mb-3 font-display text-lg font-bold leading-tight text-neutral-900">
                {p.titulo}
              </h2>

              <Field label="Promesa">{p.promesa}</Field>
              <Field label="Avatar">{p.avatar}</Field>
              <Field label="Qué vende">{p.producto}</Field>
            </motion.button>
          )
        })}
      </AnimatePresence>
    </div>
  )
}

function Field({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="mt-2">
      <div className="mb-0.5 text-[10px] font-bold uppercase tracking-wider text-garnet">
        {label}
      </div>
      <div className="text-sm leading-snug text-neutral-800">{children}</div>
    </div>
  )
}
