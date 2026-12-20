import type { Leccion } from '@/features/formacion/modulos'
import type { ClaveApertura } from './calendario'
import { claveAbierta } from './calendario'

/**
 * LA FORMACIÓN DEL INTENSIVO SALVAJE · los módulos.
 *
 * Mismo molde de lección que la academia de 11.10K (`Leccion`), así que
 * el aula se reutiliza tal cual. Pero esto es OTRO programa: el cliente
 * de 11.10K no ve nada de esto; solo quien tiene programa='intensivo'.
 *
 * ⛔ LAS LECCIONES VAN VACÍAS A PROPÓSITO. Los títulos, los enlaces de
 * YouTube y las plantillas los pasa Rubén. No se inventa ninguno. Cada
 * módulo lleva en su comentario qué contendrá, para rellenarlo sin
 * dudar en cuanto lleguen los enlaces.
 *
 * Para añadir una lección (cuando lleguen los datos):
 *   { titulo: '…', youtube: 'ID', texto: '…', recurso: { texto, url } }
 * y para el directo del módulo:
 *   { titulo: 'Directo N en vivo', youtube: 'ID', directo: true }
 *
 * REGLA DEL INTENSIVO: una lección sin `youtube` NO se muestra (se
 * filtra antes de pintar). Así un módulo recién abierto no enseña
 * huecos: enseña lo que ya está grabado y nada más.
 *
 * NO va aquí nada de la Expedición Salvaje (altitud, sellos, bitácora):
 * Rubén la ha aparcado.
 */

export interface ModuloIntensivo {
  id: string
  nombre: string
  /** Qué se trabaja aquí, en una línea. */
  proposito: string
  /** Cuándo se abre: al entrar o tras un directo. Fechas en calendario.ts */
  abre: ClaveApertura
  lecciones: Leccion[]
}

export const MODULOS_INTENSIVO: ModuloIntensivo[] = [
  {
    // Vídeo 0. Lo primero que ve al entrar, antes del primer directo.
    id: 'enhorabuena',
    nombre: 'Enhorabuena',
    proposito: 'Bienvenida al Intensivo y cómo aprovecharlo.',
    abre: 'entrada',
    // CONTENIDO: el vídeo 0 de enhorabuena/bienvenida de Rubén.
    lecciones: [],
  },
  {
    // Módulo 1 + Directo 1 (30 dic).
    id: 'mentalidad',
    nombre: 'Mentalidad y fundamentos',
    proposito: 'Mentalidad, el reto de la semana y los fundamentos de marca.',
    abre: 'd1',
    // CONTENIDO: vídeos de mentalidad + reto de la semana + fundamentos
    // de marca + Directo 1 en vivo (directo: true).
    lecciones: [],
  },
  {
    // Los Extras se abren con el Módulo 1 (tras el Directo 1).
    id: 'extras',
    nombre: 'Extras',
    proposito: 'Herramientas sueltas: CapCut, edición con IA, ideas y ganchos.',
    abre: 'd1',
    // CONTENIDO: CapCut, edición con IA, plantilla de ideas de contenido,
    // ganchos descargables, y lo que Rubén quiera añadir aquí.
    lecciones: [],
  },
  {
    // Módulo 2 + Directo 2 (7 ene).
    id: 'comunicacion',
    nombre: 'Comunicación y Reels',
    proposito: 'Profesionalizar el perfil, grabar los 3 vídeos y storytelling.',
    abre: 'd2',
    // CONTENIDO: profesionalizar el perfil + reto de grabar los 3 vídeos
    // fijados + claridad del mensaje y storytelling + Directo 2 en vivo.
    lecciones: [],
  },
  {
    // Módulo 3 + Directo 3 (14 ene).
    id: 'youtube',
    nombre: 'YouTube y estrategia',
    proposito: 'Subir 3 vídeos a YouTube y crear un lead magnet para captar.',
    abre: 'd3',
    // CONTENIDO: reto de subir 3 vídeos a YouTube + cómo crear y entregar
    // un lead magnet para captar desde YouTube + Directo 3 en vivo.
    lecciones: [],
  },
  {
    // Módulo final + Directo 4 (20 ene).
    id: 'stories',
    nombre: 'Stories y sistema de contenido',
    proposito: '11 vídeos en 11 días, stories y plantilla para vender el lead magnet.',
    abre: 'd4',
    // CONTENIDO: reto de 11 vídeos en 11 días con plantillas (tipo de
    // vídeo, guion, música) + reto de historias + plantilla para vender
    // el lead magnet con stories + Directo 4 en vivo.
    lecciones: [],
  },
  {
    // Bonus. Fecha de apertura PROVISIONAL en calendario.ts (D4 o 31 ene).
    id: 'bonus',
    nombre: 'Bonus',
    proposito: 'El extra del final del Intensivo.',
    abre: 'bonus',
    // CONTENIDO: el bonus que decida Rubén.
    lecciones: [],
  },
]

export const buscarModuloIntensivo = (id: string) =>
  MODULOS_INTENSIVO.find((m) => m.id === id)

/** Solo las lecciones ya grabadas: una lección sin vídeo no se muestra. */
export const leccionesVisibles = (m: ModuloIntensivo) =>
  m.lecciones.filter((l) => l.youtube)

/** ¿Puede este módulo abrirse ya, según el calendario? */
export const moduloIntensivoAbierto = (m: ModuloIntensivo, ahora: Date = new Date()) =>
  claveAbierta(m.abre, ahora)
