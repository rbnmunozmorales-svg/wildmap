/**
 * SCS · TIPOS.
 *
 * Un tipo por tabla, todo en un archivo. Cuando una categoria pida su
 * propia forma cerrada, se saca a un tipo especifico. Antes es
 * prematuro y solo estorba.
 */

// Categorias del brand brain. El backend acepta cualquier string por
// flexibilidad, pero solo estos 11 se muestran en la UI y se generan
// desde el auto poblado.
export type SCSCategoria =
  | 'identidad'
  | 'historia'
  | 'creencia'
  | 'anticreencia'
  | 'valor'
  | 'error'
  | 'resultado'
  | 'framework'
  | 'frase'
  | 'cliente_ideal'
  | 'oferta'

export const CATEGORIAS: { key: SCSCategoria; nombre: string; que: string }[] = [
  { key: 'identidad',      nombre: 'Identidad',      que: 'Quien soy, que hago, por que' },
  { key: 'historia',       nombre: 'Historias',      que: 'Experiencias reales vividas' },
  { key: 'creencia',       nombre: 'Creencias',      que: 'Lo que creo profundamente' },
  { key: 'anticreencia',   nombre: 'Anticreencias',  que: 'Lo que rechazo del mercado' },
  { key: 'valor',          nombre: 'Valores',        que: 'Que significa cada valor en decisiones reales' },
  { key: 'error',          nombre: 'Errores',        que: 'Errores reales y su aprendizaje' },
  { key: 'resultado',      nombre: 'Resultados',     que: 'Casos y transformaciones verificadas' },
  { key: 'framework',      nombre: 'Frameworks',     que: 'Metodos, procesos y reglas propias' },
  { key: 'frase',          nombre: 'Frases',         que: 'Como hablo, palabras que uso y palabras vetadas' },
  { key: 'cliente_ideal',  nombre: 'Cliente ideal',  que: 'A quien ayudo, que piensa, que teme, que desea' },
  { key: 'oferta',         nombre: 'Ofertas',        que: 'Productos y servicios con su promesa y mecanismo' },
]

// Funcion psicologica de cada dia de la semana. Fijas, no se
// deciden cada semana. Ver spec, seccion 8.
export type SCSFuncion =
  | 'identificacion'
  | 'ruptura'
  | 'autoridad'
  | 'prueba'
  | 'conexion'
  | 'deseo'
  | 'conversion'

export const FUNCIONES_POR_DIA: { dia: number; funcion: SCSFuncion; creencia: string; nombre: string }[] = [
  { dia: 1, funcion: 'identificacion', nombre: 'Identificación', creencia: 'Esta persona me entiende' },
  { dia: 2, funcion: 'ruptura',        nombre: 'Ruptura',        creencia: 'Nunca lo habia visto asi' },
  { dia: 3, funcion: 'autoridad',      nombre: 'Autoridad',      creencia: 'Esta persona sabe de lo que habla' },
  { dia: 4, funcion: 'prueba',         nombre: 'Prueba',         creencia: 'Esto no es teoria' },
  { dia: 5, funcion: 'conexion',       nombre: 'Conexión',       creencia: 'Confio en esta persona' },
  { dia: 6, funcion: 'deseo',          nombre: 'Deseo',          creencia: 'Yo quiero conseguir eso' },
  { dia: 7, funcion: 'conversion',     nombre: 'Conversión',     creencia: 'Quiero saber como puede ayudarme' },
]

// Una pieza del brand brain. contenido es libre por diseño, cada
// categoria lo llena a su manera pero sin obligarnos a fijar campos.
export interface SCSBrain {
  id: string
  ficha_id: string
  categoria: SCSCategoria | string
  titulo: string
  contenido: Record<string, unknown>
  fuente: 'manual' | 'auto-populated' | 'experiencia' | 'feedback' | string
  tags: string[]
  peso: number
  created_at: string
  updated_at: string
}

export interface SCSIdea {
  id: string
  ficha_id: string
  idea: string
  tema: string | null
  creencia: string | null
  fuente: string | null
  brain_id: string | null
  tipo_psicologico: SCSFuncion | null
  prioridad: number
  usada: boolean
  usada_en_semana: string | null
  fecha_ultimo_uso: string | null
  created_at: string
}

export interface SCSSemana {
  id: string
  ficha_id: string
  anio: number
  semana: number
  generada_at: string
  notas: string | null
}

export interface SCSPieza {
  id: string
  semana_id: string
  dia: number
  funcion: SCSFuncion
  idea: string
  creencia: string
  hook: string
  guion: string[]
  cierre: string | null
  historia_id: string | null
  creencia_id: string | null
  estado: 'generado' | 'publicado' | 'descartado'
  publicado_at: string | null
  metricas: Record<string, unknown>
  created_at: string
}

export interface SCSFeedback {
  id: string
  pieza_id: string
  tipo: 'me_gusta' | 'no_soy_yo'
  motivo: string | null
  elemento: 'lenguaje' | 'hook' | 'tono' | 'estructura' | 'perspectiva' | 'intensidad' | null
  created_at: string
}

// La semana completa que se muestra en la UI. Junta semana + sus 7 piezas.
export interface SCSSemanaCompleta extends SCSSemana {
  piezas: SCSPieza[]
}

// Resumen del brand brain para el UI. Contador por categoria + ultimo
// updated_at, para saber si esta vivo.
export interface SCSBrainResumen {
  categoria: SCSCategoria | string
  total: number
  ultima_actualizacion: string | null
}
