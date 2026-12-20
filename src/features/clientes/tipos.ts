/** Un cliente tuyo, tal y como se guarda. */
export interface Cliente {
  id: string
  nombre: string
  email: string
  telefono: string | null
  producto: string
  importe_1: number | null
  fecha_pago_1: string | null
  importe_2: number | null
  fecha_pago_2: string | null
  inicio: string | null
  estado: Estado
  notas: string | null
  usuario_id: string | null
  created_at: string
}

export type Estado = 'nuevo' | 'admitido' | 'activo' | 'completado' | 'baja'

export const ESTADOS: { valor: Estado; texto: string; color: string }[] = [
  { valor: 'nuevo', texto: 'Ha pagado', color: '#8b6215' },
  { valor: 'admitido', texto: 'Admitido', color: '#1a5080' },
  { valor: 'activo', texto: 'Activo', color: '#1a6b4a' },
  { valor: 'completado', texto: 'Completado', color: '#244b4b' },
  { valor: 'baja', texto: 'Baja', color: '#8c2b1f' },
]

/**
 * QUÉ TE COMPRÓ.
 *
 * `Equipo` no es un producto, es la ausencia de uno: la segunda
 * persona del mismo negocio, que entra con su propio correo pero bajo
 * una matrícula que ya está pagada. Tiene su cuenta, su avance y su
 * ficha, pero no suma dinero en ningún sitio.
 *
 * Esto NO va en el desplegable de Estado. El estado es por dónde va
 * (ha pagado, admitido, activo, baja) y un compañero de equipo también
 * puede estar activo o darse de baja. Mezclar las dos cosas en un
 * campo habría roto el dato el día que uno de ellos se fuera.
 */
export const EQUIPO = 'Equipo'

export const PRODUCTOS: { valor: string; texto: string }[] = [
  { valor: '11.10K', texto: '11.10K' },
  { valor: '11.100K', texto: '11.100K' },
  { valor: 'Aura Dorada', texto: 'Aura Dorada' },
  { valor: 'Intensivo Salvaje', texto: 'Intensivo Salvaje' },
  { valor: EQUIPO, texto: 'Equipo, ya pagado por otro' },
]

/** Entra bajo la matrícula de otra persona, así que no cuenta dinero. */
export const esEquipo = (producto: string | null | undefined) => producto === EQUIPO

/** Lo que se calcula y no se guarda: viene de su cuenta. */
export interface ClienteVivo extends Cliente {
  /** Lo que lleva facturado, de lo que él mete en Post lanzamiento. */
  facturado: number | null
  /** Cuántos lanzamientos ha cerrado. Con el facturado, da su insignia. */
  lanzamientos: number
  /** Días desde su última entrada. null si nunca ha entrado. */
  diasSinEntrar: number | null
  /** En qué semana del programa va, contando desde `inicio`. */
  semana: number | null
  /** El día que se le cumplen las once semanas. */
  fin: string | null
  /** Ya pasó los 10.000€ y el segundo pago sigue sin cobrar. */
  tocaCobrar: boolean
}

export const SEMANAS_DEL_PROGRAMA = 11

/** El umbral que dispara el segundo pago de 11.10K. */
export const UMBRAL_SEGUNDO_PAGO = 10000
