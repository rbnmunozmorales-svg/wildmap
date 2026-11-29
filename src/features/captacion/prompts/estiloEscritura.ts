/**
 * CÓMO SE ESCRIBE UN GUION Y UN PIE DE POST.
 *
 * Vive en un solo sitio y entra en los tres generadores. Antes cada
 * uno pedía "un guion narrativo continuo, de un tirón", y eso es
 * exactamente lo que devolvía: un ladrillo de ciento cincuenta
 * palabras sin un respiro, imposible de leer en un móvil y todavía más
 * difícil de decir en cámara.
 *
 * Un guion no se escribe como un texto. Se escribe como se habla: una
 * frase, una respiración, punto y aparte. Y un pie de Instagram se lee
 * de pie, en el metro, con una mano. El aire no es estética, es lo
 * único que hace que alguien llegue al final.
 */
export const ESTILO_DE_ESCRITURA = `CÓMO SE ESCRIBE. ESTO MANDA SOBRE TODO LO DEMÁS.

FORMA
· Una idea por línea. Punto y aparte.
· Frases cortas. Si pasa de doce palabras, pártela en dos.
· Una línea en blanco entre bloques. Nunca un bloque de más de tres líneas.
· Prohibido devolver un solo párrafo largo. Se descarta directamente.
· Nada de subordinadas encadenadas. Sujeto, verbo, y a la calle.
· La primera línea se lee sola. Tiene que funcionar aunque nadie lea la segunda.

LENGUAJE
· Palabras de todos los días. Si un niño de diez años no la entendería, cámbiala.
· Verbos concretos, no abstractos. "Escribes" y no "generas contenido".
· Escribe en "tú". Nunca "muchas personas" ni "hay gente que".
· Di la cosa, no la categoría. "El bebé se despierta a las tres" y no "problemas de sueño".

PROHIBIDAS, sin excepción
transformación · potencial · empoderar · desbloquear · mindset · llevar al
siguiente nivel · la clave está en · en un mundo donde · imagina por un
momento · no es casualidad que · déjame contarte un secreto · atención,
esto es importante · y aquí viene lo mejor.

LA PRUEBA FINAL
Léelo en voz alta. Si te quedas sin aire en una frase, está mal escrita.
Si suena a folleto, está mal escrita. Si suena a una persona hablándole a
otra persona, está bien.`

/** Lo que además cambia cuando lo que se escribe es un guion de cámara. */
export const ESTILO_DE_GUION = `${ESTILO_DE_ESCRITURA}

ADEMÁS, POR SER UN GUION DE CÁMARA
· Cada línea es lo que se dice de una sola respiración.
· Los bloques separados por línea en blanco son los tiempos del guion:
  gancho · problema · giro · solución · puente. Uno por bloque.
· Sin etiquetas de escena, sin "Beat 1", sin números, sin acotaciones de
  cámara dentro del texto. Eso va en su campo aparte.
· Se escribe para decirlo, no para leerlo. Contracciones y frases sueltas
  sí; oraciones perfectas de redacción, no.`

/** Lo que además cambia cuando es un pie de publicación. */
export const ESTILO_DE_PIE = `${ESTILO_DE_ESCRITURA}

ADEMÁS, POR SER UN PIE DE PUBLICACIÓN
· La primera línea va sola, y detrás una línea en blanco. Es lo único que
  se ve antes del "ver más".
· El cuerpo, en bloques de una o dos líneas, separados por líneas en blanco.
· La última línea es la llamada a la acción, sola y separada del resto.
· Sin emojis por decoración. Como mucho uno, y solo si hace un trabajo.`
