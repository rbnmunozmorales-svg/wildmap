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
    | {
        elegida?: {
          titulo?: string
          /** legacy v3 — antes se llamaba `nicho`. */
          nicho?: string
        }
      }
    | null
  const nichoFromProposal =
    selectedProposal?.elegida?.titulo ?? selectedProposal?.elegida?.nicho

  return (
    <main className="min-h-screen" style={{ backgroundColor: '#F0EBE1' }}>
      <header
        className="px-6 pt-14 pb-8 text-center sm:pt-20 sm:pb-12"
        style={{ fontFamily: "'Inter', system-ui, sans-serif" }}
      >
        <div className="mx-auto max-w-3xl">
          <h1
            style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              fontWeight: 700,
              color: '#6B1A1A',
              fontSize: 'clamp(2rem, 4.6vw, 3.4rem)',
              lineHeight: 1.1,
              letterSpacing: '-0.01em',
            }}
          >
            <span className="block">
              Ya tienes tu idea.{' '}
              <span
                style={{
                  fontFamily: "'Caveat', 'Pacifico', cursive",
                  fontWeight: 600,
                  fontStyle: 'italic',
                  fontSize: '1.32em',
                  color: '#6B1A1A',
                }}
              >
                Ahora
              </span>
            </span>
            <span className="block">vamos a construirla.</span>
          </h1>

          <p
            className="mx-auto mt-6 max-w-2xl"
            style={{
              fontFamily: "'Inter', system-ui, sans-serif",
              fontWeight: 400,
              color: '#6E6258',
              fontSize: '15.5px',
              lineHeight: 1.6,
            }}
          >
            Unos minutos más y tendrás todo lo que necesitas para lanzarte.
            Nosotros nos encargamos del resto.
          </p>

          <p
            className="mx-auto mt-3 max-w-xl"
            style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              fontStyle: 'italic',
              fontWeight: 400,
              color: '#6E6258',
              opacity: 0.85,
              fontSize: '13.5px',
              lineHeight: 1.55,
            }}
          >
            Puedes editar todo esto más adelante. No tiene que ser perfecto,
            tiene que ser tuyo.
          </p>
        </div>
      </header>

      <OnboardingFinalizarForm
        launchId={launchId}
        prefill={{
          // V5 (2026-05-01): los 7 tipos legacy se reducen a 3 (formación,
          // membresía, descargable). Si la BD trae un valor viejo
          // (masterclass_taller, mentoria_consultoria, programa_resultados,
          // comunidad_privada), lo mapeamos a `formacion_curso` por defecto
          // — el usuario puede cambiarlo en el bloque 1.
          product_tipo:
            product?.tipo === 'membresia_suscripcion' ||
            product?.tipo === 'descargable' ||
            product?.tipo === 'formacion_curso'
              ? (product.tipo as
                  | 'formacion_curso'
                  | 'membresia_suscripcion'
                  | 'descargable')
              : 'formacion_curso',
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
