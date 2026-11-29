/**
 * EL PROMPT DEL MOCKUP, PARA QUE LO CREE CADA UNO.
 *
 * Las imágenes de los entregables YA NO SE PINTAN SOLAS. Lo que da la
 * pantalla es el encargo escrito, listo para pegar en ChatGPT, y luego
 * la imagen se sube a la lámina.
 *
 * Es a propósito y no un paso atrás. Un mockup de un entregable es la
 * única imagen de la presentación que hay que MIRAR antes de darla por
 * buena: enseña el producto, y un producto mal enseñado se nota desde
 * la última fila. Generarlo aquí significaba aceptar a ciegas lo que
 * saliera, pagarlo dieciséis veces y no poder repetirlo hasta que
 * alguien tocara el código.
 *
 * Este fichero NO lleva 'use server' a propósito: exporta constantes y
 * funciones normales, y un fichero de acciones no puede hacerlo. Una
 * constante ahí compila sin una queja y revienta al ejecutarse, y se
 * lleva por delante todas las acciones del fichero.
 */

/**
 * LAS REGLAS DE ESTILO, SIEMPRE LAS MISMAS.
 *
 * Sin esto, cada prompt pedía una cosa: uno salía con fondo blanco,
 * otro con destellos dorados de banco de imágenes, y las láminas
 * dejaban de parecer del mismo evento.
 *
 * Dos de estas reglas están aquí porque costaron un disgusto:
 *
 * 1. NO SE PIDE FONDO TRANSPARENTE. El modelo no devuelve
 *    transparencia: DIBUJA el cuadriculado gris que la representa. En
 *    la lámina eso se ve como un tablero de ajedrez detrás del
 *    portátil. Se le pide un fondo liso del color de la lámina y
 *    desaparece solo.
 *
 * 2. LOS NOMBRES, COPIADOS LETRA POR LETRA. Si se le deja escribir a
 *    su aire sale "Rubén Salvave" y "Sesión en diretto", y un nombre
 *    mal escrito en la pantalla es peor que no poner ninguno. Aquí ya
 *    no es tan grave como cuando la pintaba el sistema: la imagen la
 *    mira una persona antes de subirla, y si sale mal se repite.
 */
function reglas(fondo: string, color: string): string {
  return `CÓMO TIENE QUE SER LA IMAGEN. Estas reglas mandan sobre cualquier indicación anterior:
· Fondo LISO Y PLANO del color exacto ${fondo}, ocupando todo el lienzo. NO uses fondo transparente ni dibujes un patrón de cuadros grises. Sin degradados y sin suelo.
· El color de mi marca es ${color}. Úsalo en la interfaz que se vea dentro de la pantalla.
· Uno o dos dispositivos, en tres cuartos, con una sombra de contacto muy suave.
· EN LA PANTALLA VA LA COSA FUNCIONANDO, no una portada con un título. Se tiene que reconocer QUÉ es de un vistazo y sin leer.
· NO INVENTES TEXTO. Si hace falta texto de interfaz, palabras sueltas cortas y comunes. Si arriba te pido un nombre concreto, cópialo EXACTO, letra por letra, y no escribas ningún otro nombre ni marca.
· Estética minimalista y de lujo. Muy poco texto y grande.
· PROHIBIDO: destellos, brillos, partículas doradas, marcas de agua, logotipos de empresas reales y caras de famosos.
· Formato apaisado.`
}

/**
 * EL ENCARGO ENTERO, EL QUE SE COPIA.
 *
 * La escena la escribe la IA al crear la presentación y se puede
 * cambiar a mano; las reglas se pegan aquí y no se guardan en la
 * lámina. Así, el día que se aprenda algo nuevo sobre cómo pedir una
 * imagen, lo heredan todas las presentaciones ya hechas.
 */
export function promptParaChatGPT(escena: string, fondo: string, color: string): string {
  return `${escena.trim()}\n\n${reglas(fondo, color)}`
}

/**
 * QUÉ SE VE EN LA PANTALLA, SEGÚN LO QUE SEA EL ENTREGABLE.
 *
 * Esta lista es la que arregla el fallo de raíz: un mockup que enseña
 * una portada con el nombre del entregable no dice nada. Si pone
 * "mentorías en directo", en la pantalla tiene que haber una
 * videollamada. Si pone "comunidad", un grupo con mensajes. Lo que se
 * ve ES el argumento de venta; el nombre ya está escrito en la lámina.
 */
export const ESCENA_SEGUN_ENTREGABLE = `ELIGE LA ESCENA POR LO QUE ES EL ENTREGABLE, no por cómo se llama:
· Mentorías, sesiones o directos → una videollamada en marcha, con la persona hablando en grande y varios asistentes en cuadrícula.
· Academia, formación grabada o módulos → el área de miembros, con una lección abierta y la lista de módulos al lado.
· Comunidad, grupo o acompañamiento → un chat de grupo en el móvil con mensajes reales y avatares, estilo WhatsApp pero sin la marca de WhatsApp.
· Plantillas, guías o documentos → un taco de hojas o un cuaderno abierto con esquemas y tablas, poco texto.
· Taller o sesión intensiva → una pizarra o una pantalla compartida con un esquema a medio hacer.
· Soporte → un panel con conversaciones abiertas y respuestas.
· Si es otra cosa, elige el soporte donde se usa de verdad y enséñalo EN USO.`
