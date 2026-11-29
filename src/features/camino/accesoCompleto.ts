/**
 * QUIÉN ENTRA EN TODOS LOS MÓDULOS SIN HABERLOS CERRADO.
 *
 * Los candados se calculan solos: se abre el módulo que estás
 * haciendo y los anteriores. Para casi todo el mundo eso es lo
 * correcto, se abre entregando y no esperando.
 *
 * Pero hay casos que no encajan. Alguien que entra a mitad con un
 * evento ya con fecha, o que viene de otra cohorte, o que ya hizo
 * parte del programa. A esa persona el candado no la protege, la
 * frena.
 *
 * ⛔ ESTO NO LE TOCA EL PROGRESO. Su camino sigue diciendo la verdad,
 * cero de once si lleva cero. Lo único que desaparece son los
 * candados del menú. La alternativa era marcarle los once módulos
 * como superados, y eso le habría puesto un 100 % falso en su ficha
 * que verían los demás en Los Salvajes.
 *
 * PARA ABRIRLE TODO A ALGUIEN: se añade su identificador aquí abajo
 * con su nombre al lado, y se despliega.
 *
 * Esto es un apaño honesto, no el sitio definitivo. Lo propio es una
 * casilla en su ficha de Tus clientes para que Rubén lo haga solo,
 * sin tocar código ni esperar a nadie. En cuanto exista esa casilla,
 * este fichero se borra.
 */
const ACCESO_COMPLETO: Record<string, string> = {
  // Marta Menéndez. Entró el 21 nov 2026 con el evento ya puesto para
  // el 15 de diciembre, así que necesitaba la oferta, el evento, su
  // página y la captación desde el primer día.
  '15f75ce8-41c2-4b48-bea2-da8267ea46f7': 'Marta Menéndez',
}

export function tieneAccesoCompleto(usuario: string | null | undefined): boolean {
  return !!usuario && usuario in ACCESO_COMPLETO
}
