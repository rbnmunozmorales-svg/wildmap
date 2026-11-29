import { miMision } from '@/features/mision/acciones'
import { MiMision } from '@/features/mision/components/MiMision'

export const dynamic = 'force-dynamic'

/**
 * UN MINUTO, QUE ES EL TECHO.
 *
 * Aquí la IA escribe dos versiones de su misión, y eso tarda más que el
 * corte por defecto del servidor.
 */
export const maxDuration = 60

export default async function MisionPage() {
  return <MiMision inicial={await miMision()} />
}
