import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { CaptacionClient } from '@/features/captacion/components/CaptacionClient'

/**
 * /mi-lanzamiento/captacion — Estrategia de captación generada con IA
 * a partir del avatar del lanzamiento activo.
 *
 * 3 bloques:
 *   1) Estrategia de contenido orgánico (5 reels)
 *   2) Estrategia de publicidad de pago (3 anuncios Meta)
 *   3) Calendario de contenido (7 días previos al evento)
 */
export const dynamic = 'force-dynamic'

export default async function CaptacionPage() {
  const launch = await getActiveLaunchServer()
  if (!launch) redirect('/onboarding')

  const supabase = await createClient()

  // Necesitamos avatar y resultado_prometido para personalizar la
  // generación. Vienen del producto activo. El nicho lo intentamos
  // recuperar desde la propuesta elegida (selected_proposal.elegida)
  // del flow Soñador, o caemos al nombre del producto.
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

  return (
    <CaptacionClient
      avatar={avatar}
      resultadoPrometido={resultadoPrometido}
      nombreEvento={nombreEvento}
      nicho={nicho}
    />
  )
}
