import { redirect } from 'next/navigation'
import { vistaPrevia } from '@/features/captacion-web/servicio'
import { PaginaPublica } from '@/features/captacion-web/components/PaginaPublica'

export const dynamic = 'force-dynamic'

/**
 * SU PÁGINA ANTES DE EXISTIR PARA NADIE.
 *
 * Misma página, mismos datos, misma pinta. Lo único que cambia es que
 * aquí la ve él aunque todavía no esté publicada, así que puede
 * corregirla antes y no después.
 */
export default async function VistaPrevia() {
  const datos = await vistaPrevia()
  if (!datos) redirect('/landing/captacion')
  return <PaginaPublica p={datos.p} slug={datos.slug} />
}
