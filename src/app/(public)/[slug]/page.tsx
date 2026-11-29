import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { type PaginaCaptacion } from '@/features/captacion-web/tipos'
import { PaginaPublica } from '@/features/captacion-web/components/PaginaPublica'

/**
 * LO QUE SE VE AL COMPARTIR EL ENLACE.
 *
 * Sin esto, la pestaña y la vista previa de WhatsApp decían "WildMap":
 * el cliente repartía su página y salía el nombre de nuestra
 * herramienta en vez de su evento.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const supabase = await createClient()
  const { data } = await supabase.rpc('pagina_captacion', { p_slug: slug })
  const p = (Array.isArray(data) ? data[0] : null) as PaginaCaptacion | null
  if (!p) return { title: 'Evento' }

  const titulo = p.evento || 'Evento gratuito'
  const descripcion = p.promesa || p.objecion || undefined
  return {
    title: titulo,
    description: descripcion,
    openGraph: { title: titulo, description: descripcion, type: 'website' },
    twitter: { card: 'summary_large_image', title: titulo, description: descripcion },
  }
}

export default async function PaginaDeCaptacion({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const supabase = await createClient()
  const { data } = await supabase.rpc('pagina_captacion', { p_slug: slug })
  const p = (Array.isArray(data) ? data[0] : null) as PaginaCaptacion | null
  if (!p) notFound()

  return <PaginaPublica p={p} slug={slug} />
}
