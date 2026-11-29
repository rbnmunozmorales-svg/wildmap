import { misClientes } from '@/features/clientes/servicio'
import { Clientes } from '@/features/clientes/components/Clientes'

export const dynamic = 'force-dynamic'

export default async function ClientesPage() {
  return <Clientes inicial={await misClientes()} />
}
