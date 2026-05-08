import { redirect } from 'next/navigation'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { AppShell } from '@/shared/components/layout/AppShell'
import { WhatsappQRConnection } from '@/features/whatsapp/components/WhatsappQRConnection'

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
    <AppShell title="WhatsApp">
      <WhatsappQRConnection launchId={launch.id} />
    </AppShell>
  )
}
