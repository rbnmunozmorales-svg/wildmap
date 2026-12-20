/**
 * QUÉ CAMBIOS DEL PROGRESO SE GUARDAN (sin tocar la base de datos).
 *
 * Cada cambio llega con la hora en que se hizo en el navegador (`hora`).
 * Si la cuenta ya tiene esa clave guardada DESPUÉS (otro dispositivo), el
 * cambio viejo no la pisa: va a `viejas` y el puente lo aparta en ese
 * navegador, sin tirarlo. Lo usa POST /api/intensivo/estado.
 */
export interface Cambio {
  clave: string
  valor: string
  hora?: number
}

/**
 * Margen para relojes que no van exactos (un móvil un par de minutos
 * atrasado): solo es «viejo» lo que llega con más de esto de retraso. El
 * caso que importa, un portátil que estuvo días sin conexión, cae igual.
 */
export const MARGEN_MS = 5 * 60 * 1000

export function decidirGuardado(
  cambios: Cambio[],
  /** cuándo se guardó cada clave en la cuenta (ms) */
  guardadas: Map<string, number>,
  ahora: number,
): { aGuardar: (Cambio & { horaFinal: number })[]; viejas: string[] } {
  // nunca en el futuro: un reloj adelantado no puede dejar una clave
  // «blindada» contra los cambios de verdad
  const horaDe = (c: Cambio) => Math.min(c.hora ?? ahora, ahora)

  // si llegan dos de la misma clave, vale la más reciente
  const ultimo = new Map<string, Cambio>()
  for (const c of cambios) {
    const prev = ultimo.get(c.clave)
    if (!prev || horaDe(c) >= horaDe(prev)) ultimo.set(c.clave, c)
  }

  const viejas: string[] = []
  const aGuardar: (Cambio & { horaFinal: number })[] = []
  for (const c of ultimo.values()) {
    const ya = guardadas.get(c.clave)
    if (c.hora && ya !== undefined && ya > horaDe(c) + MARGEN_MS) viejas.push(c.clave)
    else aGuardar.push({ ...c, horaFinal: horaDe(c) })
  }
  return { aGuardar, viejas }
}
