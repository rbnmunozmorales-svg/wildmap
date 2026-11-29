import { miDominio } from '@/features/marca/dominio'
import { PanelDominio } from '@/features/marca/components/PanelDominio'

export const dynamic = 'force-dynamic'

export default async function DominioPage() {
  return <PanelDominio inicial={await miDominio()} />
}
