import { redirect } from 'next/navigation'
import { vistaPrevia } from '@/features/captacion-web/servicio'
import { PaginaGracias } from '@/features/captacion-web/components/PaginaGracias'

export const dynamic = 'force-dynamic'

/**
 * SU PÁGINA DE GRACIAS ANTES DE EXISTIR PARA NADIE.
 *
 * La mitad de los registros se pierden aquí, y hasta hoy era la única
 * pantalla del embudo que su dueño no veía nunca antes de publicar.
 */
export default async function VistaPreviaGracias() {
  const datos = await vistaPrevia()
  if (!datos) redirect('/landing/captacion')
  return <PaginaGracias p={datos.p} />
}
