/** Las dos salas de directos que hay. */
export type Programa = '11.10k' | 'aura'

export const PROGRAMAS: Record<Programa, { nombre: string; ruta: string }> = {
  '11.10k': { nombre: 'Directos 11.10K', ruta: '/directos' },
  aura: { nombre: 'Directos Aura Dorada', ruta: '/directos/aura' },
}

export interface Directo {
  id: string
  programa: Programa
  titulo: string
  fecha: string
  /** El id del vídeo, no la URL. */
  youtube: string | null
  resumen: string | null
  publicado: boolean
}

export const DIRECTO_VACIO = {
  titulo: '',
  fecha: new Date().toISOString().slice(0, 10),
  youtube: '',
  resumen: '',
}
