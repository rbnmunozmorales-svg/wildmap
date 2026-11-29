import { miHistoria, guardarHistoria } from '@/features/marca/acciones'
import { PASOS } from '@/features/marca/historia'
import { Hoja } from '@/features/marca/components/Hoja'
import { BioParaLaWeb } from '@/features/marca/components/BioParaLaWeb'
import { bioActual } from '@/features/marca/bio'

export const dynamic = 'force-dynamic'
// Escribir la bio es una llamada a la IA. Con los treinta segundos por
// defecto se cortaría justo cuando está devolviendo el párrafo.
export const maxDuration = 60

/**
 * TU HISTORIA.
 *
 * Los seis pasos son los mismos que sostienen la fase de despegue de
 * tu presentación. Lo que se escribe aquí es lo que después se cuenta
 * delante de la sala, no un ejercicio aparte.
 */
export default async function HistoriaPage() {
  return (
    <Hoja
      bloque="Bloque 5 · Marca"
      titulo="Tu historia"
      entradilla="El veinte por ciento de tu contenido eres tú. Estos son los seis pasos con los que se cuenta una historia que vende, y los mismos que van dentro de tu evento."
      secciones={PASOS.map((p) => ({
        id: p.id,
        numero: p.numero,
        titulo: p.titulo,
        objetivo: p.objetivo,
        claves: p.claves,
        cuidado: p.cuidado,
      }))}
      inicial={await miHistoria()}
      alGuardar={guardarHistoria}
      pie={<BioParaLaWeb yaTiene={await bioActual()} />}
      volver={{ texto: 'Ir a tu marca externa', ruta: '/marca/branding' }}
    />
  )
}
