'use client'

import { useState, useTransition } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  lanzadorSchema,
  tiposProducto,
  tonos,
  coloresMarca,
  getPricingVariant,
  type LanzadorAnswers,
  type TipoProducto,
  type PricingVariant,
} from '../types'
import { submitLanzador } from '../services/onboardingService'
import { ImproveWithAI } from './ImproveWithAI'
import { ColorPicker } from './ColorPicker'
import { FontPicker } from './FontPicker'

type Answers = Partial<LanzadorAnswers>

const bloques = [
  { title: 'Tu marca', description: 'Identidad general del proyecto.', accent: 'MARCA' },
  { title: 'El evento de lanzamiento', description: 'Lo que la gente vivirá EN EL EVENTO (gratis). Esto va en la landing de captación.', accent: 'EVENTO' },
  { title: 'El producto que venderás', description: 'Qué se vende al terminar el evento. Esto va en la página de venta.', accent: 'PRODUCTO' },
  { title: 'Detalles del producto', description: 'Resultado prometido, a quién le hablas y qué incluye.', accent: 'PRODUCTO' },
  { title: 'Precio y ventana de venta', description: 'Cuánto cuesta y cuántos días estará disponible.', accent: 'PRODUCTO' },
  { title: 'Tono de comunicación', description: 'Cómo habla tu marca.', accent: 'MARCA' },
  { title: 'ADN de tu marca', description: 'Lo que sostiene todo: propósito, valores, lo que te diferencia. Inspirado en el Brand Book Salvaje.', accent: 'MARCA' },
  { title: 'Branding visual', description: 'Colores, tipografía e imagen.', accent: 'MARCA' },
] as const

const duracionesCurso = ['7 días', '21 días', '4 semanas', '6 semanas', '8 semanas', '3 meses']
const duracionesHoras = ['1 hora', '2 horas', '3 horas', '4 horas', '1 día', '2 días']
const duracionesEvento = [
  { value: 1, label: '1 día (webinar)' },
  { value: 2, label: '2 días' },
  { value: 3, label: '3 días (lo más común)' },
  { value: 5, label: '5 días (reto)' },
]
const periodicidades = [
  { value: 'semanal' as const, label: 'Semanal' },
  { value: 'quincenal' as const, label: 'Quincenal' },
  { value: 'mensual' as const, label: 'Mensual' },
]

