'use client'

import { useState } from 'react'
import type { CancelReason } from '@/types/database'

const SALVAJE_DEEP = '#244B4B'
const SALVAJE_BORDER = '#2F6262'
const SUBTITLE_GRAY = '#6E6258'
const fontSerif = "'Playfair Display', Georgia, serif"

interface Props {
  onCancel: () => void
  onSubmit: (reason: CancelReason, feedback?: string) => void
  pending: boolean
}

const REASONS: { value: CancelReason; label: string; subtitle: string }[] = [
  {
    value: 'precio',
    label: 'Es demasiado caro',
    subtitle: 'El precio no me cuadra ahora mismo',
  },
  {
    value: 'funcionalidad',
    label: 'Me falta alguna funcionalidad',
    subtitle: 'Necesito algo que Emprendimiento Salvaje no hace',
  },
  {
    value: 'poco_uso',
    label: 'No lo estoy usando lo suficiente',
    subtitle: 'No le saco partido para lo que pago',
  },
  {
    value: 'competidor',
    label: 'Voy a usar otra herramienta',
    subtitle: 'Encontré algo que me encaja mejor',
  },
  {
    value: 'otro',
    label: 'Otro motivo',
    subtitle: 'Te lo cuento en el comentario',
  },
]

export function CancelDialog({ onCancel, onSubmit, pending }: Props) {
  const [reason, setReason] = useState<CancelReason | null>(null)
  const [feedback, setFeedback] = useState('')

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!reason) return
    onSubmit(reason, feedback.trim() || undefined)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(42, 31, 27, 0.55)' }}
      onClick={onCancel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg overflow-hidden"
        style={{
          backgroundColor: '#FFFFFF',
          border: `1.5px solid ${SALVAJE_BORDER}`,
          borderRadius: '16px',
        }}
      >
        <form onSubmit={handleSubmit}>
          <div className="p-6">
            <h2
              style={{
                fontFamily: fontSerif,
                fontWeight: 700,
                color: SALVAJE_DEEP,
                fontSize: '22px',
                lineHeight: 1.2,
              }}
            >
              Antes de irte, ¿nos cuentas el motivo?
            </h2>
            <p
              className="mt-1.5"
              style={{
                fontSize: '13px',
                color: SUBTITLE_GRAY,
                lineHeight: 1.55,
              }}
            >
              Tu feedback nos ayuda a mejorar. Mantienes acceso completo hasta
              el final del periodo ya pagado.
            </p>

            <div className="mt-5 space-y-2">
              {REASONS.map((r) => (
                <label
                  key={r.value}
                  className="flex cursor-pointer items-start gap-3 rounded-lg p-3 transition-colors"
                  style={{
                    border:
                      reason === r.value
                        ? `1.5px solid ${SALVAJE_DEEP}`
                        : '1.5px solid #E8DFCB',
                    backgroundColor:
                      reason === r.value ? '#FAF5EB' : '#FFFFFF',
                  }}
                >
                  <input
                    type="radio"
                    name="reason"
                    value={r.value}
                    checked={reason === r.value}
                    onChange={() => setReason(r.value)}
                    className="mt-0.5 accent-[#244B4B]"
                  />
                  <div>
                    <div
                      style={{
                        fontSize: '14px',
                        fontWeight: 600,
                        color: SALVAJE_DEEP,
                      }}
                    >
                      {r.label}
                    </div>
                    <div
                      style={{
                        fontSize: '12px',
                        color: SUBTITLE_GRAY,
                        marginTop: '2px',
                      }}
                    >
                      {r.subtitle}
                    </div>
                  </div>
                </label>
              ))}
            </div>

            <div className="mt-4">
              <label
                className="block"
                style={{
                  fontSize: '12px',
                  fontWeight: 600,
                  color: SALVAJE_DEEP,
                  marginBottom: '6px',
                }}
              >
                Comentario (opcional)
              </label>
              <textarea
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                rows={3}
                maxLength={500}
                placeholder="¿Algo concreto que mejorar? Lo leemos todos."
                className="w-full rounded-lg px-3 py-2 text-[13px] focus:outline-none focus:ring-2"
                style={{
                  border: '1.5px solid #E8DFCB',
                }}
              />
            </div>
          </div>

          <div
            className="flex items-center justify-end gap-3 px-6 py-4"
            style={{
              backgroundColor: '#FAF5EB',
              borderTop: '1px solid #E8DFCB',
            }}
          >
            <button
              type="button"
              onClick={onCancel}
              disabled={pending}
              className="rounded-full px-4 py-2 text-[13px] font-bold"
              style={{
                backgroundColor: 'transparent',
                color: SUBTITLE_GRAY,
                cursor: pending ? 'wait' : 'pointer',
              }}
            >
              Mantener suscripción
            </button>
            <button
              type="submit"
              disabled={!reason || pending}
              className="rounded-full px-5 py-2 text-[13px] font-bold"
              style={{
                backgroundColor: SALVAJE_DEEP,
                color: '#FFFFFF',
                cursor: pending ? 'wait' : 'pointer',
                opacity: !reason || pending ? 0.6 : 1,
              }}
            >
              {pending ? 'Cancelando…' : 'Confirmar cancelación'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
