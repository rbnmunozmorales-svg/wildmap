import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { LandingEditorV2 } from '@/features/landing/v2/LandingEditorV2'
import { convertVentaToBlocks } from '@/features/landing/v2/converter'
import { blocksArraySchema, type Block } from '@/features/landing/v2/schema'
import {
  publishSalesLanding,
  unpublishSalesLanding,
} from '@/features/landing/services/salesLandingService'

export default async function LandingVentaPage() {
  const launch = await getActiveLaunchServer()
  if (!launch) redirect('/onboarding')

  const supabase = await createClient()
  const [{ data: landing }, { data: brand }] = await Promise.all([
    supabase.from('sales_landings').select('*').eq('launch_id', launch.id).maybeSingle(),
    supabase.from('brand_identity').select('colors, fonts').eq('launch_id', launch.id).maybeSingle(),
  ])

  const colors = (brand?.colors ?? {}) as Record<string, string>
  const fonts = (brand?.fonts ?? {}) as Record<string, string>

  let blocks: Block[] = []
  if (landing) {
    const stored = landing.blocks_v2
    const parsed = blocksArraySchema.safeParse(stored)
    if (parsed.success && parsed.data.length > 0) {
      blocks = parsed.data
    } else {
      blocks = convertVentaToBlocks(landing as never)
    }
  }

  const brandColors = {
    primary: colors.primary || '#244B4B',
    secondary: colors.secondary || '#C5DCDC',
    font: fonts.primary || 'Lato',
  }

  async function handlePublish() {
    'use server'
    return publishSalesLanding(launch!.id)
  }

  async function handleUnpublish() {
    'use server'
    return unpublishSalesLanding(launch!.id)
  }

  return (
    <div className="mx-auto max-w-7xl">
      <header className="mb-5">
        <h1 className="text-[22px] font-black text-salvaje-deep">Landing de venta</h1>
        <p className="mt-1.5 max-w-2xl text-[13px] leading-[1.6] text-neutral-500">
          La página que vende el programa al final del evento. <strong>Aquí sí aparece precio, módulos, garantía y carrito.</strong>
        </p>
      </header>

      <LandingEditorV2
        launchId={launch.id}
        kind="venta"
        initialBlocks={blocks}
        brand={brandColors}
        publishStatus={(landing?.status as 'DRAFT' | 'PUBLISHED') ?? 'DRAFT'}
        slug={(landing?.slug as string | null) ?? null}
        publishedAt={(landing?.published_at as string | null) ?? null}
        globalDirectives={(landing?.global_directives as string | null) ?? null}
        onPublish={handlePublish}
        onUnpublish={handleUnpublish}
        publicPrefix="/venta/"
      />
    </div>
  )
}
