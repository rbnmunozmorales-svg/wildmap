// Tipos y constantes del flujo de propuestas del Soñador.
// Vive aparte del service ('use server') porque los archivos con esa
// directiva solo pueden exportar funciones async.

import type { PropuestaNegocio } from '../prompts/propuestasNegocio'

export type Propuesta = PropuestaNegocio
export const MAX_REGEN_INTENTOS = 5
