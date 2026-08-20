import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { LandingEditorV2 } from '@/features/landing/v2/LandingEditorV2'
import { convertCaptacionToBlocks } from '@/features/landing/v2/converter'
import { blocksArraySchema, type Block } from '@/features/landing/v2/schema'
import { publishLanding, unpublishLanding } from '@/features/landing/services/publishService'

export default async function LandingCaptacionPage() {
  const launch = await getActiveLaunchServer()
  if (!launch) redirect('/onboarding')

  const supabase = await createClient()
  const [{ data: landing }, { data: brand }] = await Promise.all([
    supabase.from('landings').select('*').eq('launch_id', launch.id).maybeSingle(),
    supabase.from('brand_identity').select('colors, fonts').eq('launch_id', launch.id).maybeSingle(),
  ])

  const colors = (brand?.colors ?? {}) as Record<string, string>
  const fonts = (brand?.fonts ?? {}) as Record<string, string>

  // Cargar bloques: si blocks_v2 ya existe → usarlo. Si no, convertir desde columnas viejas.
  let blocks: Block[] = []
  if (landing) {
    const stored = landing.blocks_v2
    const parsed = blocksArraySchema.safeParse(stored)
    if (parsed.success && parsed.data.length > 0) {
      blocks = parsed.data
    } else {
      blocks = convertCaptacionToBlocks(landing as never)
    }
  }

  const brandColors = {
    primary: colors.primary || '#244B4B',
    secondary: colors.secondary || '#C5DCDC',
    font: fonts.primary || 'Lato',
  }

  async function handlePublish() {
    'use server'
    return publishLanding(launch!.id)
  }

  async function handleUnpublish() {
    'use server'
    return unpublishLanding(launch!.id)
  }

  return (
    <div className="mx-auto max-w-7xl">
      <header className="mb-5">
        <h1 className="text-[22px] font-black text-salvaje-deep">Landing de captación</h1>
        <p className="mt-1.5 max-w-2xl text-[13px] leading-[1.6] text-neutral-500">
          La página que captura leads para tu evento gratuito. Mueve, duplica, oculta o regenera cada bloque.
          <strong> No incluye precios ni detalles del producto</strong> — eso vive en la landing de venta.
        </p>
      </header>

      <LandingEditorV2
        launchId={launch.id}
        kind="captacion"
        initialBlocks={blocks}
        brand={brandColors}
        publishStatus={(landing?.status as 'DRAFT' | 'PUBLISHED') ?? 'DRAFT'}
        slug={(landing?.slug as string | null) ?? null}
        publishedAt={(landing?.published_at as string | null) ?? null}
        globalDirectives={(landing?.global_directives as string | null) ?? null}
        onPublish={handlePublish}
        onUnpublish={handleUnpublish}
        publicPrefix="/"
      />
    </div>
  )
}
