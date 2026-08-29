import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'
import { streamTextWithMetodologia } from '@/features/ai/services/callWithMetodologia'
import { ROL_BRANDBOOK } from '../prompts/brandbook'
import { esquemaBrandbook, esCoherente, type Brandbook, type EleccionesMarca } from '../esquema'
import type { RespuestasMarca } from '../formulario'

/**
 * Los PDFs de la metodología que alimentan el brand book.
 *
 * Van en el bloque cacheado del system message, así que la primera
 * generación del día los paga y las siguientes cuestan un 10%.
 */
const PDFS = [
  '22_📜 Brand Book SALVAJE.pdf',
  '10_📜 Profesionaliza Tu Perfil.pdf',
  '12_📜 Reto de Marca SALVAJE.pdf',
] as const

/**
 * Saca el objeto JSON de la respuesta.
 *
 * La forma se pide en el prompt y no con la salida estructurada del
 * SDK: la API rechaza `minItems` distinto de 0 o 1, y el modo
 * estructurado corta la conexión en esta llamada. Así lo hacía la
 * herramienta original de Rubén, que llevaba meses en producción.
 *
 * A veces el modelo envuelve el JSON en un bloque de código o añade
 * una frase antes. Por eso se limpia y, si hace falta, se recorta
 * entre la primera llave y la última.
 */
function extraerJSON(texto: string): unknown {
  const limpio = texto
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim()

  try {
    return JSON.parse(limpio)
  } catch {
    const ini = limpio.indexOf('{')
    const fin = limpio.lastIndexOf('}')
    if (ini < 0 || fin <= ini) {
      throw new Error('La IA no devolvió un JSON reconocible')
    }
    return JSON.parse(limpio.slice(ini, fin + 1))
  }
}

export interface EstadoMarca {
  respuestas: RespuestasMarca | null
  brandbook: Brandbook | null
  elecciones: EleccionesMarca | null
}

export const getMarca = cache(async (launchId: string): Promise<EstadoMarca> => {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('brand_identity')
    .select('respuestas, brandbook, elecciones')
    .eq('launch_id', launchId)
    .maybeSingle()

  if (error) {
    console.error(`[marca] no se pudo leer la identidad: ${error.message}`)
  }

  return {
    respuestas: (data?.respuestas as RespuestasMarca | null) ?? null,
    brandbook: (data?.brandbook as Brandbook | null) ?? null,
    elecciones: (data?.elecciones as EleccionesMarca | null) ?? null,
  }
})

/**
 * Pide el brand book a la IA.
 *
 * Devuelve el objeto, NO lo guarda. Guardar es una decisión de quien
 * llama, para que una regeneración no pueda pisar lo que el alumno ya
 * había elegido.
 */
export async function generarBrandbook(
  respuestas: RespuestasMarca,
): Promise<Brandbook> {
  const userPrompt = `Datos de la persona y su marca personal:

${JSON.stringify(respuestas, null, 2)}

Genera ahora el brand book de Instagram.`

  const pedir = async (): Promise<Brandbook> => {
    // En flujo a proposito: la respuesta pasa del minuto y sin
    // flujo la conexion se cae. Ver streamTextWithMetodologia.
    const bruto = await streamTextWithMetodologia({
      pdfs: PDFS,
      systemRole: ROL_BRANDBOOK,
      userPrompt,
      tier: 'sonnet',
    })
    return esquemaBrandbook.parse(extraerJSON(bruto))
  }

  // Los números exactos (3 pilares, 6 destacadas, 5 roles con 3
  // colores) no caben en el esquema: la API de salida estructurada no
  // acepta minItems distinto de 0 o 1. Se piden en el prompt y se
  // comprueban aquí. Si sale torcido, se reintenta una vez antes que
  // pintar una pantalla coja.
  const primero = await pedir()
  const falla = esCoherente(primero)
  if (!falla) return primero

  console.warn(`[marca] primer intento incoherente (${falla}), reintentando`)
  const segundo = await pedir()
  const falla2 = esCoherente(segundo)
  if (falla2) throw new Error(`La IA devolvió un brand book incompleto: ${falla2}`)
  return segundo
}
