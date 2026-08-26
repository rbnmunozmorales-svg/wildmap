import { notFound } from 'next/navigation'
import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { getSupabaseAnonKey, getSupabaseUrl } from '@/lib/supabase/env'
import { PagePublic } from '@/features/landing/v3/PagePublic'
import { pageSchema, type Page } from '@/features/landing/v3/schema'
import { blocksArraySchema } from '@/features/landing/v2/schema'
import { convertV2ToV3 } from '@/features/landing/v3/converter'
import { convertVentaToBlocks } from '@/features/landing/v2/converter'

type CookieToSet = { name: string; value: string; options?: CookieOptions }

async function loadPublic(slug: string) {
  const supabase = createServerClient(getSupabaseUrl(), getSupabaseAnonKey(), {
    cookies: { getAll() { return [] }, setAll(_c: CookieToSet[]) {} },
  })
  const { data: landing } = await supabase
    .from('sales_landings')
    .select('*')
    .eq('slug', slug)
    .eq('status', 'PUBLISHED')
    .maybeSingle()
  if (!landing) return null

  const { data: brand } = await supabase
    .from('brand_identity')
    .select('colors, fonts')
    .eq('launch_id', landing.launch_id)
    .maybeSingle()

  const colors = (brand?.colors ?? {}) as Record<string, string>
  const fonts = (brand?.fonts ?? {}) as Record<string, string>

  let page: Page = []
  const v3 = pageSchema.safeParse(landing.blocks_v3)
  if (v3.success && v3.data.length > 0) page = v3.data
  else {
    const v2 = blocksArraySchema.safeParse(landing.blocks_v2)
    if (v2.success && v2.data.length > 0) page = convertV2ToV3(v2.data)
    else page = convertV2ToV3(convertVentaToBlocks(landing as never))
  }

  return {
    slug,
    page,
    brand: {
      primary: colors.primary || '#2F6262',
      secondary: colors.secondary || '#F7E8EA',
      font: fonts.primary || 'Lato',
    },
    font: fonts.primary || 'Lato',
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const data = await loadPublic(slug)
  if (!data) return { title: 'No encontrada' }
  const heroBlock = data.page.find((n) => n.type === 'method_block' && n.block.type === 'hero_venta')
  const headline = heroBlock?.type === 'method_block' && heroBlock.block.type === 'hero_venta'
    ? heroBlock.block.data.headline
    : null
  return { title: headline ?? 'Emprendimiento Salvaje · Venta' }
}

export default async function PublicVentaPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const data = await loadPublic(slug)
  if (!data) notFound()
  return <PagePublic page={data.page} brand={data.brand} brandFont={data.font} slug={data.slug} />
}
