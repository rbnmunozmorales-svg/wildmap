import { redirect } from 'next/navigation'

// Mi Lanzamiento abre por defecto en la pestaña Evento — antes era "Producto·
// Servicio" pero el evento es la columna vertebral del lanzamiento (la
// landing y los slides cuelgan de él), así que vale más que sea el primer
// pantallazo.
export default function MiLanzamientoIndex() {
  redirect('/mi-lanzamiento/evento')
}
