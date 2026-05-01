import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getLaunchCapacity } from '@/features/launch/services/launchService'
import { IkigaiForm } from '@/features/onboarding/components'

export default async function NuevoSonadorPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('onboarded_at')
    .eq('id', user.id)
    .single()

  if (!profile?.onboarded_at) redirect('/onboarding')

  const capacity = await getLaunchCapacity()
  if (!capacity.canCreate) redirect('/cuenta?upgrade=1')

  const planPill = `Plan ${capacity.plan.label} · ${capacity.used + 1}/${
    capacity.max === 999 ? '∞' : capacity.max
  }`

  return (
    <div
      className="min-h-screen"
      style={{
        backgroundColor: '#F0EBE1',
        fontFamily: "'Inter', system-ui, sans-serif",
      }}
    >
      {/* Plan pill — esquina superior derecha, meta info no intrusiva */}
      <div className="flex justify-end px-6 pt-6">
        <span
          className="rounded-full"
          style={{
            backgroundColor: 'rgba(107,26,26,0.08)',
            color: '#6B1A1A',
            fontFamily: "'Inter', system-ui, sans-serif",
            fontSize: '11px',
            fontWeight: 700,
            letterSpacing: '0.02em',
            padding: '6px 12px',
          }}
        >
          {planPill}
        </span>
      </div>

      <header className="px-6 pt-6 pb-4 text-center sm:pt-10">
        <div className="mx-auto max-w-3xl">
          <p
            style={{
              fontFamily: "'Inter', system-ui, sans-serif",
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              color: '#6B1A1A',
              opacity: 0.85,
            }}
          >
            Soñador · Tu punto de partida
          </p>
          <h1
            className="mt-3"
            style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              fontWeight: 700,
              color: '#6B1A1A',
              fontSize: 'clamp(1.8rem, 4vw, 2.8rem)',
              lineHeight: 1.15,
              letterSpacing: '-0.01em',
            }}
          >
            Todo gran negocio nació de una respuesta honesta.
          </h1>
          <p
            className="mx-auto mt-4 max-w-xl"
            style={{
              fontFamily: "'Inter', system-ui, sans-serif",
              fontWeight: 400,
              color: '#6E6258',
              fontSize: '14.5px',
              lineHeight: 1.6,
            }}
          >
            Responde desde el corazón. Lo que escribas aquí es la semilla de
            todo lo que viene.
          </p>
        </div>
      </header>

      <main className="mx-auto flex max-w-5xl items-start justify-center px-6 pb-16">
        <IkigaiForm />
      </main>
    </div>
  )
}
