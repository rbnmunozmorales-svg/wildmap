'use client'

import { useState, useTransition } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  saveEvento,
  generateEventoDraftAction,
} from '../services/eventoService'
import type { EventFormat, EventModule } from '@/types/database'

type EventModality = 'presencial' | 'online' | 'hibrido'

interface Props {
  launchId: string
  initial: {
    event_name: string | null
    event_promise: string | null
    event_date: string | null
    event_duration_days: number | null
    event_format: EventFormat | null
    event_transformation: string | null
    event_takeaways: string[]
    event_why_attend: string | null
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

type DraftField = 'all' | 'identity' | 'transformation' | 'takeaways' | 'modules'

const FORMAT_OPTIONS: Array<{ value: EventFormat; label: string; hint: string }> = [
  { value: 'taller_live', label: 'Taller en directo', hint: '2-5 días con sesiones diarias' },
  { value: 'masterclass', label: 'Masterclass', hint: '1 sesión única, 60-90 min' },
  { value: 'reto', label: 'Reto', hint: '5-21 días con tarea diaria' },
  { value: 'webinar', label: 'Webinar', hint: '1 sesión, formato presentación' },
  { value: 'workshop', label: 'Workshop', hint: 'Formato práctico de uno o varios días' },
  { value: 'sesion_live', label: 'Sesión live', hint: '1 charla en directo, sin tarea posterior' },
]

export function EventoForm({ launchId, initial }: Props) {
  const [name, setName] = useState(initial.event_name ?? '')
  const [promise, setPromise] = useState(initial.event_promise ?? '')
  const [date, setDate] = useState(initial.event_date?.slice(0, 10) ?? '')
  const [duration, setDuration] = useState(initial.event_duration_days ?? 3)
  const [format, setFormat] = useState<EventFormat | ''>(initial.event_format ?? '')
  const [transformation, setTransformation] = useState(
    initial.event_transformation ?? ''
  )
  const [takeaways, setTakeaways] = useState<string[]>(
    initial.event_takeaways.length ? initial.event_takeaways : ['', '', '']
  )
  const [whyAttend, setWhyAttend] = useState(initial.event_why_attend ?? '')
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

  const canGenerate = name.trim().length >= 2 && duration >= 1

  async function generateWithAI(field: DraftField) {
    if (!canGenerate) {
      setError('Antes de pedir IA: rellena al menos el nombre del evento y la duración.')
      return
    }
    setError(null)
    setAiInfo(null)
    setAiBusy(field)
    try {
      const res = await generateEventoDraftAction(launchId, {
        event_name: name,
        event_format: format || null,
        event_duration_days: duration,
      })
      if (!res.success || !res.draft) {
        setError(res.error ?? 'La IA no pudo generar el contenido')
        return
      }
      const d = res.draft
      if (field === 'all' || field === 'identity') setPromise(d.event_promise)
      if (field === 'all' || field === 'transformation') {
        setTransformation(d.event_transformation)
        setWhyAttend(d.event_why_attend)
      }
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
        event_format: format || null,
        event_transformation: transformation,
        event_takeaways: takeaways,
        event_why_attend: whyAttend,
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

  function syncModulesToDuration(days: number) {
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

  return (
    <form onSubmit={submit} className="space-y-4">
      {/* Banner IA — generar todo de golpe */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-garnet-pale bg-garnet-faint px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-garnet-deep text-[16px] text-cream">
            ✦
          </span>
          <div>
            <div className="text-[12px] font-bold uppercase tracking-[0.1em] text-garnet-mid">
              Acelera con IA
            </div>
            <p className="text-[12.5px] leading-[1.5] text-neutral-600">
              Con el nombre, formato y duración rellenos, la IA te genera la
              promesa, transformación, por qué venir, takeaways y módulos por día.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => generateWithAI('all')}
          disabled={!canGenerate || aiBusy !== null}
          className="act-btn act-btn-ai"
        >
          {aiBusy === 'all' ? 'Generando…' : '✦ Generar borrador con IA'}
        </button>
      </div>

      {/* Bloque 1 — Identidad */}
      <article className="block-card">
        <header className="block-head">
          <div className="flex items-center gap-2.5">
            <span className="block-num">1</span>
            <span className="block-name">Identidad del evento</span>
          </div>
          <span className="block-pill">Evento gratuito</span>
        </header>

        <div className="block-body space-y-5">
          <Field
            label="Nombre del evento"
            hint="Cómo se llamará el taller, masterclass o reto. Ej: 'El Método', 'Diosas Live', '7 días para fluir'"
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
            label="Formato"
            hint="Define cómo se entregará el evento. Determina el tono del copy y el tipo de CTAs."
          >
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {FORMAT_OPTIONS.map((opt) => {
                const isSel = format === opt.value
                return (
                  <button
                    type="button"
                    key={opt.value}
                    onClick={() => setFormat(opt.value)}
                    className={`rounded-lg border p-2.5 text-left transition-colors ${
                      isSel
                        ? 'border-garnet-deep bg-garnet-faint'
                        : 'border-neutral-200 bg-cream hover:border-garnet-pale'
                    }`}
                  >
                    <div
                      className={`text-[12px] font-bold ${
                        isSel ? 'text-garnet-deep' : 'text-neutral-900'
                      }`}
                    >
                      {opt.label}
                    </div>
                    <div className="mt-0.5 text-[11px] text-neutral-500">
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
          <span className="block-pill">Fecha y duración</span>
        </header>

        <div className="block-body grid grid-cols-1 gap-5 sm:grid-cols-2">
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

          <Field
            label="Duración (días)"
            hint="Cuántos días dura el evento en directo."
          >
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={14}
                value={duration}
                onChange={(e) =>
                  syncModulesToDuration(Number(e.target.value) || 1)
                }
                className={inputCls('w-24')}
              />
              <span className="text-[13px] text-neutral-500">
                {duration === 1 ? 'día' : 'días'}
              </span>
            </div>
          </Field>
        </div>
      </article>

      {/* Bloque 3 — Transformación */}
      <article className="block-card">
        <header className="block-head">
          <div className="flex items-center gap-2.5">
            <span className="block-num">3</span>
            <span className="block-name">Transformación del evento</span>
          </div>
          <span className="block-pill">Antes / después del asistente</span>
        </header>

        <div className="block-body space-y-5">
          <Field
            label="Transformación concreta del evento"
            hint="¿En qué estado llega el asistente al evento y en qué estado sale al terminar? La IA lo usa para escribir el bloque PROBLEMA y CTA FINAL. Esto NO es la transformación del programa — es solo lo que cambia con asistir al evento gratuito."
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
            label="Por qué deben asistir AHORA"
            hint="Argumento único que diferencia este evento. Por qué este evento, en este momento, con este creador. La IA lo usa para PREGUNTA TRANSICIÓN y SECCIÓN 'POR QUÉ VENIR'."
          >
            <textarea
              rows={3}
              value={whyAttend}
              onChange={(e) => setWhyAttend(e.target.value)}
              placeholder="Ej. Porque llevas años intentando lo mismo de otras formas y no funciona. Aquí no te doy más motivación: te muestro el patrón exacto y un primer paso real."
              className={inputCls()}
            />
          </Field>
        </div>

        <footer className="block-foot">
          <button
            type="button"
            onClick={() => generateWithAI('transformation')}
            disabled={!canGenerate || aiBusy !== null}
            className="act-btn act-btn-ai"
          >
            {aiBusy === 'transformation' ? 'Generando…' : '✦ Regenerar con IA'}
          </button>
        </footer>
      </article>

      {/* Bloque 4 — Takeaways */}
      <article className="block-card">
        <header className="block-head">
          <div className="flex items-center gap-2.5">
            <span className="block-num">4</span>
            <span className="block-name">Lo que se llevan del evento</span>
          </div>
          <span className="block-pill">{takeaways.filter((t) => t.trim()).length} takeaways</span>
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

      {/* Bloque 5 — Módulos / Días */}
      {duration >= 1 && (
        <article className="block-card">
          <header className="block-head">
            <div className="flex items-center gap-2.5">
              <span className="block-num">5</span>
              <span className="block-name">Qué se ve cada día</span>
            </div>
            <span className="block-pill">
              {duration} {duration === 1 ? 'sesión' : 'días'}
            </span>
          </header>

          <div className="block-body space-y-3">
            <p className="text-[12.5px] leading-[1.55] text-neutral-500">
              Tema concreto de cada día/sesión del evento. La IA lo usa
              directamente como los pilares de la sección "Solución" del
              landing.
            </p>
            <div className="space-y-2">
              {Array.from({ length: duration }).map((_, idx) => {
                const m = modules[idx] ?? { day: idx + 1, title: '', description: '' }
                return (
                  <div
                    key={idx}
                    className="rounded-lg border border-neutral-200 bg-cream p-3.5"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md bg-garnet-deep text-[11px] font-black text-cream">
                        {String(idx + 1).padStart(2, '0')}
                      </div>
                      <div className="flex-1 space-y-2">
                        <input
                          type="text"
                          value={m.title}
                          onChange={(e) =>
                            updateModule(idx, { title: e.target.value, day: idx + 1 })
                          }
                          placeholder={`Día ${idx + 1}: Título de la sesión`}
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
                          placeholder="Qué verá el asistente en esta sesión, en una frase"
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
              {aiBusy === 'modules' ? 'Generando…' : '✦ Regenerar módulos con IA'}
            </button>
          </footer>
        </article>
      )}

      {/* Bloque 6 — Logística (poblado desde el onboarding) */}
      <article className="block-card">
        <header className="block-head">
          <div className="flex items-center gap-2.5">
            <span className="block-num">6</span>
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
  return `block w-full rounded-md border border-neutral-200 bg-cream px-3 py-2.5 text-[14px] text-neutral-900 focus:border-garnet-deep focus:outline-none focus:ring-1 focus:ring-garnet-deep ${extra}`
}
