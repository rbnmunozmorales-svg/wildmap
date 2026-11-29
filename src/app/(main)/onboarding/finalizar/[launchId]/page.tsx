import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { OnboardingFinalizarForm } from '@/features/onboarding/components/OnboardingFinalizarForm'

/**
 * UN MINUTO, QUE ES EL TECHO.
 *
 * En esta pantalla los nombres se proponen con IA, y una llamada así tarda
 * más que el corte por defecto del servidor. Sin esta línea, el botón
 * devuelve un error de servidor sin explicación a los pocos segundos.
 */
export const maxDuration = 60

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
  if (!launch) redirect('/camino')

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
    <main
      data-ob-canvas
      className="min-h-screen"
      style={{ backgroundColor: '#F7F3ED' }}
    >
      {/* Header editorial vive ahora dentro del Form (cambia por bloque). */}
      <OnboardingFinalizarForm
        launchId={launchId}
        prefill={{
          // V6 (2026-05-02): 4 tipos visibles en UI (formacion_curso,
          // membresia_suscripcion, curso_grabado, lead_magnet). Los
          // antiguos legacy + 'descargable' se remapean a un tipo
          // visible para que el bloque 1 nunca quede en un valor que
          // no aparece en las cards.
          product_tipo: ((): 'formacion_curso' | 'membresia_suscripcion' | 'curso_grabado' | 'lead_magnet' => {
            switch (product?.tipo) {
              case 'formacion_curso':
              case 'membresia_suscripcion':
              case 'curso_grabado':
              case 'lead_magnet':
                return product.tipo
              case 'descargable':
                // 'descargable' ya no es elegible — lead_magnet es lo
                // más cercano (recurso descargable de gancho)
                return 'lead_magnet'
              default:
                return 'formacion_curso'
            }
          })(),
          // V8 (2026-05-03): el nombre del producto NO se pre-rellena con el
          // launch.name (que en flow Soñador contiene el titulo largo de la
          // propuesta). Solo usamos product.nombre si el usuario lo escribió
          // explícitamente — vacío o ausente → undefined → input vacío.
          product_nombre:
            product?.nombre && product.nombre.trim().length > 0
              ? product.nombre
              : undefined,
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
          // Decisión de producto: todos los eventos son online.
          event_modality: 'online' as const,
          event_seats: launch.event_seats ?? null,
          cart_open_days: launch.cart_open_days ?? 5,
          price_final: launch.price_final ? Number(launch.price_final) : null,
          price_early_bird: launch.price_early_bird ? Number(launch.price_early_bird) : null,
          tono:
            (brand?.tone as
              | 'cercano_divertido'
              | 'profesional_directo'
              | 'inspirador_motivador'
              | 'mistico'
              | 'agresivo'
              | undefined) ?? 'cercano_divertido',
          tipografia: fonts.primary ?? 'Inter',
          // V4 renombró `nicho` → `titulo` en la Propuesta; mantenemos
          // `nichoFromProposal` que ya cubre ambas formas (titulo nuevo
          // o nicho legacy). Esto se inyecta en LogoBlock → generateLogos
          // como `sector`, anclando el feel del logo al nicho real.
          nicho: nichoFromProposal,
        }}
      />
    </main>
  )
}
