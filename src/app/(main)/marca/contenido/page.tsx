import { miSistemaContenido } from '@/features/marca/acciones'
import { SistemaContenido } from '@/features/marca/components/SistemaContenido'

export const dynamic = 'force-dynamic'

export default async function ContenidoDeMarcaPage() {
  return <SistemaContenido inicial={await miSistemaContenido()} />
}
