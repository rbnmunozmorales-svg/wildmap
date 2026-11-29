import { redirect } from 'next/navigation'
import { misMensajes } from '@/features/calentamiento/servicio'
import { Calentamiento } from '@/features/calentamiento/components/Calentamiento'

export const dynamic = 'force-dynamic'

/**
 * EL CALENTAMIENTO.
 *
 * Aquí vivía un calendario que enviaba mensajes solo, conectando su
 * WhatsApp por código QR. Se ha quitado el 10 sep 2026: automatizar
 * envíos desde un número personal es la vía rápida a que se lo
 * cierren, y el peor día para eso es el de su lanzamiento.
 *
 * Lo que hacía falta no era enviar, era saber qué decir y cuándo.
 */
export default async function CalentamientoPage() {
  const datos = await misMensajes()
  if (!datos) redirect('/onboarding')
  return <Calentamiento inicial={datos.mensajes} falta={datos.falta} />
}
