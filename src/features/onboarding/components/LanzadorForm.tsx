'use client'

// V3 — 2026-04-29: el Lanzador (= experto que YA tiene negocio) responde
// solo 5 preguntas concretas sobre su negocio. El branding completo
// (colores, logo, fotos, slides, tipografía, tono) se hace luego en
// `/onboarding/finalizar` — Fase 3, idéntica al Soñador.

import { useState, useTransition } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  lanzadorSchema,
  SECTORES_LANZADOR,
  FORMATOS_PRODUCTO,
  MONEDAS,
  type LanzadorAnswers,
  type FormatoProducto,
  type SectorLanzador,
  type MonedaLanzador,
} from '../types'
import { submitLanzador } from '../services/onboardingService'
import { ImproveWithAI } from './ImproveWithAI'

type Answers = Partial<LanzadorAnswers>

const PREGUNTAS = [
  {
    key: 'negocio',
    label: 'Negocio',
    title: '¿Cuál es tu sector y especialidad?',
    helper: 'Ejemplo: Marketing → email marketing para coaches.',
  },
  {
    key: 'cliente',
    label: 'Cliente',
    title: '¿A quién ayudas y cuál es su mayor dolor?',
    helper: 'Describe a tu cliente ideal: quién es y qué le quita el sueño.',
  },
  {
    key: 'transformacion',
    label: 'Transformación',
    title: '¿Qué resultado consiguen tus clientes contigo?',
    helper: 'Del punto A al punto B. Sé concreto.',
  },
  {
    key: 'oferta',
    label: 'Oferta',
    title: '¿Qué formato tiene tu producto o servicio?',
    helper: 'Selecciona uno o varios.',
  },
  {
    key: 'precio',
    label: 'Precio',
    title: '¿Cuál es el precio de tu producto?',
    helper:
      'No te preocupes si aún no lo tienes claro, podrás cambiarlo después.',
  },
] as const

