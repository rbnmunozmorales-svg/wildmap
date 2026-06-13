'use client'

import { InfoTooltip } from '@/shared/components/InfoTooltip'

interface Props {
  value: {
    event_name: string
    event_promise: string
    event_date: string | null
    event_time: string | null
    event_duration_days: number
    event_modality: 'presencial' | 'online' | 'hibrido'
    event_seats: number | null
    cart_open_days: number
    price_final: number | null
    price_early_bird: number | null
  }
  onChange: (next: Props['value']) => void
}

const MODALITY_OPTIONS = [
  { key: 'presencial', label: 'Presencial', icon: '🏛️' },
  { key: 'online', label: 'Online', icon: '💻' },
  { key: 'hibrido', label: 'Híbrido', icon: '🔀' },
] as const

const CART_OPTIONS = [3, 5, 7] as const

export function EventoBlock({ value, onChange }: Props) {
  function set<K extends keyof Props['value']>(key: K, val: Props['value'][K]) {
    onChange({ ...value, [key]: val })
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <h3 className="font-display text-xl font-bold text-neutral-900">
          Información del evento
        </h3>
        <InfoTooltip>
          Tu evento gratuito de captación. La fecha condiciona la
          programación de toda la maquinaria (emails, slides, cierre
          de carrito).
        </InfoTooltip>
      </div>

      <Field label="Nombre del evento *">
        <input
          type="text"
          required
          value={value.event_name}
          onChange={(e) => set('event_name', e.target.value)}
          placeholder="Ej. Reto: De cero a tu primer cliente en 7 días"
          className="block w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm shadow-sm focus:border-garnet focus:outline-none focus:ring-1 focus:ring-garnet"
        />
      </Field>

      <Field
        label="Promesa del evento *"
        hint="¿A quién ayudas, qué resultado consigue al asistir, en cuánto tiempo y cuál es la mayor objeción? La IA reescribirá tu frase con la estructura óptima."
      >
        <textarea
          required
          rows={3}
          value={value.event_promise}
          onChange={(e) => set('event_promise', e.target.value)}
          placeholder="Ej. Coaches sin clientes salen del evento con una oferta validada en 3 días aunque aún no sepan a quién venderle."
          className="block w-full resize-none rounded-lg border border-neutral-300 px-3 py-2 text-sm shadow-sm focus:border-garnet focus:outline-none focus:ring-1 focus:ring-garnet"
        />
      </Field>

      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Fecha del evento">
          <input
            type="date"
            value={value.event_date ?? ''}
            onChange={(e) => set('event_date', e.target.value || null)}
            className="block w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm shadow-sm focus:border-garnet focus:outline-none focus:ring-1 focus:ring-garnet"
          />
        </Field>
        <Field label="Hora">
          <input
            type="time"
            value={value.event_time ?? ''}
            onChange={(e) => set('event_time', e.target.value || null)}
            className="block w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm shadow-sm focus:border-garnet focus:outline-none focus:ring-1 focus:ring-garnet"
          />
        </Field>
      </div>

      <Field
        label="Duración del evento *"
        hint="Cuántos días dura el evento en directo. Cada duración tiene una estructura psicológica adaptada (oportunidad → posibilidad → oferta)."
      >
        <div className="space-y-2">
          {[
            { d: 1, sub: 'Comprimido en una sesión' },
            { d: 2, sub: 'Día 1: Oportunidad + Posibilidad · Día 2: Oferta' },
            { d: 3, sub: 'Día 1: Oportunidad · Día 2: Posibilidad · Día 3: Oferta' },
          ].map((opt) => (
            <button
              key={opt.d}
              type="button"
              onClick={() => set('event_duration_days', opt.d)}
              className={`block w-full rounded-lg border p-3 text-left transition ${
                value.event_duration_days === opt.d
                  ? 'border-garnet bg-garnet-faint'
                  : 'border-neutral-200 bg-white hover:border-garnet/40'
              }`}
            >
              <div
                className={`text-sm font-bold ${
                  value.event_duration_days === opt.d
                    ? 'text-garnet'
                    : 'text-neutral-900'
                }`}
              >
                {opt.d} día{opt.d > 1 ? 's' : ''}
              </div>
              <div className="mt-0.5 text-xs text-neutral-500">{opt.sub}</div>
            </button>
          ))}
        </div>
      </Field>

      <Field label="Formato *">
        <div className="flex flex-wrap gap-2">
          {MODALITY_OPTIONS.map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => set('event_modality', m.key)}
              className={`flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-bold transition ${
                value.event_modality === m.key
                  ? 'border-garnet bg-garnet-faint text-garnet'
                  : 'border-neutral-200 bg-white text-neutral-700 hover:border-garnet/40'
              }`}
            >
              <span>{m.icon}</span>
              <span>{m.label}</span>
            </button>
          ))}
        </div>
      </Field>

      <Field label="Días con el carrito abierto *" hint="Recomendado: 5 días. Demasiado largo enfría, demasiado corto no convierte.">
        <div className="flex flex-wrap gap-2">
          {CART_OPTIONS.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => set('cart_open_days', d)}
              className={`rounded-lg border px-4 py-2 text-sm font-bold transition ${
                value.cart_open_days === d
                  ? 'border-garnet bg-garnet-faint text-garnet'
                  : 'border-neutral-200 bg-white text-neutral-700 hover:border-garnet/40'
              }`}
            >
              {d} días
            </button>
          ))}
        </div>
      </Field>

      <div className="grid gap-4 md:grid-cols-3">
        <Field label="Precio de venta (€)">
          <input
            type="number"
            min={0}
            step={1}
            value={value.price_final ?? ''}
            onChange={(e) => {
              const n = e.target.value === '' ? null : Number(e.target.value)
              set('price_final', n)
            }}
            placeholder="497"
            className="block w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm shadow-sm focus:border-garnet focus:outline-none focus:ring-1 focus:ring-garnet"
          />
        </Field>
        <Field label="Early bird (€)" hint="Opcional">
          <input
            type="number"
            min={0}
            step={1}
            value={value.price_early_bird ?? ''}
            onChange={(e) => {
              const n = e.target.value === '' ? null : Number(e.target.value)
              set('price_early_bird', n)
            }}
            placeholder="397"
            className="block w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm shadow-sm focus:border-garnet focus:outline-none focus:ring-1 focus:ring-garnet"
          />
        </Field>
        <Field label="Plazas disponibles" hint="Opcional">
          <input
            type="number"
            min={1}
            step={1}
            value={value.event_seats ?? ''}
            onChange={(e) => {
              const n = e.target.value === '' ? null : Number(e.target.value)
              set('event_seats', n)
            }}
            placeholder="50"
            className="block w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm shadow-sm focus:border-garnet focus:outline-none focus:ring-1 focus:ring-garnet"
          />
        </Field>
      </div>
    </div>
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
      <div className="mb-1 flex items-center gap-1.5">
        <span className="text-xs font-bold uppercase tracking-wider text-neutral-700">
          {label}
        </span>
        {hint && <InfoTooltip>{hint}</InfoTooltip>}
      </div>
      {children}
    </label>
  )
}
