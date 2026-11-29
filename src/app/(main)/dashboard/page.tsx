import { redirect } from 'next/navigation'

/**
 * El panel de control ya no existe.
 *
 * Contestaba la misma pregunta que el camino y los resultados, "¿cómo
 * voy?", y tener tres puertas al mismo sitio no daba opciones, daba
 * duda sobre por dónde entrar.
 *
 * Queda esta redirección y no una página vacía porque `/dashboard` es
 * una dirección escrita en correos ya enviados. Borrarla del todo rompería enlaces
 * que no controlamos.
 */
export default function PanelRetirado() {
  redirect('/camino')
}