export function LanzadorForm() {
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Answers>({
    event_duration_days: 3,
    cart_open_days: 5,
    valores: [],
    color_primario: '#8B1A2B',
    color_secundario: '#F7E8EA',
    tipografia: 'Lato',
  })
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const bloque = bloques[step]
  const total = bloques.length
  const isLast = step === total - 1
  const variant: PricingVariant = answers.tipo_producto
    ? getPricingVariant(answers.tipo_producto as TipoProducto)
    : 'fixed-duration'

  function set<K extends keyof LanzadorAnswers>(key: K, value: LanzadorAnswers[K]) {
    setAnswers((prev) => ({ ...prev, [key]: value }))
  }

  function canAdvance(): boolean {
    switch (step) {
      case 0: return Boolean(answers.nombre_proyecto && answers.nombre_proyecto.trim().length >= 2)
      case 1:
        return Boolean(
          answers.event_name && answers.event_name.trim().length >= 3 &&
          (answers.event_promise?.length ?? 0) >= 10 &&
          answers.event_duration_days
        )
      case 2:
        return Boolean(
          answers.tipo_producto && answers.product_name && answers.product_name.trim().length >= 2
        )
      case 3:
        return (
          (answers.resultado_prometido?.length ?? 0) >= 10 &&
          (answers.para_quien?.length ?? 0) >= 10 &&
          (answers.que_incluye?.length ?? 0) >= 10
        )
      case 4: return canAdvanceCommercial(variant, answers)
      case 5: return Boolean(answers.tono)
      case 6: return true // ADN es opcional, siempre se puede avanzar
      case 7: return Boolean(answers.color_primario && answers.color_secundario && answers.tipografia)
      default: return false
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
      const issues = (e as { issues: Array<{ path: (string | number)[]; message: string }> }).issues
      const first = issues[0]
      const field = first?.path?.join('.')
      return `Revisa "${field}": ${first?.message ?? 'valor inválido'}`
    }
    return e instanceof Error ? e.message : 'Error inesperado'
  }

  const progress = ((step + 1) / total) * 100
  const accentColor =
    bloque.accent === 'EVENTO'
      ? 'bg-status-blue text-white'
      : bloque.accent === 'PRODUCTO'
        ? 'bg-garnet text-white'
        : 'bg-neutral-700 text-white'

  return (
    <div className="w-full max-w-2xl">
      <div className="mb-8">
        <div className="mb-2 flex items-center justify-between text-xs font-bold uppercase tracking-upper text-neutral-500">
          <span>Bloque {step + 1} de {total} · {bloque.title}</span>
          <span>{Math.round(progress)}%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-200">
          <motion.div
            className="h-full bg-garnet"
            initial={false}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.35 }}
          />
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -40 }}
          transition={{ duration: 0.3 }}
          className="space-y-6"
        >
          <div>
            <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-upper ${accentColor}`}>
              {bloque.accent}
            </span>
            <h2 className="mt-2 text-2xl font-bold text-neutral-900 sm:text-3xl">{bloque.title}</h2>
            <p className="mt-1 text-sm text-neutral-600">{bloque.description}</p>
          </div>

          {step === 0 && (
            <div className="space-y-3">
              <label className="block text-sm font-medium text-neutral-700">
                Nombre de tu marca o proyecto
              </label>
              <input
                type="text"
                autoFocus
                value={answers.nombre_proyecto ?? ''}
                onChange={(e) => set('nombre_proyecto', e.target.value)}
                placeholder="ej. María García Coaching"
                className="block w-full rounded-lg border border-neutral-300 px-4 py-3 text-base shadow-sm focus:border-garnet focus:outline-none focus:ring-1 focus:ring-garnet"
              />
              <p className="text-xs text-neutral-500">
                No es el nombre del evento ni del producto — es tu marca personal o empresarial que
                engloba todo.
              </p>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-neutral-700">Nombre del evento</label>
                <input
                  type="text"
                  autoFocus
                  value={answers.event_name ?? ''}
                  onChange={(e) => set('event_name', e.target.value)}
                  placeholder="ej. El Método Calma · 3 días de transformación"
                  className="mt-1 block w-full rounded-lg border border-neutral-300 px-4 py-3 text-base"
                />
              </div>

              <Field
                label="Promesa del evento"
                placeholder="¿Qué vivirán o aprenderán en esos días gratis?"
                value={answers.event_promise ?? ''}
                onChange={(v) => set('event_promise', v)}
                rows={4}
                preguntaIA="¿Qué vivirán o aprenderán los asistentes durante el evento gratuito?"
                helperIA="Enfócate en la transformación DEL EVENTO, no del producto"
                contextoExtraIA={`Marca: ${answers.nombre_proyecto ?? ''} · Evento: ${answers.event_name ?? ''}`}
              />

              <div>
                <label className="block text-sm font-medium text-neutral-700">Duración del evento</label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {duracionesEvento.map((d) => (
                    <button
                      key={d.value}
                      type="button"
                      onClick={() => set('event_duration_days', d.value)}
                      className={`rounded-full border-2 px-4 py-1.5 text-sm transition-all ${
                        answers.event_duration_days === d.value
                          ? 'border-garnet bg-garnet text-white'
                          : 'border-neutral-200 text-neutral-700 hover:border-garnet-border'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-700">
                  Fecha de inicio <span className="text-neutral-400">(opcional)</span>
                </label>
                <input
                  type="date"
                  value={answers.event_date ?? ''}
                  onChange={(e) => set('event_date', e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-neutral-300 px-4 py-3 text-base"
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-neutral-700">
                  ¿Qué tipo de producto vas a vender al final del evento?
                </label>
                <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
                  {tiposProducto.map((t) => (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => set('tipo_producto', t.value)}
                      className={`flex items-center gap-3 rounded-lg border-2 p-3.5 text-left transition-all ${
                        answers.tipo_producto === t.value
                          ? 'border-garnet bg-garnet-faint'
                          : 'border-neutral-200 hover:border-garnet-border'
                      }`}
                    >
                      <span className="text-xl">{t.emoji}</span>
                      <span className="text-sm font-medium text-neutral-900">{t.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {answers.tipo_producto && (
                <div>
                  <label className="block text-sm font-medium text-neutral-700">
                    Nombre del producto
                  </label>
                  <input
                    type="text"
                    value={answers.product_name ?? ''}
                    onChange={(e) => set('product_name', e.target.value)}
                    placeholder={productNamePlaceholder(answers.tipo_producto as TipoProducto)}
                    className="mt-1 block w-full rounded-lg border border-neutral-300 px-4 py-3 text-base"
                  />
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <Field
                label="Resultado prometido del producto"
                placeholder="¿Qué resultado concreto obtiene quien compra?"
                value={answers.resultado_prometido ?? ''}
                onChange={(v) => set('resultado_prometido', v)}
                preguntaIA={`¿Qué resultado concreto obtiene el cliente al adquirir "${answers.product_name ?? 'el producto'}"?`}
                helperIA="Números, tiempos, transformaciones medibles del PRODUCTO (no del evento)"
                contextoExtraIA={`Tipo: ${answers.tipo_producto ?? ''} · Producto: ${answers.product_name ?? ''}`}
              />
              <Field
                label="Para quién es"
                placeholder="Describe a tu cliente ideal con detalle"
                value={answers.para_quien ?? ''}
                onChange={(v) => set('para_quien', v)}
                preguntaIA="¿A quién va dirigido específicamente este producto?"
                helperIA="Cuanto más concreto el perfil, mejor lo redactará la IA"
                contextoExtraIA={`Producto: ${answers.product_name ?? ''}`}
              />
              <Field
                label="Qué incluye"
                placeholder="Módulos, sesiones, bonos, acceso a comunidad, duración..."
                value={answers.que_incluye ?? ''}
                onChange={(v) => set('que_incluye', v)}
                rows={4}
                preguntaIA="¿Qué obtiene exactamente quien compra? Módulos, sesiones, materiales, bonos, comunidad"
                helperIA="Lista concreta de componentes tangibles"
                contextoExtraIA={`Producto: ${answers.product_name ?? ''} · Tipo: ${answers.tipo_producto ?? ''}`}
              />
            </div>
          )}

          {step === 4 && <CommercialBlock variant={variant} answers={answers} set={set} />}

          {step === 5 && (
            <div className="space-y-4">
              <div className="grid gap-2">
                {tonos.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => set('tono', t.value)}
                    className={`rounded-lg border-2 px-4 py-3 text-left transition-all ${
                      answers.tono === t.value
                        ? 'border-garnet bg-garnet-faint'
                        : 'border-neutral-200 hover:border-garnet-border'
                    }`}
                  >
                    <span className="font-medium text-neutral-900">{t.label}</span>
                  </button>
                ))}
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700">
                  Referentes que admires <span className="text-neutral-400">(opcional)</span>
                </label>
                <input
                  type="text"
                  value={answers.referentes ?? ''}
                  onChange={(e) => set('referentes', e.target.value)}
                  placeholder="Creadores, marcas o estilos"
                  className="mt-1 block w-full rounded-lg border border-neutral-300 px-4 py-3 text-base"
                />
              </div>
            </div>
          )}

          {step === 6 && <ADNBlock answers={answers} set={set} />}

          {step === 7 && <BrandingBlock answers={answers} set={set} />}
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
          className="rounded-md bg-garnet px-8 py-2.5 font-bold text-white transition-colors hover:bg-garnet-deep disabled:opacity-40"
        >
          {isPending ? 'Guardando...' : isLast ? 'Crear mi lanzamiento →' : 'Siguiente →'}
        </button>
      </div>
    </div>
  )
}

// ─── Helpers ───

function productNamePlaceholder(tipo: TipoProducto): string {
  switch (tipo) {
    case 'formacion_curso': return 'ej. Programa 8 semanas'
    case 'masterclass_taller': return 'ej. Masterclass de ventas · 4 horas'
    case 'membresia_suscripcion': return 'ej. Club mensual Diosas'
    case 'mentoria_consultoria': return 'ej. Mentoría 6 sesiones 1:1'
    case 'descargable': return 'ej. Guía PDF: 50 rutinas'
    case 'programa_resultados': return 'ej. Programa 90 días · resultados garantizados'
    case 'comunidad_privada': return 'ej. Comunidad Círculo Diosas'
  }
}

function canAdvanceCommercial(variant: PricingVariant, a: Answers): boolean {
  switch (variant) {
    case 'fixed-duration': return Boolean(a.duracion_programa && (a.precio_final ?? 0) > 0)
    case 'single-event': return Boolean(a.duracion_horas && (a.precio_final ?? 0) > 0)
    case 'recurring': return Boolean(a.periodicidad && (a.precio_mensual ?? 0) > 0)
    case 'sessions': return Boolean(a.num_sesiones && a.modalidad && (a.precio_final ?? 0) > 0)
    case 'download': return (a.precio_final ?? 0) > 0
  }
}

// ─── Sub-bloques ───

function CommercialBlock({
  variant,
  answers,
  set,
}: {
  variant: PricingVariant
  answers: Answers
  set: <K extends keyof LanzadorAnswers>(key: K, value: LanzadorAnswers[K]) => void
}) {
  return (
    <div className="space-y-5">
      {variant === 'fixed-duration' && (
        <FieldPills
          label="Duración del programa"
          options={duracionesCurso}
          value={answers.duracion_programa ?? ''}
          onChange={(v) => set('duracion_programa', v)}
        />
      )}

      {variant === 'single-event' && (
        <FieldPills
          label="Duración del taller pagado"
          options={duracionesHoras}
          value={answers.duracion_horas ? `${answers.duracion_horas} horas` : ''}
          onChange={(v) => {
            const n = parseFloat(v)
            if (!isNaN(n)) set('duracion_horas', n)
          }}
        />
      )}

      {variant === 'recurring' && (
        <div>
          <label className="block text-sm font-medium text-neutral-700">Periodicidad del contenido</label>
          <div className="mt-2 flex gap-2">
            {periodicidades.map((p) => (
              <button
                key={p.value}
                type="button"
                onClick={() => set('periodicidad', p.value)}
                className={`rounded-full border-2 px-5 py-1.5 text-sm transition-all ${
                  answers.periodicidad === p.value
                    ? 'border-garnet bg-garnet text-white'
                    : 'border-neutral-200 text-neutral-700 hover:border-garnet-border'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {variant === 'sessions' && (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-neutral-700">Número de sesiones</label>
              <input
                type="number"
                min={1}
                value={answers.num_sesiones ?? ''}
                onChange={(e) => set('num_sesiones', Number(e.target.value))}
                className="mt-1 block w-full rounded-lg border border-neutral-300 px-4 py-3 text-base"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700">Plazas disponibles</label>
              <input
                type="number"
                min={1}
                value={answers.num_plazas ?? ''}
                onChange={(e) => set('num_plazas', Number(e.target.value))}
                placeholder="ej. 10"
                className="mt-1 block w-full rounded-lg border border-neutral-300 px-4 py-3 text-base"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-neutral-700">Modalidad</label>
            <div className="mt-2 flex gap-2">
              {(['individual', 'grupo'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => set('modalidad', m)}
                  className={`rounded-full border-2 px-5 py-1.5 text-sm capitalize transition-all ${
                    answers.modalidad === m
                      ? 'border-garnet bg-garnet text-white'
                      : 'border-neutral-200 text-neutral-700'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {variant !== 'recurring' && (
        <div>
          <label className="block text-sm font-medium text-neutral-700">Días con el carrito abierto</label>
          <p className="mt-0.5 text-xs text-neutral-500">
            Cuántos días estará a la venta el producto tras el evento.
          </p>
          <div className="mt-2 flex gap-2">
            {[3, 5, 7].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => set('cart_open_days', n)}
                className={`rounded-full border-2 px-5 py-1.5 text-sm transition-all ${
                  answers.cart_open_days === n
                    ? 'border-garnet bg-garnet text-white'
                    : 'border-neutral-200 text-neutral-700'
                }`}
              >
                {n} días
              </button>
            ))}
          </div>
        </div>
      )}

      {variant === 'recurring' ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-neutral-700">Precio mensual (€)</label>
            <input
              type="number"
              min={0}
              value={answers.precio_mensual ?? ''}
              onChange={(e) => set('precio_mensual', Number(e.target.value))}
              className="mt-1 block w-full rounded-lg border border-neutral-300 px-4 py-3 text-base"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-neutral-700">
              Precio anual (€) <span className="text-neutral-400">opcional</span>
            </label>
            <input
              type="number"
              min={0}
              value={answers.precio_anual ?? ''}
              onChange={(e) => set('precio_anual', e.target.value ? Number(e.target.value) : undefined)}
              placeholder="Con descuento"
              className="mt-1 block w-full rounded-lg border border-neutral-300 px-4 py-3 text-base"
            />
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-neutral-700">Precio final (€)</label>
            <input
              type="number"
              min={0}
              value={answers.precio_final ?? ''}
              onChange={(e) => set('precio_final', Number(e.target.value))}
              className="mt-1 block w-full rounded-lg border border-neutral-300 px-4 py-3 text-base"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-neutral-700">
              Early bird (€) <span className="text-neutral-400">opcional</span>
            </label>
            <input
              type="number"
              min={0}
              value={answers.precio_early_bird ?? ''}
              onChange={(e) => set('precio_early_bird', e.target.value ? Number(e.target.value) : undefined)}
              className="mt-1 block w-full rounded-lg border border-neutral-300 px-4 py-3 text-base"
            />
          </div>
        </div>
      )}
    </div>
  )
}

function ADNBlock({
  answers,
  set,
}: {
  answers: Answers
  set: <K extends keyof LanzadorAnswers>(key: K, value: LanzadorAnswers[K]) => void
}) {
  const [valorInput, setValorInput] = useState('')
  const valores = answers.valores ?? []

  function addValor() {
    const v = valorInput.trim()
    if (v && !valores.includes(v) && valores.length < 5) {
      set('valores', [...valores, v])
      setValorInput('')
    }
  }

  function removeValor(v: string) {
    set('valores', valores.filter((x) => x !== v))
  }

  return (
    <div className="space-y-5">
      <div className="rounded-sm border-l-[3px] border-garnet bg-garnet-faint p-3 text-[12px] text-garnet-deep">
        🌳 <strong>El ADN es la raíz invisible de tu marca.</strong> Tres campos esenciales del Brand
        Book Salvaje. Si no los tienes claros aún, déjalos en blanco — la IA los inferirá.
      </div>

      <Field
        label="Propósito · ¿Por qué existes?"
        placeholder="¿Qué dolor del pasado o injusticia te llevó a crear esto? ¿Qué quieres cambiar en el mundo?"
        value={answers.proposito ?? ''}
        onChange={(v) => set('proposito', v)}
        rows={4}
        preguntaIA="¿Qué dolor del pasado o injusticia te llevó a crear esta marca? ¿Qué quieres cambiar en el mundo?"
        helperIA="El propósito casi siempre nace de una herida, vacío u obsesión personal"
        contextoExtraIA={`Marca: ${answers.nombre_proyecto ?? ''}`}
      />

      <div>
        <label className="block text-sm font-medium text-neutral-700">
          Valores no negociables (3-5)
        </label>
        <p className="mt-0.5 text-xs text-neutral-500">
          Los principios que vives a diario y guían tus decisiones.
        </p>
        <div className="mt-2 flex gap-2">
          <input
            type="text"
            value={valorInput}
            onChange={(e) => setValorInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                addValor()
              }
            }}
            placeholder="ej. Honestidad radical"
            className="block flex-1 rounded-md border border-neutral-300 px-3 py-2 text-[13px]"
          />
          <button
            type="button"
            onClick={addValor}
            disabled={!valorInput.trim() || valores.length >= 5}
            className="rounded-md bg-neutral-100 px-3 py-2 text-[13px] font-bold text-neutral-700 hover:bg-neutral-200 disabled:opacity-40"
          >
            + Añadir
          </button>
        </div>
        {valores.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {valores.map((v) => (
              <span
                key={v}
                className="inline-flex items-center gap-1.5 rounded-full bg-garnet-faint px-3 py-1 text-[12px] font-bold text-garnet"
              >
                {v}
                <button
                  type="button"
                  onClick={() => removeValor(v)}
                  className="text-garnet/50 hover:text-garnet"
                >
                  ✕
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <Field
        label="Enemigo común"
        placeholder="¿Contra qué/quién lucha tu marca?"
        value={answers.enemigo_comun ?? ''}
        onChange={(v) => set('enemigo_comun', v)}
        rows={3}
        preguntaIA="¿Contra qué patrón, sistema o creencia lucha tu marca? Ejemplo: 'el eterno postponer el sueño digital', 'los gurús que venden humo'."
        helperIA="Tu marca se afila contra una creencia o injusticia concreta"
        contextoExtraIA={`Marca: ${answers.nombre_proyecto ?? ''}`}
      />

      <Field
        label="Factor X · ¿Qué te hace única/o?"
        placeholder="Lo que nadie más en tu nicho dice o hace como tú"
        value={answers.factor_x ?? ''}
        onChange={(v) => set('factor_x', v)}
        rows={3}
        preguntaIA="¿Qué haces, dices o crees que nadie más en tu nicho hace de la misma forma?"
        helperIA="Tu Factor X es lo que la IA usará para diferenciarte de la competencia"
        contextoExtraIA={`Marca: ${answers.nombre_proyecto ?? ''}`}
      />
    </div>
  )
}

function BrandingBlock({
  answers,
  set,
}: {
  answers: Answers
  set: <K extends keyof LanzadorAnswers>(key: K, value: LanzadorAnswers[K]) => void
}) {
  const [paletteStep, setPaletteStep] = useState<'primario' | 'secundario'>('primario')
  const primario = answers.color_primario ?? '#8B1A2B'
  const secundario = answers.color_secundario ?? '#F7E8EA'
  const tipografia = answers.tipografia ?? 'Lato'

  function applyColor(hex: string) {
    if (paletteStep === 'primario') {
      set('color_primario', hex)
    } else {
      set('color_secundario', hex)
    }
  }

  return (
    <div className="space-y-6">
      {/* Tabs primario / secundario + ColorPicker */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <label className="text-sm font-medium text-neutral-700">Colores de marca</label>
          <div className="flex gap-2">
            {(['primario', 'secundario'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setPaletteStep(k)}
                className={`flex items-center gap-1.5 rounded-full px-3 py-0.5 text-[11px] font-bold transition-all ${
                  paletteStep === k ? 'bg-garnet text-white' : 'bg-neutral-100 text-neutral-500'
                }`}
              >
                <span
                  className="h-3 w-3 rounded-full border border-white/20"
                  style={{ background: k === 'primario' ? primario : secundario }}
                />
                {k === 'primario' ? 'Primario' : 'Secundario'}
              </button>
            ))}
          </div>
        </div>

        <ColorPicker
          value={paletteStep === 'primario' ? primario : secundario}
          onChange={applyColor}
          presets={coloresMarca}
        />
      </div>

      {/* Font picker estilo Canva */}
      <div>
        <label className="block text-sm font-medium text-neutral-700">Tipografía</label>
        <p className="mt-0.5 text-xs text-neutral-500">
          Se aplicará en tu landing, emails y slides del evento.
        </p>
        <div className="mt-2">
          <FontPicker value={tipografia} onChange={(f) => set('tipografia', f)} />
        </div>
      </div>

      {/* Preview en vivo */}
      <div>
        <label className="text-sm font-medium text-neutral-700">Vista previa</label>
        <div
          className="mt-2 overflow-hidden rounded-lg border-2 border-neutral-200"
          style={{ fontFamily: `'${tipografia}', sans-serif` }}
        >
          <div className="px-6 py-8 text-center" style={{ background: primario, color: 'white' }}>
            <div className="text-[11px] uppercase tracking-wider opacity-70">
              · {answers.event_name ? 'Landing del evento' : 'Mini preview'} ·
            </div>
            <div className="mt-2 text-2xl font-bold">
              {answers.event_name || answers.nombre_proyecto || 'Tu Evento'}
            </div>
            <button
              className="mt-4 rounded-md px-6 py-2 text-sm font-bold"
              style={{ background: secundario, color: primario }}
            >
              Reserva tu plaza
            </button>
          </div>
          <div className="bg-white px-6 py-4 text-[12px] text-neutral-700">
            Así se verá el <strong>hero</strong> de tu landing, los <strong>emails</strong> y las{' '}
            <strong>slides del evento</strong>.
          </div>
        </div>
      </div>

      {/* Slot fotos próximamente */}
      <div className="rounded-sm border-2 border-dashed border-neutral-200 bg-neutral-50 p-4">
        <div className="mb-1.5 text-[10px] font-bold uppercase tracking-upper text-garnet">
          ✦ Próximamente · Retratos con IA
        </div>
        <p className="text-[12.5px] text-neutral-600">
          Subirás 3 fotos tuyas (primer plano, medio plano y cuerpo entero). La IA generará 3
          versiones de cada una en sintonía con tu marca.
        </p>
      </div>
    </div>
  )
}

// ─── Inputs reutilizables ───

function Field({
  label,
  placeholder,
  value,
  onChange,
  rows = 3,
  preguntaIA,
  helperIA,
  contextoExtraIA,
}: {
  label: string
  placeholder: string
  value: string
  onChange: (v: string) => void
  rows?: number
  preguntaIA?: string
  helperIA?: string
  contextoExtraIA?: string
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-neutral-700">{label}</label>
      <textarea
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="mt-1 block w-full resize-none rounded-lg border border-neutral-300 px-4 py-3 text-base shadow-sm focus:border-garnet focus:outline-none focus:ring-1 focus:ring-garnet"
      />
      {preguntaIA && (
        <ImproveWithAI
          pregunta={preguntaIA}
          helper={helperIA}
          value={value}
          onApply={onChange}
          contextoExtra={contextoExtraIA}
        />
      )}
    </div>
  )
}

function FieldPills({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: string[]
  value: string
  onChange: (v: string) => void
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-neutral-700">{label}</label>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            onClick={() => onChange(o)}
            className={`rounded-full border-2 px-4 py-1.5 text-sm transition-all ${
              value === o
                ? 'border-garnet bg-garnet text-white'
                : 'border-neutral-200 text-neutral-700 hover:border-garnet-border'
            }`}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  )
}
