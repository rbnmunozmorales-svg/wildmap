'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { pageSchema, type Page } from './schema'

type Kind = 'captacion' | 'venta'
const TABLE: Record<Kind, 'landings' | 'sales_landings'> = {
  captacion: 'landings',
  venta: 'sales_landings',
}

function formatError(e: unknown): string {
  if (e instanceof Error) return e.message
  if (typeof e === 'string') return e
  if (e && typeof e === 'object') {
    const o = e as Record<string, unknown>
    if (typeof o.message === 'string') return o.message as string
  }
  return String(e)
}

export async function savePageV3(
  launchId: string,
  kind: Kind,
  page: Page
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('No autenticado')

    const validated = pageSchema.parse(page)
    const { error } = await supabase
      .from(TABLE[kind])
      .upsert({ launch_id: launchId, blocks_v3: validated }, { onConflict: 'launch_id' })
    if (error) throw error

    revalidatePath(`/landing/${kind}-v3`)
    return { success: true }
  } catch (e) {
    return { success: false, error: formatError(e) }
  }
}
