import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { PageEditor } from '@/features/landing/v3/PageEditor'
import { pageSchema, type Page } from '@/features/landing/v3/schema'
import { blocksArraySchema } from '@/features/landing/v2/schema'
import { convertV2ToV3 } from '@/features/landing/v3/converter'
import { convertCaptacionToBlocks } from '@/features/landing/v2/converter'
import { publishLanding, unpublishLanding } from '@/features/landing/services/publishService'

export default async function LandingCaptacionV3Page() {
  const launch = await getActiveLaunchServer()
  if (!launch) redirect('/onboarding')

  const supabase = await createClient()
  const [{ data: landing }, { data: brand }] = await Promise.all([
    supabase.from('landings').select('*').eq('launch_id', launch.id).maybeSingle(),
    supabase.from('brand_identity').select('colors, fonts').eq('launch_id', launch.id).maybeSingle(),
  ])

  const colors = (brand?.colors ?? {}) as Record<string, string>
  const fonts = (brand?.fonts ?? {}) as Record<string, string>

  // Estrategia carga V3:
  //   1. Si blocks_v3 ya existe → usar.
  //   2. Si no, intentar blocks_v2 → convertir.
  //   3. Si no, columnas viejas → convertir.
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
        const v2FromOld = convertCaptacionToBlocks(landing as never, {
          creatorPhotoCloseUrl: launch.creator_photo_close_url ?? null,
        })
        if (v2FromOld.length > 0) page = convertV2ToV3(v2FromOld)
      }
    }
  }

  const brandColors = {
    primary: colors.primary || '#6B1426',
    secondary: colors.secondary || '#F0D4D8',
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
    <PageEditor
      launchId={launch.id}
      kind="captacion"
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
