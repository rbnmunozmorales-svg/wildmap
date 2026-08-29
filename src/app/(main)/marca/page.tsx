import { redirect } from 'next/navigation'
import { SECCIONES } from '@/features/marca/pestanas'

/**
 * /marca no es una pantalla, es una puerta.
 *
 * Las seis secciones viven en el menú de la izquierda y cada una tiene
 * su URL. Quien llegue aquí (desde el camino, o escribiéndolo) entra
 * por la primera, que es donde empieza el trabajo.
 */
export default function MarcaPage() {
  redirect(`/marca/${SECCIONES[0].id}`)
}
