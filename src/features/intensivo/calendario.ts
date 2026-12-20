/**
 * EL CALENDARIO DEL INTENSIVO · un solo sitio.
 *
 * Aquí, y en ningún otro lado, viven las fechas y la hora de los
 * directos. El menú y las pantallas preguntan a este fichero cuándo se
 * abre cada módulo. Cambiar una fecha es cambiar una línea de aquí.
 *
 * ⛔ LA HORA ES PROVISIONAL Y NO ESTÁ INVENTADA. Rubén aún no ha dado
 * la hora de los directos. Mientras `HORA_DIRECTO` sea null, cada
 * módulo se abre al FINAL del día de su directo (hora de España), que
 * es el único momento seguro: así nunca se abre antes de tiempo. En
 * cuanto Rubén pase la hora, se escribe aquí y se abre justo al
 * terminar el directo.
 */

export type ClaveApertura = 'entrada' | 'd1' | 'd2' | 'd3' | 'd4' | 'bonus'

/**
 * La hora a la que termina un directo, en formato 'HH:MM' (hora de
 * España). PROVISIONAL: null hasta que Rubén la confirme. Con null se
 * abre a final del día del directo.
 */
export const HORA_DIRECTO: string | null = null

/**
 * España en diciembre y enero va en horario de invierno, UTC+1, sin
 * cambios de hora en esas fechas. Por eso el desfase es fijo y no hace
 * falta una librería de zonas horarias.
 */
const DESFASE_ESPANA = '+01:00'

/**
 * La fecha de cada apertura (YYYY-MM-DD).
 *
 * ⛔ BONUS ESTÁ PENDIENTE DE RUBÉN: decide si se abre tras el Directo 4
 * (2027-01-20) o con la MasterClass de Ventas (2027-01-31). De momento
 * se deja en la fecha más tardía (31 ene) a propósito, para no abrirlo
 * antes de tiempo. Es un PROVISIONAL de una sola línea.
 */
const FECHAS: Record<Exclude<ClaveApertura, 'entrada'>, string> = {
  d1: '2026-12-30',
  d2: '2027-01-07',
  d3: '2027-01-14',
  d4: '2027-01-20',
  bonus: '2027-01-31', // PROVISIONAL · Rubén: ¿D4 (2027-01-20) o MasterClass (2027-01-31)?
}

/** Para enseñar en pantalla cuándo se abre lo que aún está cerrado. */
export const ETIQUETA_APERTURA: Record<ClaveApertura, string> = {
  entrada: 'Disponible al entrar',
  d1: 'Se abre con el Directo 1 · 30 dic',
  d2: 'Se abre con el Directo 2 · 7 ene',
  d3: 'Se abre con el Directo 3 · 14 ene',
  d4: 'Se abre con el Directo 4 · 20 ene',
  bonus: 'Se abre al final del Intensivo',
}

/** El instante exacto en el que se abre una clave. null = siempre abierta. */
function umbral(clave: ClaveApertura): Date | null {
  if (clave === 'entrada') return null
  const fecha = FECHAS[clave]
  const hora = HORA_DIRECTO ?? '23:59'
  return new Date(`${fecha}T${hora}:00${DESFASE_ESPANA}`)
}

/** ¿Está abierta esta clave de apertura ahora mismo? */
export function claveAbierta(clave: ClaveApertura, ahora: Date = new Date()): boolean {
  const u = umbral(clave)
  return u === null || ahora.getTime() >= u.getTime()
}
