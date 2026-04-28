'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import type { LeadActivity } from '../types/lead'

export async function listActivitiesForLead(leadId: string): Promise<LeadActivity[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('lead_activities')
    .select('*')
    .eq('lead_id', leadId)
    .order('created_at', { ascending: false })
    .limit(200)
  if (error) throw error
  return (data ?? []) as LeadActivity[]
}

const noteSchema = z.object({
  leadId: z.string().uuid(),
  body: z.string().min(1, 'La nota no puede estar vacía').max(4000),
})

export async function addNote(
  input: z.infer<typeof noteSchema>
): Promise<{ success: boolean; activity?: LeadActivity; error?: string }> {
  try {
    const parsed = noteSchema.parse(input)
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { success: false, error: 'No autenticado' }

    const { data, error } = await supabase
      .from('lead_activities')
      .insert({
        lead_id: parsed.leadId,
        kind: 'note',
        payload: { body: parsed.body },
        created_by: user.id,
      })
      .select()
      .single()
    if (error) throw error

    // Bump last_activity_at del lead
    await supabase
      .from('leads')
      .update({ last_activity_at: new Date().toISOString() })
      .eq('id', parsed.leadId)

    revalidatePath('/crm/leads')
    revalidatePath('/crm/pipeline')
    return { success: true, activity: data as LeadActivity }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Error' }
  }
}
