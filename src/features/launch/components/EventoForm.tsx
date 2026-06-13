'use client'

import { useState, useTransition } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  saveEvento,
  generateEventoDraftAction,
} from '../services/eventoService'
import type { EventModule } from '@/types/database'

type EventModality = 'presencial' | 'online' | 'hibrido'

/**
 * Formulario de la página `/mi-lanzamiento/evento`.
 *
 * Refactor jun 2026: el "formato" ya no es taller/masterclass/reto/etc.
 * El evento siempre es en directo y solo varía su DURACIÓN (1, 2 o 3
 * días) — la metodología "El Método" cubre exactamente esos tres
 * casos. Los campos "Transformación del asistente" y "Por qué venir
 * AHORA" se han movido a `/mi-lanzamiento/calentamiento` porque ahí es
 * donde se usan (mensajes WhatsApp/email pre-evento).
 */

interface Props {
  launchId: string
  initial: {
    event_name: string | null
    event_promise: string | null
    event_date: string | null
    event_duration_days: number | null
    event_takeaways: string[]
    event_modules: EventModule[]
    // Logística (sembrados desde el onboarding compartido)
    event_time: string | null
    event_modality: EventModality | null
    event_seats: number | null
    cart_open_days: number | null
    price_final: number | null
    price_early_bird: number | null
  }
}

const MODALITY_OPTIONS: Array<{
  value: EventModality
  label: string
  icon: string
  hint: string
}> = [
  { value: 'presencial', label: 'Presencial', icon: '🏛️', hint: 'En persona, mismo espacio' },
  { value: 'online', label: 'Online', icon: '💻', hint: 'Streaming en directo o grabado' },
  { value: 'hibrido', label: 'Híbrido', icon: '🔀', hint: 'Mezcla de ambos' },
]

type DraftField = 'all' | 'identity' | 'takeaways' | 'modules'

/** Etiqueta visible para cada duración, basada en la metodología psicológica. */
const DURATION_OPTIONS: Array<{
  value: 1 | 2 | 3
  label: string
  hint: string
}> = [
  {
    value: 1,
    label: '1 día',
    hint: 'Comprimido: Oportunidad + Posibilidad + Oferta en una sesión',
  },
  {
    value: 2,
    label: '2 días',
    hint: 'Día 1: Oportunidad + Posibilidad · Día 2: Oferta',
  },
  {
    value: 3,
    label: '3 días',
    hint: 'Día 1: Oportunidad · Día 2: Posibilidad · Día 3: Oferta',
  },
]

