import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { OnboardingFinalizarForm } from '@/features/onboarding/components/OnboardingFinalizarForm'
import type { SlideTemplate } from '@/features/slides/types'

export const dynamic = 'force-dynamic'

interface PageProps {
  params: Promise<{ launchId: string }>
}

export default async function FinalizarPage({ params }: PageProps) {
  const { launchId } = await params

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: launch } = await supabase
    .from('launches')
    .select('*')
    .eq('id', launchId)
    .eq('owner_id', user.id)
    .single()
  if (!launch) redirect('/dashboard')

  const [{ data: product }, { data: brand }] = await Promise.all([
    supabase.from('products').select('*').eq('launch_id', launchId).maybeSingle(),
    supabase.from('brand_identity').select('*').eq('launch_id', launchId).maybeSingle(),
  ])

  const colors = (brand?.colors ?? {}) as { primary?: string; secondary?: string }
  const fonts = (brand?.fonts ?? {}) as { primary?: string }
  const selectedProposal = launch.selected_proposal as
    | { elegida?: { nicho?: string } }
    | null

  return (
    <main className="min-h-screen bg-off-white">
      <div className="border-b border-neutral-100 bg-white">
        <div className="mx-auto max-w-3xl px-6 py-5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-garnet">
            ✦ Finaliza tu lanzamiento · {launch.name}
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-neutral-900 sm:text-3xl">
            Últimos detalles antes de que la IA construya todo
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            7 bloques rápidos. Al finalizar, generamos automáticamente tu oferta, avatar, slides,
            landings, emails y CRM.
          </p>
        </div>
      </div>

      <OnboardingFinalizarForm
        launchId={launchId}
        prefill={{
          product_tipo: product?.tipo as
            | 'formacion_curso'
            | 'masterclass_taller'
            | 'membresia_suscripcion'
            | 'mentoria_consultoria'
            | 'descargable'
            | 'programa_resultados'
            | 'comunidad_privada'
            | undefined,
          product_nombre: product?.nombre ?? launch.name ?? undefined,
          product_resultado_prometido: product?.resultado_prometido ?? undefined,
          product_para_quien: product?.para_quien ?? undefined,
          product_que_incluye: product?.que_incluye ?? undefined,
          color_primario: colors.primary,
          color_secundario: colors.secondary,
          logo_url: brand?.logo_url ?? null,
          creator_photo_close_url: launch.creator_photo_close_url ?? null,
          creator_photo_medium_url: launch.creator_photo_medium_url ?? null,
          creator_photo_full_url: launch.creator_photo_full_url ?? null,
          event_name: launch.event_name ?? '',
          event_promise: launch.event_promise ?? '',
          event_date: launch.event_date ? launch.event_date.slice(0, 10) : null,
          event_time: launch.event_time ?? null,
          event_duration_days: launch.event_duration_days ?? 3,
          event_modality:
            (launch.event_modality as 'presencial' | 'online' | 'hibrido' | undefined) ??
            'online',
          event_seats: launch.event_seats ?? null,
          cart_open_days: launch.cart_open_days ?? 5,
          price_final: launch.price_final ? Number(launch.price_final) : null,
          price_early_bird: launch.price_early_bird ? Number(launch.price_early_bird) : null,
          slide_template: (launch.slide_template as SlideTemplate | undefined) ?? 'minimalist_light',
          tono:
            (brand?.tone as
              | 'cercano_divertido'
              | 'profesional_directo'
              | 'inspirador_motivador'
              | 'mistico'
              | 'agresivo'
              | undefined) ?? 'cercano_divertido',
          tipografia: fonts.primary ?? 'Inter',
          nicho: selectedProposal?.elegida?.nicho,
        }}
      />
    </main>
  )
}
