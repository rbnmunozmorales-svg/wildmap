import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { CaptacionClient } from '@/features/captacion/components/CaptacionClient'
import { loadOrGenerateCaptacion } from '@/features/captacion/services/captacionService'

/**
 * /mi-lanzamiento/captacion — Estrategia de captación
 *
 * V2 (2026-05-08): pre-carga server-side. Si el lanzamiento no tiene
 * captacion guardada, la genera al montar la página (3 servicios IA en
 * paralelo) y la persiste en launches.selected_proposal.captacion. La
 * UI siempre llega con datos — no muestra estado vacío con botón
 * "Generar". El botón "Regenerar" sigue disponible por bloque.
 */
export const dynamic = 'force-dynamic'
// Captación puede llegar a tardar 15-25s en su PRIMER render (3 AI
// calls en paralelo). En cargas siguientes lee de DB y es instantáneo.
export const maxDuration = 60

export default async function CaptacionPage() {
  const launch = await getActiveLaunchServer()
  if (!launch) redirect('/onboarding')

  const supabase = await createClient()

  const { data: product } = await supabase
    .from('products')
    .select('para_quien, resultado_prometido, nombre')
    .eq('launch_id', launch.id)
    .maybeSingle()

  const { data: launchFull } = await supabase
    .from('launches')
    .select('selected_proposal')
    .eq('id', launch.id)
    .maybeSingle()

  const selectedProposal = launchFull?.selected_proposal as
    | { elegida?: { titulo?: string; nicho?: string } }
    | null
  const nicho =
    selectedProposal?.elegida?.titulo ??
    selectedProposal?.elegida?.nicho ??
    product?.nombre ??
    ''

  const avatar = product?.para_quien ?? ''
  const resultadoPrometido = product?.resultado_prometido ?? ''
  const nombreEvento = launch.event_name ?? launch.name

  if (!avatar || !resultadoPrometido) {
    return (
      <div className="mx-auto max-w-2xl py-12 text-center">
        <h1 className="font-display text-2xl font-bold text-garnet-deep">
          Configura primero tu avatar y oferta
        </h1>
        <p className="mt-3 text-[13px] leading-[1.6] text-neutral-600">
          Para generar tu estrategia de captación necesitamos saber a quién
          va dirigida y qué resultado promete tu producto. Ve a{' '}
          <strong>Mi Lanzamiento → Oferta</strong> y completa los campos
          "Para quién es" y "Resultado prometido".
        </p>
        <a
          href="/mi-lanzamiento/oferta"
          className="mt-5 inline-block rounded-full bg-garnet-deep px-5 py-2.5 text-[13px] font-bold text-cream"
        >
          Ir a Oferta →
        </a>
      </div>
    )
  }

  // Pre-genera o carga (cache) la captación. En primera visita esto
  // bloquea ~15-25s. En visitas siguientes es instantáneo (lee de DB).
  const { content, error } = await loadOrGenerateCaptacion(launch.id, {
    avatar,
    resultadoPrometido,
    nombreEvento,
    nicho,
  })

  return (
    <CaptacionClient
      launchId={launch.id}
      avatar={avatar}
      resultadoPrometido={resultadoPrometido}
      nombreEvento={nombreEvento}
      nicho={nicho}
      initialContent={content}
      initialError={error ?? null}
    />
  )
}
