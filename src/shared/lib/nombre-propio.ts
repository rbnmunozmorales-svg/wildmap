/**
 * «anha zuñiga castellano» → «Anha Zuñiga Castellano».
 *
 * Solo toca un nombre escrito entero en minúsculas o entero en mayúsculas.
 * Si ya trae mayúsculas y minúsculas («María de la Fuente», «McDonald»),
 * se respeta tal cual: así lo quiso escribir esa persona.
 * Las partículas (de, del, la…) van en minúscula salvo al principio.
 */
const PARTICULAS = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'e', 'da', 'di', 'van', 'von'])

export function nombrePropio(nombre: string): string {
  const limpio = nombre.replace(/\s+/g, ' ').trim()
  if (!limpio) return limpio
  const todoMinusculas = limpio === limpio.toLocaleLowerCase('es')
  const todoMayusculas = limpio === limpio.toLocaleUpperCase('es')
  if (!todoMinusculas && !todoMayusculas) return limpio
  return limpio
    .toLocaleLowerCase('es')
    .split(' ')
    .map((palabra, i) =>
      i > 0 && PARTICULAS.has(palabra)
        ? palabra
        : palabra.replace(/(^|[-'’])(\p{L})/gu, (_, sep: string, letra: string) => sep + letra.toLocaleUpperCase('es')),
    )
    .join(' ')
}
