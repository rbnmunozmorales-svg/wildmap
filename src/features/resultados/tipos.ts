/**
 * Los datos crudos de un lanzamiento, tal y como los teclea el alumno.
 *
 * Vive fuera de actions.ts porque ahi rige 'use server' y solo pueden
 * exportarse funciones asincronas.
 *
 * Cadena vacía significa "no lo sé todavía". Los ratios (CPL, ROAS,
 * coste por venta) no estan aqui: los calcula la base de datos a
 * partir de estos numeros.
 */
export interface DatosResultado {
  nombre: string
  fecha_evento: string
  fecha_cierre: string
  estado: string
  inversion_ads: string
  leads: string
  asistentes: string
  llamadas: string
  ventas: string
  facturacion: string
  objetivo_ventas: string
  objetivo_facturacion: string
  notas: string
}
