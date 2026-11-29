import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { type PaginaCaptacion } from '@/features/captacion-web/tipos'
import { PaginaGracias } from '@/features/captacion-web/components/PaginaGracias'

/** Donde aterriza quien acaba de dejar su correo. */
export default async function PaginaDeGracias({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const supabase = await createClient()
  const { data } = await supabase.rpc('pagina_captacion', { p_slug: slug })
  const p = (Array.isArray(data) ? data[0] : null) as PaginaCaptacion | null
  if (!p) notFound()
  return <PaginaGracias p={p} />
}
