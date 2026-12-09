/**
 * LA CALCULADORA DE INVERSIÓN DEL LANZAMIENTO.
 *
 * Lógica pura, sin base de datos ni React: se puede probar sola y es la
 * misma tanto en el asistente de "crear lanzamiento" como en "El parte"
 * cuando se comparan la proyección y lo real.
 *
 * El embudo es exactamente la cadena que vive un lanzamiento de El Método:
 *
 *   inversión ──(CPL)──▶ leads (registros al evento)
 *             ──(% asistencia)──▶ asistentes al evento
 *             ──(% retención)──▶ aguantan hasta la oferta
 *             ──(% agendadas)──▶ reservas de llamada
 *             ──(% asistencia a llamada)──▶ llamadas efectivas
 *             ──(% cierre)──▶ ventas ──(× ticket)──▶ facturación
 *
 * Funciona en los dos sentidos:
 *   - proyectarDesdeInversion: "tengo este presupuesto, ¿qué facturo?"
 *   - proyectarDesdeFacturacion: "quiero facturar esto, ¿cuánto invierto?"
 *
 * LOS RATIOS POR DEFECTO SALEN DE LOS LANZAMIENTOS REALES DE RUBÉN, no de
 * benchmarks inventados. Cada uno dice de dónde viene y si es un dato
 * verificado o un KPI objetivo que hay que ajustar. Todos son editables.
 */

export type ModoProyeccion = 'facturacion' | 'inversion'

export interface Ratio {
  /** El valor: en € para el CPL, en fracción 0-1 para los porcentajes. */
  valor: number
  /**
   * true  → sale de datos reales de los lanzamientos de El Método.
   * false → es un KPI objetivo aproximado; se muestra marcado y se ajusta.
   */
  verificado: boolean
  /** De dónde sale el número, para enseñarlo bajo el campo. */
  fuente: string
}

export interface Ratios {
  /** Coste por registro al evento, en €. */
  cpl: Ratio
  /** Registro → asistente al evento. */
  pctAsistencia: Ratio
  /** Asistente → aguanta hasta el momento de la oferta. */
  pctRetencion: Ratio
  /** Retenido → reserva una llamada de venta. */
  pctAgendadas: Ratio
  /** Reserva → llamada que de verdad se celebra. */
  pctAsistenciaLlamada: Ratio
  /** Llamada efectiva → venta cerrada. */
  pctCierre: Ratio
}

/**
 * Los defaults. Verificados contra las memorias de lanzamiento:
 *   - CPL:        Abril 10,14€ · Agosto 6,55€ · Octubre 7,32€
 *   - Asistencia: Octubre 419 registros → 19,8% asistieron
 *   - Cierre:     Abril 40% · Mayo 46% · Julio 56% · Agosto 44%
 * Los tres intermedios no se miden todavía con precisión: van como KPI
 * objetivo, elegidos para que la cadena reproduzca el resultado real de
 * Julio (1.600€ → ~5 ventas → 12.500€, ROAS 7,8x).
 */
export const RATIOS_POR_DEFECTO: Ratios = {
  cpl: {
    valor: 7,
    verificado: true,
    fuente: 'Tus lanzamientos: Abril 10,14€ · Agosto 6,55€ · Octubre 7,32€',
  },
  pctAsistencia: {
    valor: 0.2,
    verificado: true,
    fuente: 'Octubre: 419 registros → 19,8% asistió al evento',
  },
  pctRetencion: {
    valor: 0.8,
    verificado: false,
    fuente: 'KPI objetivo. En eventos de 3 días tu retención fue 76-94%; ajústalo a tu evento',
  },
  pctAgendadas: {
    valor: 0.3,
    verificado: false,
    fuente: 'KPI objetivo — ajústalo con tus reservas reales',
  },
  pctAsistenciaLlamada: {
    valor: 0.8,
    verificado: false,
    fuente: 'KPI objetivo — todavía no lo mides aparte',
  },
  pctCierre: {
    valor: 0.48,
    verificado: true,
    fuente: 'Tu cierre histórico: Abril 40% · Mayo 46% · Julio 56% · Agosto 44%',
  },
}

/** El embudo completo, paso a paso. Números en crudo; la UI redondea. */
export interface Embudo {
  inversion: number
  leads: number
  asistentes: number
  retenidos: number
  reservas: number
  llamadas: number
  ventas: number
  facturacion: number
  /** facturación ÷ inversión. null si no hay inversión. */
  roas: number | null
}

/** División segura: si el divisor es 0 (o menos), devuelve 0 en vez de ∞. */
const div = (a: number, b: number): number => (b > 0 ? a / b : 0)

const r = (x: Ratio): number => (Number.isFinite(x.valor) && x.valor > 0 ? x.valor : 0)

/**
 * HACIA DELANTE. "Tengo este presupuesto, ¿qué sale?"
 */
export function proyectarDesdeInversion(
  inversion: number,
  ticket: number,
  ratios: Ratios
): Embudo {
  const inv = Math.max(0, inversion)
  const leads = div(inv, r(ratios.cpl))
  const asistentes = leads * r(ratios.pctAsistencia)
  const retenidos = asistentes * r(ratios.pctRetencion)
  const reservas = retenidos * r(ratios.pctAgendadas)
  const llamadas = reservas * r(ratios.pctAsistenciaLlamada)
  const ventas = llamadas * r(ratios.pctCierre)
  const facturacion = ventas * Math.max(0, ticket)
  return {
    inversion: inv,
    leads,
    asistentes,
    retenidos,
    reservas,
    llamadas,
    ventas,
    facturacion,
    roas: inv > 0 ? facturacion / inv : null,
  }
}

/**
 * HACIA ATRÁS. "Quiero facturar esto, ¿cuánto meto en publicidad?"
 *
 * Sube la cadena al revés desde las ventas necesarias hasta los leads, y
 * de ahí al presupuesto. Si algún ratio es 0, el eslabón se corta y
 * devuelve 0 en vez de infinito (la UI avisará de que falta un dato).
 */
export function proyectarDesdeFacturacion(
  objetivoFacturacion: number,
  ticket: number,
  ratios: Ratios
): Embudo {
  const objetivo = Math.max(0, objetivoFacturacion)
  const ventas = div(objetivo, Math.max(0, ticket))
  const llamadas = div(ventas, r(ratios.pctCierre))
  const reservas = div(llamadas, r(ratios.pctAsistenciaLlamada))
  const retenidos = div(reservas, r(ratios.pctAgendadas))
  const asistentes = div(retenidos, r(ratios.pctRetencion))
  const leads = div(asistentes, r(ratios.pctAsistencia))
  const inversion = leads * r(ratios.cpl)
  const facturacion = ventas * Math.max(0, ticket)
  return {
    inversion,
    leads,
    asistentes,
    retenidos,
    reservas,
    llamadas,
    ventas,
    facturacion,
    roas: inversion > 0 ? facturacion / inversion : null,
  }
}

/** Punto de entrada único: calcula según el modo elegido. */
export function proyectar(
  modo: ModoProyeccion,
  entrada: { inversion?: number; objetivoFacturacion?: number; ticket: number },
  ratios: Ratios = RATIOS_POR_DEFECTO
): Embudo {
  return modo === 'facturacion'
    ? proyectarDesdeFacturacion(entrada.objetivoFacturacion ?? 0, entrada.ticket, ratios)
    : proyectarDesdeInversion(entrada.inversion ?? 0, entrada.ticket, ratios)
}
