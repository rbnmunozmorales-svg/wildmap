/**
 * LA FAMILIA SALVAJE.
 *
 * Una ficha sirve para dos cosas a la vez, y por eso lleva lo que
 * lleva: para que los salvajes se encuentren entre ellos, y para que
 * la misma tarjeta valga como CASO DE ÉXITO sin escribir nada aparte.
 *
 * Vive fuera de actions.ts porque ahí rige 'use server' y solo pueden
 * exportarse funciones asíncronas.
 */

export interface FichaSalvaje {
  id: string
  nombre: string | null
  foto_url: string | null
  ciudad: string | null
  /** El enlace completo al perfil, tal y como lo pegó la persona. */
  instagram: string | null
  youtube: string | null
  telefono: string | null
  cumple_dia: number | null
  cumple_mes: number | null
  modulo_actual: number | null
  modulos_totales: number | null
  porcentaje: number | null
  frase_favorita: string | null
  cambio: string | null
  /** Su misión. La escribe en Brújula y se enseña aquí para que los
   *  demás sepan a qué ha venido. */
  mision: string | null
  /**
   * El identificador de su página de captación, solo si la ha
   * PUBLICADO. Con él se arma wildmap.es/<pagina>. Viaja el nombre y
   * nada más: el resto de su página sigue siendo suyo.
   */
  pagina: string | null
  evento: string | null
  proximo_lanzamiento: string | null
  promesa: string | null
  facturado: number | null
  lanzamientos: number
  seguidores_ig: number | null
  suscriptores_yt: number | null
  /** Lo que ha subido o bajado en el último mes. `null` mientras no
   *  haya una anotación de hace más de treinta días: sin ella no lo
   *  sabemos, y un cero diría que no ha crecido. */
  ig_mes: number | null
  yt_mes: number | null
}

/** Lo que cada uno edita de su propia ficha. */
export interface MiFicha {
  nombre: string
  foto_url: string
  ciudad: string
  instagram: string
  youtube: string
  telefono: string
  cumple_dia: string
  cumple_mes: string
  frase_favorita: string
  cambio: string
}

export const FICHA_VACIA: MiFicha = {
  nombre: '',
  foto_url: '',
  ciudad: '',
  instagram: '',
  youtube: '',
  telefono: '',
  cumple_dia: '',
  cumple_mes: '',
  frase_favorita: '',
  cambio: '',
}

/** Un punto de la curva. Cada quince días se añade uno. */
export interface Metrica {
  fecha: string
  seguidores_ig: number | null
  suscriptores_yt: number | null
  /** Lo que ha subido o bajado en el último mes. `null` mientras no
   *  haya una anotación de hace más de treinta días: sin ella no lo
   *  sabemos, y un cero diría que no ha crecido. */
  ig_mes: number | null
  yt_mes: number | null
}

export const MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
]
