/**
 * Lo que escriba, limpio: sin http, sin www, sin barra final.
 *
 * Vive fuera de `dominio.ts` porque aquel es un fichero de acciones de
 * servidor, y de ahí solo pueden salir funciones asíncronas.
 */
export function limpiarDominio(bruto: string) {
  return bruto
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/.*$/, '')
    .replace(/\s+/g, '')
}
