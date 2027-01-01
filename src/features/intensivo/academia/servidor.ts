import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'

/**
 * LA ACADEMIA, MONTADA EN EL SERVIDOR.
 *
 * plantilla.html (el simulador) + contenido.js (el contenido, un solo
 * archivo) + lo de esta persona (su progreso, su nombre). Los dos
 * ficheros los escribe cada noche scripts/intensivo-traspasar.mjs.
 *
 * Se sirven detrás del login a propósito: el contenido (y los enlaces
 * de los vídeos cuando estén) no son públicos. Lo que sí es público es
 * el código y las imágenes, en /intensivo-app/.
 */
const CARPETA = path.join(process.cwd(), 'src/features/intensivo/academia')

let enMemoria: { plantilla: string; version: string } | null = null

async function piezas() {
  if (enMemoria && process.env.NODE_ENV === 'production') return enMemoria
  const [plantilla, contenido] = await Promise.all([
    readFile(path.join(CARPETA, 'plantilla.html'), 'utf8'),
    readFile(path.join(CARPETA, 'contenido.js'), 'utf8'),
  ])
  const version = createHash('sha1')
    .update(plantilla)
    .update(contenido)
    // el puente (public/intensivo-app/wildmap*.js) cambia con cada despliegue
    .update(process.env.VERCEL_GIT_COMMIT_SHA ?? String(Date.now()))
    .digest('hex').slice(0, 10)
  const seguro = contenido.replace(/<\/script/gi, '<\\/script')
  enMemoria = {
    version,
    plantilla: plantilla
      .split('/*@@CONTENIDO@@*/').join(seguro)
      .split('@@V@@').join(version),
  }
  return enMemoria
}

export interface DatosAcademia {
  uid: string
  nombre: string
  /** para la ficha de arriba a la derecha */
  nombreCompleto: string
  /** su nombre de verdad, si lo sabemos (vacío si solo hay correo): rellena «¿Cómo te llamas?» */
  nombreReal: string
  email: string
  foto: string | null
  /**
   * Si además es cliente de 11.10K (o admin): la etiqueta de su plan, y
   * la ficha de arriba a la derecha sale igual que en 11.10K. null para
   * quien es solo del Intensivo.
   */
  fichaOnceDiez: { plan: string } | null
  /** sus datos básicos de la ficha de 11.10K (mismos nombres de campo); null si no es de 11.10K */
  fichaSalvaje?: Record<string, string> | null
  programa: string | null
  /** de 11.10K / 11.100K que también compró el Intensivo: hace bienvenida y formulario */
  compraIntensivo?: boolean
  admin: boolean
  /** clave → valor, tal cual lo guardó el simulador. null si no se pudo leer. */
  estado: Record<string, string> | null
  /** cuándo se guardó cada clave (ms), para no subir encima algo más viejo */
  horas: Record<string, number>
  /** la tabla aún no existe: se guarda solo en el navegador hasta que exista */
  sinTabla: boolean
  /** solo admin: ver la academia en otra fecha (?fecha=2027-01-08T12:00) */
  fecha?: string
  /** solo admin: abrir una pantalla concreta (?pantalla=bienvenida) */
  forzar?: string
}

const PUEDE_APLICAR = 'const puedeAplicar = () => retosHechos() === RETOS.length;'
const TODO_CERRADO = 'const TODO_ABIERTO = false;'

export async function htmlAcademia(datos: DatosAcademia): Promise<string> {
  const { plantilla } = await piezas()
  const json = JSON.stringify(datos).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, '')
  const html = plantilla.split('/*@@WM@@*/null').join(json)
  // El panel de Rubén (admin), todo abierto (21 dic 2026): «Solicitar mi
  // plaza» sin esperar a los 4 retos. Solo cambia lo que se pinta: su
  // progreso guardado sigue como está. Si la línea cambia en el simulador,
  // no pasa nada: se queda como para todos.
  // Y sin nada bloqueado (1 ene 2027): ni semanas, ni retos, ni extras,
  // ni bonus, ni fechas. Para los salvajes manda lo que se abre a mano.
  return datos.admin
    ? html.replace(PUEDE_APLICAR, 'const puedeAplicar = () => true;').replace(TODO_CERRADO, 'const TODO_ABIERTO = true;')
    : html
}
