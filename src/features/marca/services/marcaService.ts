import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'
import { streamTextWithMetodologia } from '@/features/ai/services/callWithMetodologia'
import { ROL_BRANDBOOK } from '../prompts/brandbook'
import { AMPLIACION_BRANDBOOK } from '../prompts/extension'
import { TEJER_HISTORIA } from '../prompts/historia'
import { PUNTOS_20, PUENTE } from '../historia'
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

/**
 * Lo que Marca hereda de Fundamentos.
 *
 * El cliente ideal y la transformación ya se trabajaron en el bloque
 * 3. Volver a pedirlos aquí sería hacerle escribir dos veces lo mismo,
 * y peor: acabaría con dos versiones distintas de su propio cliente.
 */
export interface DeFundamentos {
  avatar: Record<string, unknown> | null
  promesa: string | null
  problema: string | null
  paraQuien: string | null
}

export const getFundamentos = cache(
  async (launchId: string): Promise<DeFundamentos> => {
    const supabase = await createClient()
    const [av, of] = await Promise.all([
      supabase.from('avatars').select('cliente_ideal').eq('launch_id', launchId).maybeSingle(),
      supabase
        .from('ofertas')
        .select('promesa, problema, para_quien_si')
        .eq('launch_id', launchId)
        .maybeSingle(),
    ])

    if (av.error) console.error(`[marca] avatar: ${av.error.message}`)
    if (of.error) console.error(`[marca] oferta: ${of.error.message}`)

    return {
      avatar: (av.data?.cliente_ideal as Record<string, unknown> | null) ?? null,
      promesa: (of.data?.promesa as string | null) ?? null,
      problema: (of.data?.problema as string | null) ?? null,
      paraQuien: (of.data?.para_quien_si as string | null) ?? null,
    }
  },
)

/** ¿Hay material en Fundamentos para trabajar la marca? */
export function hayFundamentos(f: DeFundamentos): boolean {
  return (
    (f.avatar !== null && Object.keys(f.avatar).length > 0) ||
    (f.promesa ?? '').trim() !== ''
  )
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
  fundamentos: DeFundamentos,
  /** Los 5 puntos del 20%, si ya los ha contestado. */
  veinte?: string[],
): Promise<Brandbook> {
  // El cliente ideal y la transformación llegan de Fundamentos, no del
  // formulario. La IA los recibe crudos y los usa; no se le pide a la
  // persona que los reescriba.
  const userPrompt = `Datos de la persona y su marca personal:

${JSON.stringify(respuestas, null, 2)}

SU CLIENTE IDEAL Y SU OFERTA, ya definidos en el bloque de Fundamentos.
Úsalos tal cual, no los contradigas y no inventes otro cliente:

${JSON.stringify(
  {
    clienteIdeal: fundamentos.avatar,
    promesa: fundamentos.promesa,
    problemaQueResuelve: fundamentos.problema,
    paraQuienSi: fundamentos.paraQuien,
  },
  null,
  2,
)}

${
  veinte?.some((v) => v?.trim())
    ? `

SU HISTORIA, contestada punto por punto con la teoría del 20%. De aquí
sale su Factor X: usa estos hechos y no inventes ninguno.
${PUNTOS_20.map((p, i) => `${p.titulo}: ${(veinte[i] ?? '').trim() || '(sin contestar)'}`).join('\n')}`
    : ''
}

Genera ahora el brand book de Instagram con las 13 piezas.`

  const pedir = async (): Promise<Brandbook> => {
    // En flujo a proposito: la respuesta pasa del minuto y sin
    // flujo la conexion se cae. Ver streamTextWithMetodologia.
    const bruto = await streamTextWithMetodologia({
      pdfs: PDFS,
      systemRole: `${ROL_BRANDBOOK}\n\n${AMPLIACION_BRANDBOOK}`,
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

/**
 * Cose los cinco puntos del 20% en una sola historia.
 *
 * Devuelve el texto y NO lo guarda: como todo lo demás aquí, la IA
 * propone y la persona decide.
 */
export async function tejerHistoria(
  veinte: string[],
  puente: string,
  fundamentos: DeFundamentos,
): Promise<string> {
  const respuestas = PUNTOS_20.map((p, i) => ({
    punto: p.titulo,
    queHaceEnElLector: p.funcion,
    pregunta: p.pregunta,
    respuesta: (veinte[i] ?? '').trim() || '(sin contestar)',
  }))

  const userPrompt = `A QUIÉN LE HABLA ESTA HISTORIA, para que las
primeras líneas conecten con sus síntomas:
${JSON.stringify(
  { clienteIdeal: fundamentos.avatar, promesa: fundamentos.promesa },
  null,
  2,
)}

SUS CINCO PUNTOS:
${JSON.stringify(respuestas, null, 2)}

${PUENTE.pregunta}
${puente.trim() || '(sin contestar)'}

Cose esto en una sola historia.`

  // En flujo: la respuesta pasa del minuto y sin flujo la conexión se
  // cae. Ver streamTextWithMetodologia.
  return streamTextWithMetodologia({
    pdfs: [],
    systemRole: TEJER_HISTORIA,
    userPrompt,
    tier: 'sonnet',
  })
}
