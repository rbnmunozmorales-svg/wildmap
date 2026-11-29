import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import {
  miPagina,
  queFaltaParaPublicar,
  textosPagina,
} from '@/features/captacion-web/servicio'
import { MiPaginaPanel } from '@/features/captacion-web/components/MiPaginaPanel'

/**
 * TU PÁGINA DE CAPTACIÓN.
 *
 * Antes esto era un editor de bloques: se arrastraban titulares,
 * imágenes y botones a un lienzo. Un editor así se parece a poder
 * hacerlo todo y en la práctica es un folio en blanco delante de
 * alguien que ha venido a lanzar, no a maquetar.
 *
 * Ahora la página ya está hecha y aquí solo se mira, se retoca lo
 * poco que es suyo, y se copia el enlace.
 */
export default async function CaptacionPage() {
  const launch = await getActiveLaunchServer()
  if (!launch) redirect('/onboarding')

  const pagina = await miPagina()
  if (!pagina) redirect('/camino')

  const textos = await textosPagina()
  const falta = await queFaltaParaPublicar()

  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'wildmap.es'
  const protocolo = host.startsWith('localhost') ? 'http' : 'https'

  return (
    <MiPaginaPanel
      pagina={pagina}
      textos={textos!}
      falta={falta}
      origen={`${protocolo}://${host}`}
      whatsapp={(launch as { whatsapp_group_url?: string | null }).whatsapp_group_url ?? ''}
    />
  )
}
