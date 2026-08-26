'use client'

import { usePathname } from 'next/navigation'

/**
 * El titulo de la barra superior sale de la ruta, no de un prop.
 *
 * Antes cada pantalla montaba el marco entero (menu incluido) solo
 * para poder pasarle su titulo. Eso obligaba a reconstruir el menu en
 * cada clic. Ahora el marco vive en el layout y el titulo se deduce
 * aqui, en el navegador, sin coste de red.
 */
const TITULOS: Array<[string, string]> = [
  ['/dashboard', 'Panel'],
  ['/resultados', 'Resultados'],
  ['/mi-lanzamiento/avatar', 'Avatar'],
  ['/mi-lanzamiento/oferta', 'Oferta'],
  ['/mi-lanzamiento/evento', 'Evento'],
  ['/mi-lanzamiento/captacion', 'Captación'],
  ['/mi-lanzamiento/calentamiento', 'Calentamiento'],
  ['/mi-lanzamiento', 'Mi lanzamiento'],
  ['/slides', 'Diapositivas'],
  ['/landing/captacion', 'Página de registro'],
  ['/landing/venta', 'Página de venta'],
  ['/landing', 'Páginas'],
  ['/crm/leads', 'Personas'],
  ['/crm/pipeline', 'Seguimiento'],
  ['/crm', 'Personas'],
  ['/email', 'Correos'],
  ['/whatsapp', 'WhatsApp'],
  ['/ventas', 'Cobros'],
  ['/calendario', 'Calendario'],
  ['/cuenta', 'Cuenta'],
]

export function useTituloDeRuta(): string {
  const pathname = usePathname()
  const encontrado = TITULOS.find(([ruta]) => pathname.startsWith(ruta))
  return encontrado ? encontrado[1] : 'Tu negocio'
}
