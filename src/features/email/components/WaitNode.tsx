'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { updateNode } from '../services/emailFlow'
import type { EmailNode } from '../types'

interface Props {
  node: EmailNode
  /** Fecha base del evento (para mostrar la fecha real calculada). */
  eventDate: string | null
  /** Permite eliminar el wait (y sus controles). */
  onDelete?: () => void
}

/**
 * Nodo de espera. Blanco, borde gris, icono de reloj. Muestra:
 *   "Lunes 5 mayo · 10:00h — 3 días antes del evento"
 * Click → expande a editor inline (3 inputs: day_offset, hour, minute).
 */
export function WaitNode({ node, eventDate, onDelete }: Props) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()
  const [dayOffset, setDayOffset] = useState(node.day_offset ?? 0)
  const [hour, setHour] = useState(node.hour ?? 10)
  const [minute, setMinute] = useState(node.minute ?? 0)

  const computedLabel = formatWaitLabel(node, eventDate)

  function save() {
    startTransition(async () => {
      const res = await updateNode({
        id: node.id,
        day_offset: dayOffset,
        hour,
        minute,
      })
      if (res.success) {
        setOpen(false)
        router.refresh()
      }
    })
  }

  return (
    <div
      onClick={() => !open && setOpen(true)}
      className={`mx-auto w-full max-w-md rounded-[12px] border bg-cream transition-colors ${
        open
          ? 'border-salvaje-deep shadow-[0_4px_16px_rgba(36, 75, 75,0.08)]'
          : 'cursor-pointer border-neutral-200 hover:border-salvaje-mid'
      }`}
    >
      <div className="flex items-center gap-3 px-4 py-3">
        <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-sand text-[14px]">
          ⏱
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-neutral-400">
            Espera
          </p>
          <p className="truncate text-[13px] font-bold text-neutral-900">
            {computedLabel}
          </p>
        </div>
        {onDelete && open && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onDelete()
            }}
            className="rounded-md px-2 py-1 text-[11px] font-bold text-status-red hover:bg-status-red-bg"
            title="Eliminar"
          >
            🗑
          </button>
        )}
      </div>
      {open && (
        <div onClick={(e) => e.stopPropagation()} className="border-t border-neutral-200 bg-off-white px-4 py-3">
          <div className="grid grid-cols-3 gap-2">
            <Field label="Día (rel. al evento)">
              <input
                type="number"
                value={dayOffset}
                onChange={(e) => setDayOffset(Number(e.target.value))}
                className={inputCls}
              />
            </Field>
            <Field label="Hora">
              <input
                type="number"
                min={0}
                max={23}
                value={hour}
                onChange={(e) => setHour(Math.max(0, Math.min(23, Number(e.target.value))))}
                className={inputCls}
              />
            </Field>
            <Field label="Minuto">
              <input
                type="number"
                min={0}
                max={59}
                value={minute}
                onChange={(e) => setMinute(Math.max(0, Math.min(59, Number(e.target.value))))}
                className={inputCls}
              />
            </Field>
          </div>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="flex-1 rounded-md border border-neutral-200 bg-cream px-2 py-1.5 text-[11px] font-bold text-neutral-700 hover:border-salvaje-deep"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={save}
              disabled={isPending}
              className="flex-1 rounded-md bg-salvaje-deep px-2 py-1.5 text-[11px] font-bold text-cream hover:bg-salvaje-mid disabled:opacity-50"
            >
              {isPending ? 'Guardando…' : 'Guardar'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

const inputCls =
  'w-full rounded-md border border-neutral-200 bg-cream px-2 py-1.5 text-[12px] focus:border-salvaje-deep focus:outline-none'

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-0.5 block text-[9.5px] font-bold uppercase tracking-[0.06em] text-neutral-400">
        {label}
      </span>
      {children}
    </label>
  )
}

// ─── Helpers ────────────────────────────────────────────────────────────────

/**
 * Etiqueta del nodo de espera: SIEMPRE fecha absoluta del calendario
 * calculada como event_date + day_offset. Ej. "Lunes 5 mayo · 10:00h".
 *
 * El sistema de envío programa por fecha absoluta — todos los leads del
 * lanzamiento reciben este email el mismo día y a la misma hora,
 * independientemente de cuándo se registraron.
 */
function formatWaitLabel(node: EmailNode, eventDate: string | null): string {
  const time = `${String(node.hour ?? 10).padStart(2, '0')}:${String(node.minute ?? 0).padStart(2, '0')}h`

  if (!eventDate || node.day_offset == null) {
    // Sin fecha del evento → no podemos calcular la absoluta. Mostramos
    // únicamente la hora prevista.
    return `Sin fecha del evento · ${time}`
  }

  const ev = new Date(eventDate)
  ev.setUTCDate(ev.getUTCDate() + (node.day_offset ?? 0))
  ev.setUTCHours(node.hour ?? 10, node.minute ?? 0, 0, 0)
  const friendly = ev.toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
  return `${capitalize(friendly)} · ${time}`
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}
