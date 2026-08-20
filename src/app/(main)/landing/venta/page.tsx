import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { PageEditor } from '@/features/landing/v3/PageEditor'
import { pageSchema, type Page } from '@/features/landing/v3/schema'
import { blocksArraySchema } from '@/features/landing/v2/schema'
import { convertV2ToV3 } from '@/features/landing/v3/converter'
import { convertVentaToBlocks } from '@/features/landing/v2/converter'
import { publishSalesLanding, unpublishSalesLanding } from '@/features/landing/services/salesLandingService'

export default async function LandingVentaV3Page() {
  const launch = await getActiveLaunchServer()
  if (!launch) redirect('/onboarding')

  const supabase = await createClient()
  const [{ data: landing }, { data: brand }] = await Promise.all([
    supabase.from('sales_landings').select('*').eq('launch_id', launch.id).maybeSingle(),
    supabase.from('brand_identity').select('colors, fonts').eq('launch_id', launch.id).maybeSingle(),
  ])

  const colors = (brand?.colors ?? {}) as Record<string, string>
  const fonts = (brand?.fonts ?? {}) as Record<string, string>

  let page: Page = []
  if (landing) {
    const v3 = pageSchema.safeParse(landing.blocks_v3)
    if (v3.success && v3.data.length > 0) {
      page = v3.data
    } else {
      const v2 = blocksArraySchema.safeParse(landing.blocks_v2)
      if (v2.success && v2.data.length > 0) {
        page = convertV2ToV3(v2.data)
      } else {
        const v2FromOld = convertVentaToBlocks(landing as never)
        if (v2FromOld.length > 0) page = convertV2ToV3(v2FromOld)
      }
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
    <PageEditor
      launchId={launch.id}
      kind="venta"
      initialPage={page}
      brand={brandColors}
      publishStatus={(landing?.status as 'DRAFT' | 'PUBLISHED') ?? 'DRAFT'}
      slug={(landing?.slug as string | null) ?? null}
      publishedAt={(landing?.published_at as string | null) ?? null}
      globalDirectives={(landing?.global_directives as string | null) ?? null}
      onPublish={handlePublish}
      onUnpublish={handleUnpublish}
    />
  )
}
