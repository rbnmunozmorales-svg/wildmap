import { redirect } from 'next/navigation'
import { miContenido } from '@/features/contenido/servicio'
import { Contenido } from '@/features/contenido/components/Contenido'

export const dynamic = 'force-dynamic'

export default async function ContenidoPage() {
  const datos = await miContenido()
  if (!datos) redirect('/onboarding')
  return <Contenido {...datos} />
}
