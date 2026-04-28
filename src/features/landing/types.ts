// Tipos compartidos del feature landing (V1) que NO pueden vivir en archivos
// 'use server'. Solo tipos.

import type { LandingCaptacion } from './prompts/captacion'
import type { VentaSection as VentaSectionType } from './prompts/venta'

export type LandingSection = keyof LandingCaptacion
export type VentaSection = VentaSectionType
