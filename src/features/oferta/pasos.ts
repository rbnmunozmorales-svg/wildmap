/**
 * LOS 11 PASOS DE LA OFERTA ROMPE-MERCADOS
 *
 * La estructura que Rubén enseña en el Día 2 de El Método.
 * Fuente: `Producto/1. EL METODO/dia-2.html`
 *
 * Este fichero NO lleva 'use server' a propósito: ahí solo pueden
 * exportarse funciones asíncronas, nunca constantes ni listas.
 */
import type { OfertaBlock } from './services/ofertaService'

export interface PasoOferta {
  numero: number
  campo: OfertaBlock
  titulo: string
  ayuda: string
  /** true mientras no tenga generador de IA propio (escribir desde cero). */
  sinIA?: boolean
  /**
   * true en los pasos que NO llevan el boton de bajar a tierra.
   *
   * Son cuatro y por el mismo motivo: no hay nada que persuadir en
   * ellos. El nombre y los entregables son datos, el valor es una
   * cifra, y la llamada a la accion son instrucciones. Meter deseo ahi
   * solo lo emborrona.
   */
  sinSugerencia?: boolean
}

export const PASOS_OFERTA: PasoOferta[] = [
  {
    numero: 1,
    campo: 'nombres_alternativos',
    sinSugerencia: true,
    titulo: 'Alternativas de nombre',
    ayuda: 'Tres opciones para tu método o formación. Una por línea.',
    sinIA: true,
  },
  {
    numero: 2,
    campo: 'promesa',
    titulo: 'La promesa',
    ayuda: 'El antes y el después. Medible y con plazo. Nada de "transformación profunda".',
  },
  {
    numero: 3,
    campo: 'beneficios',
    titulo: 'Beneficios claros',
    ayuda: 'Lo que se lleva tu cliente, traducido a su vida real. Uno por línea.',
    sinIA: true,
  },
  {
    numero: 4,
    campo: 'para_quien_si',
    titulo: 'Es para ti si…',
    ayuda: 'Filtra antes de vender. Atrae a los buenos. Uno por línea.',
    sinIA: true,
  },
  {
    numero: 4,
    campo: 'para_quien_no',
    titulo: 'No es para ti si…',
    ayuda: 'Espanta a los demás. Sin miedo. Uno por línea.',
    sinIA: true,
  },
  {
    numero: 5,
    campo: 'entregables',
    sinSugerencia: true,
    titulo: 'Entregables · qué incluye el programa',
    ayuda:
      'Los formatos con los que lo entregas, no los módulos. Sesiones en directo, academia online, acompañamiento, talleres. Cada uno con lo que valdría suelto: de aquí sale el desglose del paso 7 y una diapositiva por entregable.',
  },
  {
    numero: 6,
    campo: 'bonus',
    titulo: 'Los 2 bonus',
    ayuda:
      'Añades algo bueno por decidir. Cada bonus vale por sí solo lo mismo o más que la formación entera, y resuelve una objeción concreta. No son extras al azar. Con su precio: entran en el primer anclaje y salen del segundo.',
    sinIA: true,
  },
  {
    numero: 7,
    campo: 'valor_real',
    sinSugerencia: true,
    titulo: 'Desglose de entregables con precios',
    ayuda:
      'Se suma solo con los precios de los pasos 5 y 6. Aquí solo escribes lo que cuesta de verdad.',
    sinIA: true,
  },
  {
    numero: 8,
    campo: 'garantia',
    titulo: 'La garantía',
    ayuda:
      'Le quitas algo malo de encima: el riesgo. Cuanto más lo asumas tú, más fácil el sí.',
  },
  {
    numero: 9,
    campo: 'bonus_accion_rapida',
    titulo: 'Bonus de acción rápida',
    ayuda:
      'Lo que pierde si no decide ahora. Para quien se decide en las primeras 48 horas. Urgencia real, nunca fabricada.',
    sinIA: true,
  },
  {
    numero: 10,
    campo: 'antiventa',
    titulo: 'Antiventa',
    ayuda:
      'Tú no vendes a todos, eliges con quién trabajas. Las formaciones mediocres aceptan a cualquiera. Las premium seleccionan.',
    sinIA: true,
  },
  {
    numero: 11,
    campo: 'cta',
    sinSugerencia: true,
    titulo: 'Tu llamada a la acción',
    ayuda: 'Dónde agendan contigo, y qué tienen que hacer exactamente.',
  },
]

/**
 * CUÁNTOS PASOS SON DE VERDAD: ONCE.
 *
 * La lista tiene DOCE tarjetas porque el paso 4 son dos, "es para ti
 * si" y "no es para ti si", y cada una se escribe en su casilla. Pero
 * el paso es uno.
 *
 * Contar tarjetas en vez de pasos es lo que hacía que a una clienta le
 * saliera "te quedan 12 pasos" en una oferta de once.
 */
export const TOTAL_PASOS = new Set(PASOS_OFERTA.map((p) => p.numero)).size

/** Cuántos PASOS distintos hay sin terminar, de una lista de tarjetas. */
export const pasosQueFaltan = (tarjetas: { numero: number }[]) =>
  new Set(tarjetas.map((t) => t.numero)).size
