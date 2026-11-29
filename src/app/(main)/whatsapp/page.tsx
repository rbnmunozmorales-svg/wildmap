import { redirect } from 'next/navigation'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { WhatsappQRConnection } from '@/features/whatsapp/components/WhatsappQRConnection'

/**
 * UN MINUTO, QUE ES EL TECHO.
 *
 * En esta pantalla los mensajes se escriben con IA, y una llamada así tarda
 * más que el corte por defecto del servidor. Sin esta línea, el botón
 * devuelve un error de servidor sin explicación a los pocos segundos.
 */
export const maxDuration = 60

/**
 * /whatsapp — V3 (2026-05-03): pantalla de conexión QR estilo WhatsApp Web.
 *
 * Antes esta ruta mostraba el calendario de mensajes preprogramados —
 * ese contenido se movió a /mi-lanzamiento/calentamiento. Aquí ahora
 * vive solo el flujo de vincular el WhatsApp del usuario al sistema.
 */
export const dynamic = 'force-dynamic'

export default async function WhatsappConnectPage() {
  const launch = await getActiveLaunchServer()
  if (!launch) redirect('/onboarding')

  return (
    <>
      <WhatsappQRConnection />
    </>
  )
}
