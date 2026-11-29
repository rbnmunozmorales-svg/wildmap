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
/**
 * OJO CON EL ORDEN: gana el PRIMER prefijo que encaja. Una ruta hija
 * tiene que ir SIEMPRE por encima de su padre, o el padre se la come.
 * Paso con /ventas/ofrenda, que salia titulada "Cobros".
 */
const TITULOS: Array<[string, string]> = [
  ['/formacion', 'Formación'],
  ['/camino', 'Tu camino'],
  
  ['/post-lanzamiento', 'Post lanzamiento'],
  ['/resultados', 'Resultados'],
  ['/mi-lanzamiento/avatar', 'Avatar'],
  ['/mi-lanzamiento/oferta', 'Oferta'],
  ['/mi-lanzamiento/checklist', 'Plan de Acción'],
  ['/mi-lanzamiento/evento', 'Evento'],
  ['/mi-lanzamiento/captacion', 'Captación'],
  ['/mi-lanzamiento/calentamiento', 'Calentamiento'],
  ['/mi-lanzamiento', 'Mi lanzamiento'],
  ['/admision', 'Admisión'],
  ['/presentacion', 'Tu presentación'],
  ['/landing/captacion', 'Página de captación'],
  ['/mi-lanzamiento/parte', 'Los tres números'],
  ['/landing', 'Páginas'],
  ['/crm/leads', 'Personas'],
  ['/crm/pipeline', 'Seguimiento'],
  ['/crm', 'Personas'],
  ['/email', 'Correos'],
  ['/marca/dominio', 'Tu dominio'],
  ['/marca/branding', 'Tu branding'],
  ['/clientes', 'Tus clientes'],
  ['/mi-lanzamiento/contenido', 'Tu contenido'],
  ['/whatsapp', 'WhatsApp'],
  ['/ventas/ofrenda', 'Guion OFRENDA'],
  ['/calendario', 'Calendario'],
  ['/cuenta', 'Cuenta'],
]

export function useTituloDeRuta(): string {
  const pathname = usePathname()
  const encontrado = TITULOS.find(([ruta]) => pathname.startsWith(ruta))
  return encontrado ? encontrado[1] : 'Tu negocio'
}
