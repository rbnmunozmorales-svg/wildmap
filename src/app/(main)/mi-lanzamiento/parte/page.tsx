import { redirect } from 'next/navigation'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { leerPartes } from '@/features/parte/acciones'
import { Parte } from '@/features/parte/components/Parte'

/**
 * LOS TRES NÚMEROS, la pantalla del parte diario de campaña.
 *
 * Vive en Captación y no en Post lanzamiento a propósito: esto se hace
 * MIENTRAS la campaña corre y todavía se puede corregir. Los datos del
 * lanzamiento, en Post lanzamiento, son el recuento de después.
 */
export default async function PartePage() {
  const launch = await getActiveLaunchServer()
  if (!launch) redirect('/onboarding')

  const { partes, registrosPorDia, diasHastaEvento } = await leerPartes()

  return (
    <Parte
      partes={partes}
      registrosPorDia={registrosPorDia}
      diasHastaEvento={diasHastaEvento}
    />
  )
}
