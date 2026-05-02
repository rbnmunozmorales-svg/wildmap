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
      className="relative min-h-screen"
      style={{
        backgroundColor: '#F0EBE1',
        fontFamily: "'Inter', system-ui, sans-serif",
      }}
    >
      {/* Plan pill — fijado arriba a la derecha, fuera del flujo del título
          para que el H1 pueda ocupar el ancho completo de la página */}
      <span
        className="absolute right-6 top-6 rounded-full sm:right-10 sm:top-8"
        style={{
          backgroundColor: 'rgba(107,26,26,0.08)',
          color: '#6B1A1A',
          fontFamily: "'Inter', system-ui, sans-serif",
          fontSize: '11px',
          fontWeight: 700,
          letterSpacing: '0.02em',
          padding: '6px 12px',
          zIndex: 5,
        }}
      >
        {planPill}
      </span>

      {/* Cabecera de PÁGINA — banner editorial al ancho completo,
          claramente diferenciada de la pregunta del Ikigai (que vive
          dentro del IkigaiForm con max-w-3xl). */}
      <header className="px-6 pt-16 pb-10 text-center sm:px-10 sm:pt-24 sm:pb-14">
        <div className="mx-auto max-w-5xl">
          <p
            style={{
              fontFamily: "'Inter', system-ui, sans-serif",
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
              color: '#6B1A1A',
              opacity: 0.8,
            }}
          >
            Soñador · Tu punto de partida
          </p>
          <h1
            className="mt-4"
            style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              fontWeight: 700,
              color: '#6B1A1A',
              // Más grande que la pregunta para que se lea como "el
              // título de la pantalla". Y mezclamos Playfair + Caveat
              // (script en una palabra) para diferenciar tipográficamente
              // de las preguntas del Ikigai (Playfair puro semibold).
              fontSize: 'clamp(2.2rem, 5.4vw, 4rem)',
              lineHeight: 1.05,
              letterSpacing: '-0.015em',
            }}
          >
            Todo gran negocio{' '}
            <span
              style={{
                fontFamily: "'Caveat', 'Pacifico', cursive",
                fontWeight: 600,
                fontStyle: 'italic',
                fontSize: '1.32em',
                color: '#6B1A1A',
              }}
            >
              nació
            </span>{' '}
            de una respuesta honesta.
          </h1>
          <p
            className="mx-auto mt-5 max-w-xl"
            style={{
              fontFamily: "'Inter', system-ui, sans-serif",
              fontWeight: 400,
              color: '#6E6258',
              fontSize: '14px',
              lineHeight: 1.6,
            }}
          >
            Responde desde el corazón. Lo que escribas aquí es la semilla de
            todo lo que viene.
          </p>
        </div>
      </header>

      {/* Línea sutil que separa visualmente el banner de la página
          del contenido del Ikigai. */}
      <div
        aria-hidden
        className="mx-auto h-px w-full max-w-3xl"
        style={{
          backgroundColor: 'rgba(107,26,26,0.12)',
        }}
      />

      <main className="mx-auto flex max-w-5xl items-start justify-center px-6 pb-16">
        <IkigaiForm />
      </main>
    </div>
  )
}
