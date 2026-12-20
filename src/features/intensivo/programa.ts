/**
 * EL PROGRAMA DE CADA PERSONA.
 *
 * Gobierna QUÉ ve en WildMap. Es un dato nuevo, distinto de `plan`
 * (que solo controla cuántos lanzamientos puede crear). Vive en la
 * columna `profiles.programa`.
 *
 * ⛔ CAMBIO DEL 19 DIC 2026 · UNA CUENTA SIN PROGRAMA NO ES DE 11.10K.
 * Antes todo lo desconocido caía en 11.10K, y como Google dejaba
 * crearse cuenta a cualquiera, cualquiera habría heredado 11.10K. Ahora
 * lo desconocido es `null`: sin programa. Los clientes de hoy NO se
 * quedan fuera: la migración les rellena su programa, y mientras no se
 * aplique, el cierre de acceso lo deduce de su ficha en «Tus clientes»
 * (features/acceso/comprobar.ts).
 */
export type Programa = 'intensivo' | '11.10k' | '11.100k'

/** Lo que se elige al dar acceso si no se dice otra cosa. */
export const PROGRAMA_POR_DEFECTO: Programa = '11.10k'

/** Para el desplegable de la admisión manual. */
export const PROGRAMAS: { valor: Programa; texto: string }[] = [
  { valor: '11.10k', texto: '11.10K' },
  { valor: 'intensivo', texto: 'Intensivo Salvaje' },
  { valor: '11.100k', texto: '11.100K' },
]

/**
 * Convierte lo que venga de la base de datos en un Programa válido.
 * Lo desconocido, vacío o nulo es `null`: sin programa. NO hereda 11.10K.
 */
export function normalizarPrograma(valor: string | null | undefined): Programa | null {
  return valor === 'intensivo' || valor === '11.10k' || valor === '11.100k' ? valor : null
}

export const esIntensivo = (p: Programa | null) => p === 'intensivo'