export function LanzadorForm() {
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Answers>({
    formatos: [],
    precio_pendiente: false,
    precio_moneda: 'EUR',
  })
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const total = PREGUNTAS.length
  const current = PREGUNTAS[step]
  const isLast = step === total - 1

  function set<K extends keyof LanzadorAnswers>(key: K, value: LanzadorAnswers[K]) {
    setAnswers((prev) => ({ ...prev, [key]: value }))
  }

  function canAdvance(): boolean {
    switch (step) {
      case 0:
        return Boolean(
          answers.sector &&
            answers.especialidad &&
            answers.especialidad.trim().length >= 3
        )
      case 1:
        return (answers.cliente_dolor?.trim().length ?? 0) >= 10
      case 2:
        return (answers.transformacion?.trim().length ?? 0) >= 10
      case 3:
        return (answers.formatos?.length ?? 0) >= 1
      case 4:
        return (
          answers.precio_pendiente === true ||
          (typeof answers.precio_valor === 'number' && answers.precio_valor >= 0)
        )
      default:
        return false
    }
  }

  function next() {
    if (!canAdvance()) return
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
        const parsed = lanzadorSchema.parse(answers)
        await submitLanzador(parsed)
      } catch (e) {
        if (e instanceof Error && e.message === 'NEXT_REDIRECT') return
        setError(humanizeError(e))
      }
    })
  }

  function humanizeError(e: unknown): string {
    if (e && typeof e === 'object' && 'issues' in e) {
      const issues = (e as {
        issues: Array<{ path: (string | number)[]; message: string }>
      }).issues
      const first = issues[0]
      const field = first?.path?.join('.')
      return `Revisa "${field}": ${first?.message ?? 'valor inválido'}`
    }
    return e instanceof Error ? e.message : 'Error inesperado'
  }

  const progress = ((step + 1) / total) * 100

  return (
    // El form se monta dentro de OnboardingShell — la card del Shell
    // ya define el ancho y la surface sandier.
    <div className="w-full">
      {/* Barra de progreso (granate, estándar de la app) */}
      <div className="mb-8">
        <div className="mb-2 flex items-center justify-between text-xs font-bold uppercase tracking-wide text-neutral-500">
          <span>
            {current.label} · Pregunta {step + 1} de {total}
          </span>
          <span>{Math.round(progress)}%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-200">
          <motion.div
            className="h-full bg-salvaje"
            initial={false}
            animate={{ width: `${progress}%` }}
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
          <div>
            <h2 className="font-display text-2xl font-bold text-neutral-900 sm:text-3xl">
              {current.title}
            </h2>
            <p className="mt-1 text-sm text-neutral-600">{current.helper}</p>
          </div>

          {step === 0 && <NegocioStep answers={answers} set={set} />}
          {step === 1 && (
            <TextareaStep
              value={answers.cliente_dolor ?? ''}
              onChange={(v) => set('cliente_dolor', v)}
              placeholder="Escribe con detalle, sin prisa..."
              preguntaIA="¿A quién ayudas con tu negocio y cuál es el dolor o problema más profundo que viven?"
              helperIA="Cuanto más concreto el perfil + dolor, mejor lo redactará la IA"
            />
          )}
          {step === 2 && (
            <TextareaStep
              value={answers.transformacion ?? ''}
              onChange={(v) => set('transformacion', v)}
              placeholder="Del punto A al punto B. Sé concreto: números, plazos, sensaciones..."
              preguntaIA="¿Qué transformación concreta consigue tu cliente al trabajar contigo?"
              helperIA="Resultados medibles, sensaciones, cambios visibles tras 30/60/90 días"
            />
          )}
          {step === 3 && <FormatosStep answers={answers} set={set} />}
          {step === 4 && <PrecioStep answers={answers} set={set} />}
        </motion.div>
      </AnimatePresence>

      {error && (
        <p className="mt-4 rounded-sm border border-status-red/30 bg-status-red-bg px-3 py-2 text-sm text-status-red">
          {error}
        </p>
      )}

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
          disabled={!canAdvance() || isPending}
          className="rounded-md bg-salvaje px-8 py-2.5 font-display font-bold text-white transition-colors hover:bg-salvaje-deep disabled:opacity-40"
        >
          {isPending
            ? 'Guardando...'
            : isLast
              ? 'Continuar a branding →'
              : 'Siguiente →'}
        </button>
      </div>
    </div>
  )
}

// ─── Pasos ──────────────────────────────────────────────────────────────────

function NegocioStep({
  answers,
  set,
}: {
  answers: Answers
  set: <K extends keyof LanzadorAnswers>(key: K, value: LanzadorAnswers[K]) => void
}) {
  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-neutral-700">Sector</label>
        <div className="mt-2 flex flex-wrap gap-2">
          {SECTORES_LANZADOR.map((s) => {
            const sel = answers.sector === s
            return (
              <button
                key={s}
                type="button"
                onClick={() => set('sector', s as SectorLanzador)}
                className={`rounded-full border-2 px-4 py-1.5 text-sm transition-all ${
                  sel
                    ? 'border-salvaje bg-salvaje text-white'
                    : 'border-neutral-200 text-neutral-700 hover:border-salvaje-border'
                }`}
              >
                {s}
              </button>
            )
          })}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-neutral-700">
          ¿Cuál es tu especialidad concreta?
        </label>
        <input
          type="text"
          autoFocus
          value={answers.especialidad ?? ''}
          onChange={(e) => set('especialidad', e.target.value)}
          placeholder="ej: email marketing para coaches"
          className="mt-1 block w-full rounded-lg border border-neutral-300 px-4 py-3 text-base shadow-sm focus:border-salvaje focus:outline-none focus:ring-1 focus:ring-salvaje"
        />
      </div>
    </div>
  )
}

