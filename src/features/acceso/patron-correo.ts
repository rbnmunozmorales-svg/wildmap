/**
 * UN CORREO COMO PATRÓN EXACTO PARA `ilike` DE POSTGREST.
 *
 * `ilike` compara sin mayúsculas, pero `_` y `%` son comodines: hay que
 * escaparlos, no quitarlos. Quitar `_` dejaba `juan_perez@…` buscando
 * `juanperez@…`, y esa persona no se encontraba nunca.
 * `*`, comillas, comas y paréntesis no caben en un correo válido y
 * romperían el filtro: fuera.
 */
export function patronCorreo(email: string) {
  return encodeURIComponent(
    email
      .trim()
      .toLowerCase()
      .replace(/[*"(),]/g, '')
      .replace(/[\\%_]/g, (c) => `\\${c}`),
  )
}
