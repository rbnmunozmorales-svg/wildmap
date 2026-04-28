import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { GenerandoClient } from '@/features/onboarding/components/GenerandoClient'

export default async function GenerandoPage({
  params,
}: {
  params: Promise<{ launchId: string }>
}) {
  const { launchId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: launch } = await supabase
    .from('launches')
    .select('id, name, owner_id')
    .eq('id', launchId)
    .eq('owner_id', user.id)
    .maybeSingle()

  if (!launch) redirect('/onboarding')

  return <GenerandoClient launchId={launchId} launchName={launch.name} />
}