function TextareaStep({
  value,
  onChange,
  placeholder,
  preguntaIA,
  helperIA,
}: {
  value: string
  onChange: (v: string) => void
  placeholder: string
  preguntaIA: string
  helperIA?: string
}) {
  return (
    <div className="space-y-2">
      <textarea
        autoFocus
        rows={6}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="block w-full resize-none rounded-lg border border-neutral-300 px-4 py-3 text-base shadow-sm focus:border-salvaje focus:outline-none focus:ring-1 focus:ring-salvaje"
      />
      <div className="flex items-start justify-between gap-4">
        <p className="text-xs text-neutral-400">Mínimo 10 caracteres</p>
        <ImproveWithAI
          pregunta={preguntaIA}
          helper={helperIA}
          value={value}
          onApply={onChange}
        />
      </div>
    </div>
  )
}

function FormatosStep({
  answers,
  set,
}: {
  answers: Answers
  set: <K extends keyof LanzadorAnswers>(key: K, value: LanzadorAnswers[K]) => void
}) {
  const seleccionados = answers.formatos ?? []

  function toggle(value: FormatoProducto) {
    const next = seleccionados.includes(value)
      ? seleccionados.filter((f) => f !== value)
      : [...seleccionados, value]
    set('formatos', next)
  }

  return (
    <div className="space-y-2">
      <p className="text-xs text-neutral-400">Selecciona uno o varios</p>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {FORMATOS_PRODUCTO.map((f) => {
          const sel = seleccionados.includes(f.value)
          return (
            <button
              key={f.value}
              type="button"
              onClick={() => toggle(f.value)}
              className={`flex items-center gap-3 rounded-lg border-2 p-3.5 text-left transition-all ${
                sel
                  ? 'border-salvaje bg-salvaje-faint'
                  : 'border-neutral-200 hover:border-salvaje-border'
              }`}
            >
              <span className="text-xl">{f.emoji}</span>
              <span className="flex-1 text-sm font-medium text-neutral-900">{f.label}</span>
              {sel && <span className="text-xs font-bold text-salvaje">✓</span>}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function PrecioStep({
  answers,
  set,
}: {
  answers: Answers
  set: <K extends keyof LanzadorAnswers>(key: K, value: LanzadorAnswers[K]) => void
}) {
  const pendiente = answers.precio_pendiente === true

  return (
    <div className="space-y-4">
      <div className="flex items-stretch gap-2">
        <select
          value={answers.precio_moneda ?? 'EUR'}
          onChange={(e) => set('precio_moneda', e.target.value as MonedaLanzador)}
          disabled={pendiente}
          className="rounded-lg border border-neutral-300 bg-white px-3 py-3 text-base shadow-sm focus:border-salvaje focus:outline-none focus:ring-1 focus:ring-salvaje disabled:bg-neutral-100 disabled:opacity-60"
        >
          {MONEDAS.map((m) => (
            <option key={m.value} value={m.value}>
              {m.simbolo} {m.value}
            </option>
          ))}
        </select>
        <input
          type="number"
          inputMode="decimal"
          autoFocus
          min={0}
          value={answers.precio_valor ?? ''}
          onChange={(e) =>
            set('precio_valor', e.target.value === '' ? undefined : Number(e.target.value))
          }
          placeholder="ej: 497"
          disabled={pendiente}
          className="block flex-1 rounded-lg border border-neutral-300 px-4 py-3 text-base shadow-sm focus:border-salvaje focus:outline-none focus:ring-1 focus:ring-salvaje disabled:bg-neutral-100 disabled:opacity-60"
        />
      </div>

      <label className="flex cursor-pointer items-center gap-2 text-sm text-neutral-700">
        <input
          type="checkbox"
          checked={pendiente}
          onChange={(e) => set('precio_pendiente', e.target.checked)}
          className="h-4 w-4 rounded border-neutral-300 text-salvaje focus:ring-salvaje"
        />
        Aún no tengo precio definido
      </label>
    </div>
  )
}
