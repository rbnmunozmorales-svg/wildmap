import 'server-only'

/**
 * EL ALMACÉN DE WILDMAP.
 *
 * Un solo sitio donde se dice cómo se llama y cómo se nombra lo que se
 * guarda. Antes cada servicio escribía su ruta a mano y por eso había
 * cinco formas distintas de nombrar una carpeta.
 *
 * LA REGLA, y no tiene excepciones:
 *
 *     <id de quien sube>/<carpeta>/<archivo>
 *
 * Lo primero es siempre tu identificador. Con eso, saber de quién es un
 * archivo no exige consultar nada, se lee en su ruta, y la política de
 * la base de datos que impide escribir en la carpeta de otro cabe en
 * una línea.
 */
export const ALMACEN = 'wildmap'

export type Carpeta = 'ficha' | 'presentacion' | 'retrato' | 'logo' | 'imagen'

/** La ruta de un archivo nuevo. La extensión va aparte para no
 *  fiarnos del nombre con el que llegó el archivo. */
export function ruta(usuario: string, carpeta: Carpeta, extension: string) {
  return `${usuario}/${carpeta}/${Date.now()}.${extension}`
}

/**
 * La ruta ESTABLE de un archivo que se reutiliza.
 *
 * La de arriba lleva la hora dentro, así que cada subida crea un
 * archivo nuevo. Esta siempre devuelve la misma para el mismo nombre,
 * que es lo que permite preguntar "¿ya la tengo?" antes de gastar una
 * generación de imagen.
 */
export function rutaFija(usuario: string, carpeta: Carpeta, nombre: string) {
  return `${usuario}/${carpeta}/${nombre}`
}