export function EventoForm({ launchId, initial }: Props) {
  const [name, setName] = useState(initial.event_name ?? '')
  const [promise, setPromise] = useState(initial.event_promise ?? '')
  const [date, setDate] = useState(initial.event_date?.slice(0, 10) ?? '')
  const initialDuration = (initial.event_duration_days ?? 3) as 1 | 2 | 3
  const [duration, setDuration] = useState<1 | 2 | 3>(
    [1, 2, 3].includes(initialDuration) ? initialDuration : 3
  )
  const [takeaways, setTakeaways] = useState<string[]>(
    initial.event_takeaways.length ? initial.event_takeaways : ['', '', '']
  )
  const [modules, setModules] = useState<EventModule[]>(initial.event_modules ?? [])
  // Logística
  const [time, setTime] = useState(initial.event_time ?? '')
  const [modality, setModality] = useState<EventModality | ''>(initial.event_modality ?? '')
  const [seats, setSeats] = useState<number | ''>(initial.event_seats ?? '')
  const [cartDays, setCartDays] = useState<number | ''>(initial.cart_open_days ?? '')
  const [priceFinal, setPriceFinal] = useState<number | ''>(initial.price_final ?? '')
  const [priceEarly, setPriceEarly] = useState<number | ''>(initial.price_early_bird ?? '')
  const [busy, startTransition] = useTransition()
  const [aiBusy, setAiBusy] = useState<DraftField | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [aiInfo, setAiInfo] = useState<string | null>(null)

  const canGenerate = name.trim().length >= 2

  async function generateWithAI(field: DraftField) {
    if (!canGenerate) {
      setError('Antes de pedir IA: rellena al menos el nombre del evento.')
      return
    }
    setError(null)
    setAiInfo(null)
    setAiBusy(field)
    try {
      const res = await generateEventoDraftAction(launchId, {
        event_name: name,
        event_format: null,
        event_duration_days: duration,
      })
      if (!res.success || !res.draft) {
        setError(res.error ?? 'La IA no pudo generar el contenido')
        return
      }
      const d = res.draft
      if (field === 'all' || field === 'identity') setPromise(d.event_promise)
      if (field === 'all' || field === 'takeaways')
        setTakeaways(
          d.event_takeaways.length ? d.event_takeaways : ['', '', '']
        )
      if (field === 'all' || field === 'modules')
        setModules(
          d.event_modules.map((m) => ({
            day: m.day,
            title: m.title,
            description: m.description,
          }))
        )
      setAiInfo(
        field === 'all'
          ? '✦ Borrador generado · revisa y guarda'
          : '✦ Bloque regenerado'
      )
      setTimeout(() => setAiInfo(null), 2500)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setAiBusy(null)
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSaved(false)
    startTransition(async () => {
      const res = await saveEvento(launchId, {
        event_name: name,
        event_promise: promise,
        event_date: date || null,
        event_duration_days: duration,
        // event_format ya no se usa pero el service lo acepta como null
        event_format: null,
        // Los campos de "transformación" / "por qué venir AHORA" ahora
        // viven en /mi-lanzamiento/calentamiento. El form de evento ya
        // no los envía — el service preserva los valores existentes en
        // BD si no se mandan.
        event_transformation: undefined,
        event_why_attend: undefined,
        event_takeaways: takeaways,
        event_modules: modules,
        event_time: time || null,
        event_modality: modality || null,
        event_seats: seats === '' ? null : seats,
        cart_open_days: cartDays === '' ? null : cartDays,
        price_final: priceFinal === '' ? null : priceFinal,
        price_early_bird: priceEarly === '' ? null : priceEarly,
      })
      if (res.success) {
        setSaved(true)
        setTimeout(() => setSaved(false), 2200)
      } else {
        setError(res.error ?? 'Error al guardar')
      }
    })
  }

  function syncModulesToDuration(days: 1 | 2 | 3) {
    setDuration(days)
    if (days < modules.length) {
      setModules(modules.slice(0, days))
    } else if (days > modules.length) {
      const next = [...modules]
      for (let d = modules.length + 1; d <= days; d++) {
        next.push({ day: d, title: '', description: '' })
      }
      setModules(next)
    }
  }

  function updateTakeaway(idx: number, value: string) {
    const next = [...takeaways]
    next[idx] = value
    setTakeaways(next)
  }
  function addTakeaway() {
    setTakeaways([...takeaways, ''])
  }
  function removeTakeaway(idx: number) {
    setTakeaways(takeaways.filter((_, i) => i !== idx))
  }

  function updateModule(idx: number, patch: Partial<EventModule>) {
    const next = [...modules]
    next[idx] = { ...next[idx], ...patch }
    setModules(next)
  }

  const dateLabel = date
    ? new Date(date).toLocaleDateString('es-ES', {
        weekday: 'long',
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      })
    : null

  /** Función psicológica esperada por cada día según la duración. */
  function getPsychLabel(dayIdx: number): string {
    if (duration === 3) {
      return ['La Oportunidad', 'La Posibilidad', 'La Oferta'][dayIdx] ?? ''
    }
    if (duration === 2) {
      return ['Oportunidad + Posibilidad', 'La Oferta'][dayIdx] ?? ''
    }
    // 1 día — sección única que comprime los 3 bloques
    return 'Oportunidad · Posibilidad · Oferta'
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {/* Bloque 1 — Identidad */}
      <article className="block-card">
        <header className="block-head">
          <div className="flex items-center gap-2.5">
            <span className="block-num">1</span>
            <span className="block-name">Identidad del evento</span>
          </div>
          <span className="block-pill">Evento gratuito en directo</span>
        </header>

        <div className="block-body space-y-5">
          <Field
            label="Nombre del evento"
            hint="Cómo se llamará el evento. Ej: 'El Método', 'Diosas Live', '7 días para fluir'"
          >
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. El Método"
              className={inputCls()}
            />
          </Field>

          <Field
            label="Duración"
            hint="Los eventos en directo siguen la metodología El Método. Cada duración tiene una estructura psicológica adaptada."
          >
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {DURATION_OPTIONS.map((opt) => {
                const isSel = duration === opt.value
                return (
                  <button
                    type="button"
                    key={opt.value}
                    onClick={() => syncModulesToDuration(opt.value)}
                    className={`rounded-lg border p-3 text-left transition-colors ${
                      isSel
                        ? 'border-garnet-deep bg-garnet-faint'
                        : 'border-neutral-200 bg-cream hover:border-garnet-pale'
                    }`}
                  >
                    <div
                      className={`text-[13px] font-bold ${
                        isSel ? 'text-garnet-deep' : 'text-neutral-900'
                      }`}
                    >
                      {opt.label}
                    </div>
                    <div className="mt-1 text-[11px] leading-[1.4] text-neutral-500">
                      {opt.hint}
                    </div>
                  </button>
                )
              })}
            </div>
          </Field>

          <Field
            label="Promesa del evento"
            hint="¿Qué se llevará el asistente CONCRETAMENTE de este evento gratuito? (No del producto que vendrá después). Esta promesa es la columna vertebral del Hero."
          >
            <textarea
              required
              rows={3}
              value={promise}
              onChange={(e) => setPromise(e.target.value)}
              placeholder="Ej. Los 3 patrones que te tienen empujando la vida desde la productividad masculina + un ritual concreto para empezar a fluir esta semana"
              className={inputCls()}
            />
          </Field>
        </div>

        <footer className="block-foot">
          <button
            type="button"
            onClick={() => generateWithAI('identity')}
            disabled={!canGenerate || aiBusy !== null}
            className="act-btn act-btn-ai"
          >
            {aiBusy === 'identity' ? 'Generando…' : '✦ Regenerar promesa con IA'}
          </button>
        </footer>
      </article>

      {/* Bloque 2 — Calendario */}
      <article className="block-card">
        <header className="block-head">
          <div className="flex items-center gap-2.5">
            <span className="block-num">2</span>
            <span className="block-name">Calendario</span>
          </div>
          <span className="block-pill">Fecha de inicio</span>
        </header>

        <div className="block-body">
          <Field
            label="Fecha de inicio"
            hint="Día en el que arranca el evento. Aparece en la pill superior del Hero."
          >
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={inputCls()}
            />
            {dateLabel && (
              <p className="mt-1.5 text-[12px] font-bold text-garnet-deep">
                {dateLabel}
              </p>
            )}
          </Field>
        </div>
      </article>

      {/* Bloque 3 — Takeaways */}
      <article className="block-card">
        <header className="block-head">
          <div className="flex items-center gap-2.5">
            <span className="block-num">3</span>
            <span className="block-name">Lo que se llevan del evento</span>
          </div>
          <span className="block-pill">
            {takeaways.filter((t) => t.trim()).length} takeaways
          </span>
        </header>

        <div className="block-body space-y-3">
          <p className="text-[12.5px] leading-[1.55] text-neutral-500">
            Lista concreta de lo que el asistente se lleva DEL EVENTO (no del
            programa que se ofrecerá al final). Cada item empieza con un verbo
            o sustantivo accionable. La IA lo usa para la sección "Qué
            aprenderás".
          </p>
          <div className="space-y-2">
            {takeaways.map((t, i) => (
              <div key={i} className="flex gap-2">
                <input
                  type="text"
                  value={t}
                  onChange={(e) => updateTakeaway(i, e.target.value)}
                  placeholder={`Ej. Un mapa visual de los 3 patrones que te están drenando`}
                  className={inputCls()}
                />
                <button
                  type="button"
                  onClick={() => removeTakeaway(i)}
                  className="self-start rounded-md border border-neutral-200 bg-cream px-2.5 py-2 text-[12px] text-neutral-500 hover:border-status-red hover:text-status-red"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={addTakeaway}
            className="text-[12px] font-bold text-garnet-deep hover:underline"
          >
            + Añadir takeaway
          </button>
        </div>

        <footer className="block-foot">
          <button
            type="button"
            onClick={() => generateWithAI('takeaways')}
            disabled={!canGenerate || aiBusy !== null}
            className="act-btn act-btn-ai"
          >
            {aiBusy === 'takeaways' ? 'Generando…' : '✦ Regenerar takeaways con IA'}
          </button>
        </footer>
      </article>

      {/* Bloque 4 — Qué se ve cada día (ahora con estructura psicológica) */}
      <article className="block-card">
        <header className="block-head">
          <div className="flex items-center gap-2.5">
            <span className="block-num">4</span>
            <span className="block-name">Qué se ve cada día</span>
          </div>
          <span className="block-pill">
            {duration === 1 ? '1 sesión' : `${duration} días`} · El Método
          </span>
        </header>

        <div className="block-body space-y-3">
          <p className="text-[12.5px] leading-[1.55] text-neutral-500">
            Estructura psicológica según El Método. La IA genera el guion
            completo de cada día y luego construye las diapositivas
            correspondientes en{' '}
            <a href="/slides" className="font-bold text-garnet-deep hover:underline">
              Slides
            </a>
            .
          </p>
          <div className="space-y-2">
            {Array.from({ length: duration }).map((_, idx) => {
              const m = modules[idx] ?? {
                day: idx + 1,
                title: '',
                description: '',
              }
              return (
                <div
                  key={idx}
                  className="rounded-lg border border-neutral-200 bg-cream p-3.5"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md bg-garnet-deep text-[11px] font-black text-cream">
                      {duration === 1 ? '✦' : String(idx + 1).padStart(2, '0')}
                    </div>
                    <div className="flex-1 space-y-2">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-garnet-mid">
                          {duration === 1 ? 'Sesión única' : `Día ${idx + 1}`}
                        </span>
                        <span className="text-[11px] text-neutral-500">
                          → {getPsychLabel(idx)}
                        </span>
                      </div>
                      <input
                        type="text"
                        value={m.title}
                        onChange={(e) =>
                          updateModule(idx, {
                            title: e.target.value,
                            day: idx + 1,
                          })
                        }
                        placeholder={`Título del ${duration === 1 ? 'evento' : `día ${idx + 1}`}`}
                        className={inputCls()}
                      />
                      <textarea
                        rows={2}
                        value={m.description}
                        onChange={(e) =>
                          updateModule(idx, {
                            description: e.target.value,
                            day: idx + 1,
                          })
                        }
                        placeholder="Resumen ejecutivo de lo que se ve en esta sesión"
                        className={inputCls()}
                      />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <footer className="block-foot">
          <button
            type="button"
            onClick={() => generateWithAI('modules')}
            disabled={!canGenerate || aiBusy !== null}
            className="act-btn act-btn-ai"
          >
            {aiBusy === 'modules' ? 'Generando…' : '✦ Regenerar días con IA'}
          </button>
        </footer>
      </article>

      {/* Bloque 5 — Logística */}
      <article className="block-card">
        <header className="block-head">
          <div className="flex items-center gap-2.5">
            <span className="block-num">5</span>
            <span className="block-name">Logística y monetización</span>
          </div>
          <span className="block-pill">Hora · modalidad · precios</span>
        </header>

        <div className="block-body grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Hora del evento" hint="Hora de inicio en zona horaria del creador.">
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className={inputCls()}
            />
          </Field>

          <Field label="Plazas disponibles" hint="Solo si limitas el aforo. Se puede dejar vacío.">
            <input
              type="number"
              min={1}
              value={seats}
              onChange={(e) =>
                setSeats(e.target.value === '' ? '' : Number(e.target.value))
              }
              placeholder="Ej. 50"
              className={inputCls()}
            />
          </Field>

          <Field
            label="Modalidad"
            hint="Determina qué CTA usa la landing (formulario, calendario, mapa…)."
          >
            <div className="flex flex-wrap gap-2">
              {MODALITY_OPTIONS.map((opt) => {
                const isSel = modality === opt.value
                return (
                  <button
                    type="button"
                    key={opt.value}
                    onClick={() => setModality(opt.value)}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-[12px] font-bold transition-colors ${
                      isSel
                        ? 'border-garnet-deep bg-garnet-faint text-garnet-deep'
                        : 'border-neutral-200 bg-cream text-neutral-700 hover:border-garnet-pale'
                    }`}
                    title={opt.hint}
                  >
                    <span>{opt.icon}</span>
                    <span>{opt.label}</span>
                  </button>
                )
              })}
            </div>
          </Field>

          <Field
            label="Días con el carrito abierto"
            hint="Tras el evento, cuántos días el producto sigue comprable. Recomendado: 5 días."
          >
            <div className="flex items-center gap-2">
              {[3, 5, 7].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setCartDays(d)}
                  className={`rounded-md border px-3 py-2 text-[12px] font-bold transition-colors ${
                    cartDays === d
                      ? 'border-garnet-deep bg-garnet-faint text-garnet-deep'
                      : 'border-neutral-200 bg-cream text-neutral-700 hover:border-garnet-pale'
                  }`}
                >
                  {d} días
                </button>
              ))}
              <input
                type="number"
                min={1}
                max={30}
                value={cartDays}
                onChange={(e) =>
                  setCartDays(e.target.value === '' ? '' : Number(e.target.value))
                }
                className={inputCls('w-20')}
                placeholder="otro"
              />
            </div>
          </Field>

          <Field label="Precio de venta (€)" hint="Precio del programa que se vende tras el evento.">
            <input
              type="number"
              min={0}
              step={1}
              value={priceFinal}
              onChange={(e) =>
                setPriceFinal(e.target.value === '' ? '' : Number(e.target.value))
              }
              placeholder="Ej. 497"
              className={inputCls()}
            />
          </Field>

          <Field label="Early bird (€)" hint="Precio reducido para los primeros días. Opcional.">
            <input
              type="number"
              min={0}
              step={1}
              value={priceEarly}
              onChange={(e) =>
                setPriceEarly(e.target.value === '' ? '' : Number(e.target.value))
              }
              placeholder="Ej. 397"
              className={inputCls()}
            />
          </Field>
        </div>
      </article>

      <div className="flex items-center justify-end gap-2.5">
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
              ✓ Evento guardado · regenera la landing para aplicar
            </motion.p>
          )}
          {aiInfo && (
            <motion.p
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              className="rounded-md border border-garnet-pale bg-garnet-faint px-3 py-2 text-[12px] font-bold text-garnet-deep"
            >
              {aiInfo}
            </motion.p>
          )}
        </AnimatePresence>
        <button type="submit" disabled={busy} className="btn-primary">
          {busy ? 'Guardando…' : 'Guardar evento'}
        </button>
      </div>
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
      <div className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-garnet-mid">
        {label}
      </div>
      {children}
      {hint && (
        <p className="mt-1.5 text-[11.5px] leading-[1.55] text-neutral-500">
          {hint}
        </p>
      )}
    </label>
  )
}

function inputCls(extra = '') {
  return `block w-full rounded-md border border-neutral-200 bg-cream px-3 py-2 text-[13px] text-neutral-900 placeholder-neutral-400 focus:border-garnet-deep focus:outline-none focus:ring-1 focus:ring-garnet-pale ${extra}`
}
