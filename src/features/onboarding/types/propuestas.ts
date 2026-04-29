// Tipos y constantes del flujo de propuestas del Soñador.
// Vive aparte del service ('use server') porque los archivos con esa
// directiva solo pueden exportar funciones async.

import type { PropuestaNegocio } from '../prompts/propuestasNegocio'

export type Propuesta = PropuestaNegocio

/**
 * Máximo de regeneraciones (V3 — 2026-04-29).
 * Tras 3 regen, el botón desaparece y el usuario DEBE elegir una de las
 * (3 + 3*N) propuestas acumuladas. Las anteriores se mantienen visibles
 * bajo un separador "Propuestas anteriores".
 */
export const MAX_REGEN_INTENTOS = 3
