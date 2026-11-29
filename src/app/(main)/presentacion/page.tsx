import { headers } from 'next/headers'
import { Presentacion } from '@/features/presentacion/components/Presentacion'
import { leerPresentacion } from '@/features/presentacion/acciones'
import { miBranding } from '@/features/marca/acciones'
import { colorFinal } from '@/features/marca/branding'

/**
 * Escribir el evento entero son trece llamadas a la vez y casi un
 * minuto. Sin esto, el servidor cortaba a los pocos segundos y el
 * botón de volver a escribirla devolvía una pantalla de error sin
 * explicación. Es el mismo tope que ya tienen Evento y Oferta.
 */
export const maxDuration = 60

/**
 * LA PRESENTACIÓN DEL EVENTO.
 *
 * Se entra por el bloque 5 del camino. El origen se lee de la petición
 * y no de una variable de entorno para que el enlace que se copia sea
 * el del dominio por el que ha entrado la persona.
 */
export default async function PresentacionPage() {
  const datos = await leerPresentacion()
  const b = await miBranding()
  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'wildmap.es'
  const protocolo = host.startsWith('localhost') ? 'http' : 'https'

  return (
    <Presentacion
      datos={datos}
      origen={`${protocolo}://${host}`}
      marca={{
        principal: colorFinal(b),
        fondo: b.fondo,
        fuente: b.fuente,
        fuenteTexto: b.fuenteTexto,
      }}
    />
  )
}
