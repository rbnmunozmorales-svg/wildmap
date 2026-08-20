import { redirect } from 'next/navigation'
import { getCurrentSubscription } from '@/features/billing/services/polarService'
import { SubscriptionPanel } from '@/features/billing/components/SubscriptionPanel'
import { PLAN_PRICES } from '@/features/billing/config'

export default async function SubscripcionPage() {
  const { profile, planLabel } = await getCurrentSubscription()
  if (!profile) redirect('/login')

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-6">
        <h1 className="text-[22px] font-bold text-salvaje-deep">Suscripción</h1>
        <p className="mt-1.5 text-[13px] leading-[1.6] text-neutral-500">
          Gestiona tu plan, método de pago y facturación.
        </p>
      </header>

      <SubscriptionPanel
        profile={profile}
        planLabel={planLabel}
        priceLabel={PLAN_PRICES[profile.plan].label}
      />
    </div>
  )
}
