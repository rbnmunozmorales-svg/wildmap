'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Launch } from '@/types/database'

export function useActiveLaunch() {
  const [launch, setLaunch] = useState<Launch | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const supabase = createClient()

    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setLaunch(null)
        setLoading(false)
        return
      }

      const { data } = await supabase
        .from('launches')
        .select('*')
        .eq('owner_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      setLaunch(data as Launch | null)
      setLoading(false)
    }

    load()
  }, [])

  return { launch, loading }
}
