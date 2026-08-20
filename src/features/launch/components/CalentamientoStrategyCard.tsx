'use client'

import { useState, useTransition } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { saveCalentamientoStrategy } from '../services/calentamientoStrategyService'
import { InfoTooltip } from '@/shared/components/InfoTooltip'

/**
 * Tarjeta que vive sobre el calendario de calentamiento. Recoge:
 *   - Transformación del asistente (antes/después de asistir al evento)
 *   - Por qué venir AHORA (argumento de urgencia)
 *
 * Estos dos campos alimentan los mensajes WhatsApp/email pre-evento.
 * Antes vivían en `/mi-lanzamiento/evento` pero conceptualmente
 * pertenecen aquí: son los inputs de la fase de calentamiento.
 */

interface Props {
  launchId: string
  initial: {
    calentamiento_transformation: string | null
    calentamiento_why_now: string | null
  }
}

export function CalentamientoStrategyCard({ launchId, initial }: Props) {
  const [transformation, setTransformation] = useState(
    initial.calentamiento_transformation ?? ''
  )
  const [whyNow, setWhyNow] = useState(initial.calentamiento_why_now ?? '')
  const [busy, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSaved(false)
    startTransition(async () => {
      const res = await saveCalentamientoStrategy(launchId, {
        calentamiento_transformation: transformation || null,
        calentamiento_why_now: whyNow || null,
      })
      if (res.success) {
        setSaved(true)
        setTimeout(() => setSaved(false), 2200)
      } else {
        setError(res.error ?? 'Error al guardar')
      }
    })
  }

  return (
    <form onSubmit={submit} className="mb-4">
      <article className="block-card">
        <header className="block-head">
          <div className="flex items-center gap-2.5">
            <span className="block-num">✦</span>
            <span className="block-name">Estrategia base del calentamiento</span>
            <InfoTooltip>
              Estos dos textos son la materia prima que usa la IA para escribir
              las encuestas, los mensajes de WhatsApp y los emails de captación.
              Cuanto más concretos, mejor el copy generado.
            </InfoTooltip>
          </div>
          <span className="block-pill">Alimenta los mensajes pre-evento</span>
        </header>

        <div className="block-body space-y-5">
          <Field
            label="Transformación del asistente"
            hint="¿En qué estado llega el asistente al evento y en qué estado sale? Sirve como contexto para todos los mensajes de calentamiento (encuestas, recordatorios, recap)."
          >
            <textarea
              rows={4}
              value={transformation}
              onChange={(e) => setTransformation(e.target.value)}
              placeholder="Ej. Antes: agotada de empujar todo desde la fuerza, sintiendo culpa cada vez que para. Después: con un mapa claro de los 3 patrones que la tienen así y un primer ritual ya activado para empezar a soltar el control."
              className={inputCls()}
            />
          </Field>

          <Field
            label="Por qué venir AHORA"
            hint="Argumento único de urgencia. Por qué este evento, este momento, este creador. Lo usa la IA en los CTAs y los mensajes de los últimos 3 días previos al evento."
          >
            <textarea
              rows={3}
              value={whyNow}
              onChange={(e) => setWhyNow(e.target.value)}
              placeholder="Ej. Porque llevas años intentando lo mismo de otras formas y no funciona. Aquí no te doy más motivación: te muestro el patrón exacto y un primer paso real."
              className={inputCls()}
            />
          </Field>
        </div>

        <footer className="block-foot flex items-center justify-end gap-2.5">
          <AnimatePresence>
            {error && (
              <motion.p
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0 }}
                className="rounded-md border border-status-red/30 bg-status-red-bg px-3 py-2 text-[12px] font-bold text-status-red"
              >
                {error}
              </motion.p>
            )}
            {saved && (
              <motion.p
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0 }}
                className="rounded-md border border-status-green/30 bg-status-green-bg px-3 py-2 text-[12px] font-bold text-status-green"
              >
                ✓ Guardado
              </motion.p>
            )}
          </AnimatePresence>
          <button type="submit" disabled={busy} className="btn-primary">
            {busy ? 'Guardando…' : 'Guardar'}
          </button>
        </footer>
      </article>
    </form>
  )
}

function Field({
  label,
  hint,
  children,
}: {
  label: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <label className="block">
      <div className="mb-1.5 flex items-center gap-1.5">
        <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-salvaje-mid">
          {label}
        </span>
        {hint && <InfoTooltip>{hint}</InfoTooltip>}
      </div>
      {children}
    </label>
  )
}

function inputCls(extra = '') {
  return `block w-full rounded-md border border-neutral-200 bg-cream px-3 py-2 text-[13px] text-neutral-900 placeholder-neutral-400 focus:border-salvaje-deep focus:outline-none focus:ring-1 focus:ring-salvaje-pale ${extra}`
}
