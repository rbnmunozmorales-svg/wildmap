'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  cancelSubscription,
  uncancelSubscription,
  getCustomerPortalUrl,
} from '@/features/billing/services/polarService'
import type { CancelReason, Profile } from '@/types/database'
import { CancelDialog } from './CancelDialog'

const SALVAJE_DEEP = '#244B4B'
const SALVAJE_BORDER = '#2F6262'
const SUBTITLE_GRAY = '#6E6258'
const fontSerif = "'Playfair Display', Georgia, serif"

interface Props {
  profile: Profile
  planLabel: string
  priceLabel: string
}

function formatDate(iso: string | null): string {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  } catch {
    return '—'
  }
}

function statusLabel(profile: Profile): { label: string; tone: 'good' | 'warn' | 'bad' | 'neutral' } {
  if (profile.cancel_at_period_end) {
    return { label: 'Cancelación programada', tone: 'warn' }
  }
  switch (profile.subscription_status) {
    case 'trialing':
      return { label: 'En prueba (30 días gratis)', tone: 'good' }
    case 'active':
      return { label: 'Activa', tone: 'good' }
    case 'past_due':
      return { label: 'Pago pendiente', tone: 'bad' }
    case 'canceled':
      return { label: 'Cancelada', tone: 'bad' }
    case 'unpaid':
      return { label: 'Sin pagar', tone: 'bad' }
    case 'incomplete':
      return { label: 'Incompleta', tone: 'warn' }
    default:
      return { label: 'Sin suscripción activa', tone: 'neutral' }
  }
}

export function SubscriptionPanel({ profile, planLabel, priceLabel }: Props) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [showCancel, setShowCancel] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const hasSubscription = !!profile.polar_subscription_id
  const status = statusLabel(profile)

  const toneColors = {
    good: '#1E7A3B',
    warn: '#A65D00',
    bad: '#244B4B',
    neutral: SUBTITLE_GRAY,
  }

  function handleCancelSubmit(reason: CancelReason, feedback?: string) {
    startTransition(async () => {
      setError(null)
      const r = await cancelSubscription(reason, feedback)
      if (!r.success) {
        setError(r.error ?? 'Error cancelando')
        return
      }
      setShowCancel(false)
      router.refresh()
    })
  }

  function handleUncancel() {
    startTransition(async () => {
      setError(null)
      const r = await uncancelSubscription()
      if (!r.success) {
        setError(r.error ?? 'Error reactivando')
        return
      }
      router.refresh()
    })
  }

  function handleOpenPortal() {
    startTransition(async () => {
      setError(null)
      const r = await getCustomerPortalUrl()
      if (!r.success || !r.url) {
        setError(r.error ?? 'No se pudo abrir el portal')
        return
      }
      window.location.href = r.url
    })
  }

  return (
    <div className="space-y-4">
      {/* Estado actual */}
      <section
        style={{
          border: `1.5px solid ${SALVAJE_BORDER}`,
          borderRadius: '16px',
          backgroundColor: '#FFFFFF',
          padding: '24px',
        }}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div
              style={{
                fontFamily: fontSerif,
                fontSize: '14px',
                color: SUBTITLE_GRAY,
                marginBottom: '4px',
              }}
            >
              Plan actual
            </div>
            <div
              style={{
                fontFamily: fontSerif,
                fontWeight: 700,
                color: SALVAJE_DEEP,
                fontSize: '24px',
                lineHeight: 1.2,
              }}
            >
              {planLabel}
            </div>
            <div className="mt-1 text-[13px] text-neutral-600">
              {priceLabel}
            </div>
          </div>

          <div
            className="rounded-full px-3 py-1 text-[12px] font-medium"
            style={{
              backgroundColor: '#FAF5EB',
              color: toneColors[status.tone],
              border: `1px solid ${toneColors[status.tone]}`,
            }}
          >
            {status.label}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {profile.trial_ends_at && profile.subscription_status === 'trialing' && (
            <DataRow
              label="Fin del periodo gratis"
              value={formatDate(profile.trial_ends_at)}
            />
          )}
          {profile.current_period_end && (
            <DataRow
              label={
                profile.cancel_at_period_end
                  ? 'Acceso hasta'
                  : 'Próximo cobro'
              }
              value={formatDate(profile.current_period_end)}
            />
          )}
        </div>

        {profile.cancel_at_period_end && (
          <div
            className="mt-4 rounded-lg p-3 text-[13px]"
            style={{
              backgroundColor: '#FFF6E6',
              border: '1px solid #E8C77A',
              color: '#7A4A00',
            }}
          >
            Tu suscripción se cancelará el {formatDate(profile.current_period_end)}.
            Mantienes acceso completo hasta esa fecha.
          </div>
        )}
      </section>

      {/* Acciones */}
      <section
        style={{
          border: `1.5px solid ${SALVAJE_BORDER}`,
          borderRadius: '16px',
          backgroundColor: '#FFFFFF',
          padding: '24px',
        }}
      >
        <h2
          style={{
            fontFamily: fontSerif,
            fontWeight: 700,
            color: SALVAJE_DEEP,
            fontSize: '17px',
            marginBottom: '14px',
          }}
        >
          Acciones
        </h2>

        <div className="flex flex-wrap gap-3">
          {hasSubscription && (
            <button
              type="button"
              onClick={handleOpenPortal}
              disabled={pending}
              className="rounded-full px-5 py-2.5 text-[13px] font-bold transition-colors"
              style={{
                backgroundColor: SALVAJE_DEEP,
                color: '#FFFFFF',
                cursor: pending ? 'wait' : 'pointer',
                opacity: pending ? 0.6 : 1,
              }}
            >
              {pending ? 'Abriendo…' : 'Gestionar pago y facturas'}
            </button>
          )}

          {hasSubscription && !profile.cancel_at_period_end && (
            <button
              type="button"
              onClick={() => setShowCancel(true)}
              disabled={pending}
              className="rounded-full px-5 py-2.5 text-[13px] font-bold transition-colors"
              style={{
                backgroundColor: 'transparent',
                color: SALVAJE_DEEP,
                border: `1.5px solid ${SALVAJE_BORDER}`,
                cursor: pending ? 'wait' : 'pointer',
              }}
            >
              Darme de baja
            </button>
          )}

          {profile.cancel_at_period_end && (
            <button
              type="button"
              onClick={handleUncancel}
              disabled={pending}
              className="rounded-full px-5 py-2.5 text-[13px] font-bold transition-colors"
              style={{
                backgroundColor: SALVAJE_DEEP,
                color: '#FFFFFF',
                cursor: pending ? 'wait' : 'pointer',
              }}
            >
              {pending ? 'Reactivando…' : 'Reactivar suscripción'}
            </button>
          )}
        </div>

        {error && (
          <p className="mt-3 text-[13px] text-red-700">{error}</p>
        )}
      </section>

      {showCancel && (
        <CancelDialog
          onCancel={() => setShowCancel(false)}
          onSubmit={handleCancelSubmit}
          pending={pending}
        />
      )}
    </div>
  )
}

function DataRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-[#FAF5EB] px-3 py-2">
      <div className="text-[11px] uppercase tracking-wider text-neutral-500">
        {label}
      </div>
      <div className="mt-0.5 text-[14px] font-medium text-neutral-800">
        {value}
      </div>
    </div>
  )
}
