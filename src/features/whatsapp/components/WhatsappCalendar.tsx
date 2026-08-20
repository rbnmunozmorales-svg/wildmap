'use client'

import { useEffect, useMemo, useState, useTransition } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  PHASE_BADGE,
  SEND_WINDOW_LABEL,
  type WhatsAppMessage,
  type WhatsAppPhase,
} from '../types'
import { markWhatsappMessageCopied } from '../services/seedWhatsappMessages'
import { SendToGroupButton } from './SendToGroupButton'

interface Props {
  messages: WhatsAppMessage[]
  /** Tipografía/UX hint — el creador puede ver el rango total del calendario. */
  launchName: string
  /** Etiqueta amigable del grupo de WhatsApp conectado. Null si no conectó. */
  groupLabel?: string | null
}

const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
]
const DAY_LABELS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

/** Devuelve YYYY-MM-DD en zona local del navegador. */
function ymdLocal(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function parseYmd(s: string): Date {
  const [y, m, d] = s.split('-').map((p) => parseInt(p, 10))
  return new Date(y, m - 1, d)
}

/**
 * Genera la grid del calendario para `(year, month)`. Devuelve 6 semanas
 * de 7 días (42 celdas) — algunas pertenecen al mes anterior/siguiente
 * para que el grid quede completo, marcadas con `inCurrentMonth: false`.
 *
 * Lunes como primer día (estándar europeo).
 */
function buildMonthGrid(year: number, month: number): Array<{
  date: Date
  ymd: string
  inCurrentMonth: boolean
}> {
  const firstOfMonth = new Date(year, month, 1)
  const dayOfWeek = (firstOfMonth.getDay() + 6) % 7 // L=0 ... D=6
  const start = new Date(firstOfMonth)
  start.setDate(start.getDate() - dayOfWeek)
  const grid = []
  for (let i = 0; i < 42; i++) {
    const d = new Date(start)
    d.setDate(start.getDate() + i)
    grid.push({
      date: d,
      ymd: ymdLocal(d),
      inCurrentMonth: d.getMonth() === month,
    })
  }
  return grid
}

export function WhatsappCalendar({ messages, launchName, groupLabel = null }: Props) {
  // Mes inicial: el del primer mensaje, o el actual.
  const initialMonth = useMemo(() => {
    if (messages.length === 0) return new Date()
    const first = parseYmd(messages[0].scheduled_date)
    return new Date(first.getFullYear(), first.getMonth(), 1)
  }, [messages])

  const [cursor, setCursor] = useState(initialMonth)
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null)
  const [copiedToast, setCopiedToast] = useState<string | null>(null)

  // Index de mensajes por fecha → array (puede haber 1-3 por día)
  const byDate = useMemo(() => {
    const m = new Map<string, WhatsAppMessage[]>()
    for (const msg of messages) {
      const list = m.get(msg.scheduled_date) ?? []
      list.push(msg)
      m.set(msg.scheduled_date, list)
    }
    // Ordenar cada día por send_window (morning < afternoon < evening)
    const order = { morning: 0, afternoon: 1, evening: 2 } as const
    for (const [, list] of m) {
      list.sort((a, b) => order[a.send_window] - order[b.send_window])
    }
    return m
  }, [messages])

  const grid = useMemo(
    () => buildMonthGrid(cursor.getFullYear(), cursor.getMonth()),
    [cursor]
  )

  const selectedMessage = useMemo(
    () => messages.find((m) => m.id === selectedMessageId) ?? null,
    [messages, selectedMessageId]
  )

  function prevMonth() {
    const c = new Date(cursor)
    c.setMonth(c.getMonth() - 1)
    setCursor(c)
  }
  function nextMonth() {
    const c = new Date(cursor)
    c.setMonth(c.getMonth() + 1)
    setCursor(c)
  }

  const today = ymdLocal(new Date())

  return (
    <div className="space-y-5">
      {/* Header con navegación + leyenda */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold text-salvaje-deep">
            Calendario WhatsApp
          </h1>
          <p className="mt-1 text-[13px] text-neutral-500">
            {messages.length} mensajes programados para <strong>{launchName}</strong>.
            Click en una pastilla para ver el mensaje y copiarlo.
          </p>
        </div>
        <PhaseLegend />
      </header>

      {/* Navegación de meses */}
      <div className="flex items-center justify-between rounded-lg border border-neutral-200 bg-white px-4 py-3">
        <button
          type="button"
          onClick={prevMonth}
          className="rounded-md border border-neutral-200 px-3 py-1.5 text-[13px] font-bold text-neutral-700 transition hover:border-salvaje/40 hover:text-salvaje"
        >
          ← Anterior
        </button>
        <div className="text-[16px] font-bold text-neutral-900">
          {MONTH_NAMES[cursor.getMonth()]} {cursor.getFullYear()}
        </div>
        <button
          type="button"
          onClick={nextMonth}
          className="rounded-md border border-neutral-200 px-3 py-1.5 text-[13px] font-bold text-neutral-700 transition hover:border-salvaje/40 hover:text-salvaje"
        >
          Siguiente →
        </button>
      </div>

      {/* Calendario */}
      <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
        {/* Cabecera de días de la semana */}
        <div className="grid grid-cols-7 border-b border-neutral-200 bg-neutral-50">
          {DAY_LABELS.map((d) => (
            <div
              key={d}
              className="px-2 py-2 text-center text-[10px] font-bold uppercase tracking-wider text-neutral-500"
            >
              {d}
            </div>
          ))}
        </div>

        {/* Grid de 6 semanas × 7 días */}
        <div className="grid grid-cols-7">
          {grid.map((cell, i) => {
            const dayMessages = byDate.get(cell.ymd) ?? []
            const isToday = cell.ymd === today
            return (
              <div
                key={i}
                className={`min-h-[88px] border-b border-r border-neutral-100 p-1.5 ${
                  cell.inCurrentMonth ? 'bg-white' : 'bg-neutral-50/40'
                } ${isToday ? 'bg-salvaje-faint/30' : ''}`}
              >
                <div
                  className={`mb-1 text-[11px] font-bold ${
                    cell.inCurrentMonth ? 'text-neutral-700' : 'text-neutral-300'
                  } ${isToday ? '!text-salvaje-deep' : ''}`}
                >
                  {cell.date.getDate()}
                </div>
                <div className="flex flex-col gap-1">
                  {dayMessages.map((msg) => (
                    <DayPill
                      key={msg.id}
                      message={msg}
                      onClick={() => setSelectedMessageId(msg.id)}
                    />
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Drawer del mensaje */}
      <AnimatePresence>
        {selectedMessage && (
          <MessageDrawer
            message={selectedMessage}
            groupLabel={groupLabel}
            onClose={() => setSelectedMessageId(null)}
            onCopied={() => {
              setCopiedToast('¡Copiado!')
              setTimeout(() => setCopiedToast(null), 1800)
            }}
          />
        )}
      </AnimatePresence>

      {/* Toast de copiado */}
      <AnimatePresence>
        {copiedToast && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-status-green px-4 py-2 text-[13px] font-bold text-white shadow-lg"
          >
            ✓ {copiedToast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ─── Subcomponentes ────────────────────────────────────────────────────────

function PhaseLegend() {
  const phases: WhatsAppPhase[] = ['pre_evento', 'evento', 'carrito', 'cierre']
  return (
    <div className="flex flex-wrap items-center gap-3 text-[11px]">
      {phases.map((p) => {
        const meta = PHASE_BADGE[p]
        return (
          <div key={p} className="flex items-center gap-1.5">
            <span className={`h-3 w-3 rounded-full border ${meta.bg} ${meta.border}`} />
            <span className="font-bold text-neutral-700">{meta.label}</span>
          </div>
        )
      })}
    </div>
  )
}

function DayPill({
  message,
  onClick,
}: {
  message: WhatsAppMessage
  onClick: () => void
}) {
  const meta = PHASE_BADGE[message.phase]
  return (
    <button
      type="button"
      onClick={onClick}
      className={`block w-full truncate rounded border px-1.5 py-0.5 text-left text-[10px] font-bold ${meta.bg} ${meta.border} ${meta.text} transition hover:opacity-80`}
      title={`${SEND_WINDOW_LABEL[message.send_window]} — ${message.title}`}
    >
      {message.title}
    </button>
  )
}

function MessageDrawer({
  message,
  groupLabel,
  onClose,
  onCopied,
}: {
  message: WhatsAppMessage
  groupLabel: string | null
  onClose: () => void
  onCopied: () => void
}) {
  const meta = PHASE_BADGE[message.phase]
  const [, startCopy] = useTransition()
  const [copying, setCopying] = useState(false)

  // Cierra con Esc
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  function handleCopy() {
    setCopying(true)
    void navigator.clipboard.writeText(message.body).then(
      () => {
        onCopied()
        startCopy(async () => {
          await markWhatsappMessageCopied(message.id)
        })
        setCopying(false)
      },
      () => {
        setCopying(false)
        // fallback sin clipboard API: seleccionar el textarea
      }
    )
  }

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-40 bg-black/30"
        onClick={onClose}
      />
      <motion.aside
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 240 }}
        className="fixed right-0 top-0 z-50 flex h-screen w-full max-w-md flex-col overflow-y-auto bg-white shadow-2xl"
      >
        <header className="border-b border-neutral-200 px-5 pb-4 pt-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span
                className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${meta.bg} ${meta.border} ${meta.text}`}
              >
                {meta.label}
              </span>
              <h2 className="mt-2 font-display text-[18px] font-bold text-neutral-900">
                {message.title}
              </h2>
              <p className="mt-1 text-[12px] text-neutral-500">
                {formatHumanDate(message.scheduled_date)} ·{' '}
                {SEND_WINDOW_LABEL[message.send_window]}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
              aria-label="Cerrar"
            >
              ✕
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {/* TEXTO — primer mensaje que va al grupo */}
          <div className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-salvaje-mid">
            1 · Texto
          </div>
          <div className="mt-1.5 rounded-xl border border-neutral-200 bg-neutral-50 p-4 font-mono text-[13.5px] leading-[1.6] text-neutral-900 whitespace-pre-wrap">
            {message.body}
          </div>
          <div className="mt-2.5">
            <SendToGroupButton
              text={message.body}
              groupLabel={groupLabel}
            />
          </div>

          {/* ENCUESTA — segundo mensaje (poll separado en WhatsApp) */}
          {message.poll_question && message.poll_options && message.poll_options.length > 0 && (
            <div className="mt-6">
              <div className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-salvaje-mid">
                2 · Encuesta (poll de WhatsApp)
              </div>
              <div className="mt-1.5 rounded-xl border border-neutral-200 bg-white p-4">
                <p className="font-mono text-[13.5px] font-bold leading-[1.55] text-neutral-900">
                  {message.poll_question}
                </p>
                <ul className="mt-3 space-y-1.5">
                  {message.poll_options.map((opt, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 rounded-md border border-neutral-200 bg-neutral-50 px-3 py-2 text-[13px] text-neutral-800"
                    >
                      <span className="mt-px text-[11px] font-bold text-salvaje-deep">
                        {String.fromCharCode(65 + i)}.
                      </span>
                      <span>{opt}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-[11px] text-neutral-500">
                  Crea una encuesta en WhatsApp con esta pregunta y opciones. La numeración la pone WhatsApp solo.
                </p>
              </div>
            </div>
          )}

          <p className="mt-4 text-[11px] text-neutral-500">
            Va a un GRUPO o COMUNIDAD. Sin nombres personales — habla al grupo.
          </p>
        </div>

        <footer className="border-t border-neutral-200 bg-white px-5 py-4">
          <button
            type="button"
            onClick={handleCopy}
            disabled={copying}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-salvaje-deep px-4 py-3 text-[14px] font-bold text-cream shadow-md transition hover:bg-salvaje-mid disabled:opacity-50"
          >
            <span>📋</span>
            <span>{copying ? 'Copiando…' : 'Copiar solo el texto'}</span>
          </button>
          {message.copied_at && (
            <p className="mt-2 text-center text-[11px] text-neutral-400">
              Copiado por última vez: {formatHumanDateTime(message.copied_at)}
            </p>
          )}
        </footer>
      </motion.aside>
    </>
  )
}

function formatHumanDate(ymd: string): string {
  const d = parseYmd(ymd)
  return d.toLocaleDateString('es-ES', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
  })
}

function formatHumanDateTime(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleString('es-ES', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}
