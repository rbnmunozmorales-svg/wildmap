'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type { LaunchContext } from '@/features/ai/types'
import type { LanzadorAnswers, IkigaiAnswers } from '@/features/onboarding/types'
import {
  generateHeadline,
  generateProblema,
  generateSolucion,
  generateIncluye,
  generateEscasezUrgenciaGarantia,
  generateNombreEvento,
  generateCta,
} from '@/features/oferta/prompts'
import { streamTextWithMetodologia } from '@/features/ai/services/callWithMetodologia'
import { BAJAR_A_TIERRA, INTENCION_POR_CAMPO } from '../prompts/bajarATierra'
import { LOS_4_INGREDIENTES } from '../prompts/ingredientes'
import { LOS_4_MOTORES_PERSUASION } from '../prompts/persuasion'
import { escribirPartidas, comoJson, type Partida } from '../precios'

/**
 * LOS 11 PASOS DE LA OFERTA ROMPE-MERCADOS
 *
 * Es la estructura real que Ruben enseña en el Dia 2 de El Metodo.
 * Sustituye a los 8 bloques heredados de la version anterior, que se
 * dejaban fuera siete pasos, justo los que construyen valor
 * percibido: los bonus, el anclaje de precio y la antiventa.
 *
 * Fuente: `Producto/1. EL METODO/dia-2.html`
 */
export type OfertaBlock =
  | 'nombres_alternativos'   //  1
  | 'promesa'                //  2
  | 'beneficios'             //  3
  | 'para_quien_si'          //  4
  | 'para_quien_no'          //  4
  | 'entregables'            //  5
  | 'bonus'                  //  6
  | 'valor_real'             //  7  (texto, con el desglose del anclaje)
  | 'garantia'               //  8
  | 'bonus_accion_rapida'    //  9
  | 'antiventa'              // 10
  | 'cta'                    // 11
  // ---- heredados, siguen existiendo porque los leen las landings,
  // las slides y los generadores de IA. No se muestran en la pantalla.
  | 'headline'
  | 'problema'
  | 'solucion'
  | 'incluye'
  | 'escasez_urgencia_garantia'
  | 'nombre_evento'

async function loadContextForLaunch(launchId: string): Promise<LaunchContext> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('No autenticado')

  const { data: launch } = await supabase
    .from('launches')
    .select('*')
    .eq('id', launchId)
    .eq('owner_id', user.id)
    .single()
  if (!launch) throw new Error('Lanzamiento no encontrado')

  const { data: onboarding } = await supabase
    .from('onboarding_answers')
    .select('profile_type, answers')
    .eq('launch_id', launchId)
    .maybeSingle()

  const base: LaunchContext = {
    profile_type: launch.profile_type,
    nombre_proyecto: launch.name,
    event_name: launch.event_name ?? undefined,
    event_promise: launch.event_promise ?? undefined,
    event_duration_days: launch.event_duration_days ?? undefined,
    event_date: launch.event_date ?? undefined,
    precio_final: launch.price_final ?? undefined,
    cart_open_days: launch.cart_open_days ?? undefined,
    tono: 'cercano_divertido',
  }

  // Sin respuestas de onboarding, la IA se quedaba solo con el nombre
  // del lanzamiento y contestaba "necesito mas informacion". Pero los
  // datos SI existen, en avatar, oferta y producto. Se leen de ahi.
  if (!onboarding) {
    const [{ data: avatar }, { data: producto }, { data: ofertaActual }] =
      await Promise.all([
        supabase.from('avatars').select('cliente_ideal').eq('launch_id', launchId).maybeSingle(),
        supabase
          .from('products')
          .select('tipo, nombre, resultado_prometido, para_quien, que_incluye, duracion_programa')
          .eq('launch_id', launchId)
          .maybeSingle(),
        supabase
          .from('ofertas')
          .select('promesa, beneficios, entregables, para_quien_si')
          .eq('launch_id', launchId)
          .maybeSingle(),
      ])

    const ci = avatar?.cliente_ideal as
      | { contexto?: string; dolores?: string[]; sueños?: string[] }
      | null

    const avatarBreve = ci
      ? [
          ci.contexto,
          ci.dolores?.length ? `Le duele: ${ci.dolores.join('. ')}` : '',
          ci.sueños?.length ? `Quiere: ${ci.sueños.join('. ')}` : '',
        ]
          .filter(Boolean)
          .join(' ')
      : undefined

    return {
      ...base,
      producto_tipo: producto?.tipo ?? undefined,
      producto_nombre: producto?.nombre ?? undefined,
      avatar_breve: avatarBreve || ofertaActual?.para_quien_si || undefined,
      resultado_prometido:
        producto?.resultado_prometido ?? ofertaActual?.promesa ?? '',
      que_incluye:
        producto?.que_incluye ?? ofertaActual?.entregables ?? undefined,
      nicho: producto?.para_quien ?? undefined,
    }
  }

  if (onboarding.profile_type === 'lanzador') {
    const l = onboarding.answers as Partial<LanzadorAnswers>
    return {
      ...base,
      producto_tipo: l.tipo_producto,
      producto_nombre: l.product_name,
      resultado_prometido: l.resultado_prometido ?? '',
      para_quien: l.para_quien ?? '',
      que_incluye: l.que_incluye ?? '',
      tono: l.tono ?? base.tono,
      duracion_programa: l.duracion_programa,
      periodicidad: l.periodicidad,
      num_sesiones: l.num_sesiones,
      modalidad: l.modalidad,
      num_plazas: l.num_plazas,
      precio_mensual: l.precio_mensual,
      color_primario: l.color_primario,
      color_secundario: l.color_secundario,
      tipografia: l.tipografia,
      proposito: l.proposito,
      valores: l.valores,
      enemigo_comun: l.enemigo_comun,
      factor_x: l.factor_x,
      nicho: l.para_quien ?? '',
      avatar_breve: l.para_quien ?? '',
    }
  }

  const i = onboarding.answers as Partial<IkigaiAnswers>
  return {
    ...base,
    nicho: i.habilidad_piden_ayuda ?? '',
    avatar_breve: i.mision_yo_pasado ?? '',
    resultado_prometido: i.mercado_resultado_30_90 ?? '',
    ikigai_summary: Object.values(i).filter(Boolean).join(' | '),
  }
}

/**
 * Carga la oferta del lanzamiento. Si algún bloque está vacío
 * (headline / problema / solucion / incluye / escasez_urgencia_garantia
 * / nombre_evento / cta), lo genera con IA EN PARALELO y persiste.
 *
 * Esta función se llama desde page.tsx → en la primera visita el
 * usuario espera ~15-30s mientras se generan todos los bloques.
 * En visitas siguientes lee de DB y es instantáneo.
 *
 * Mismo patrón que loadOrGenerateCaptacion en captacionService.ts.
 *
 * Si la IA falla para algún bloque (OpenRouter/Anthropic sin
 * créditos, timeout, etc.), ese bloque queda vacío — el resto se
 * persiste igualmente y el usuario puede pulsar Regenerar luego.
 */
export async function loadOrGenerateOferta(
  launchId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) throw new Error('No autenticado')

    // Asegura que existe una fila en `ofertas` para este launch
    const { data: existing } = await supabase
      .from('ofertas')
      .select('*')
      .eq('launch_id', launchId)
      .maybeSingle()

    if (!existing) {
      await supabase.from('ofertas').insert({ launch_id: launchId })
    }

    // ¿Qué bloques faltan?
    type ExistingRow = {
      headline?: string | null
      problema?: string | null
      solucion?: string | null
      incluye?: unknown
      escasez_urgencia_garantia?: string | null
      nombre_evento?: string | null
      cta?: string | null
    }
    const row = (existing ?? {}) as ExistingRow
    const isEmpty = (v: unknown) =>
      v === null || v === undefined || (typeof v === 'string' && v.trim() === '')
    const incluyeEmpty =
      !row.incluye || (Array.isArray(row.incluye) && row.incluye.length === 0)

    const todo: OfertaBlock[] = []
    if (isEmpty(row.headline)) todo.push('headline')
    if (isEmpty(row.problema)) todo.push('problema')
    if (isEmpty(row.solucion)) todo.push('solucion')
    if (incluyeEmpty) todo.push('incluye')
    if (isEmpty(row.escasez_urgencia_garantia))
      todo.push('escasez_urgencia_garantia')
    if (isEmpty(row.nombre_evento)) todo.push('nombre_evento')
    if (isEmpty(row.cta)) todo.push('cta')

    // Nada que generar — todo ya está
    if (todo.length === 0) return { success: true }

    // Generamos los bloques pendientes en paralelo. Cada uno con su
    // try/catch para que un fallo de un bloque no rompa los demás.
    const ctx = await loadContextForLaunch(launchId)

    const results = await Promise.all(
      todo.map(async (block): Promise<Record<string, unknown> | null> => {
        try {
          switch (block) {
            case 'headline':
              return { headline: await generateHeadline(ctx) }
            case 'problema':
              return { problema: await generateProblema(ctx) }
            case 'solucion':
              return { solucion: await generateSolucion(ctx) }
            case 'incluye':
              return { incluye: await generateIncluye(ctx) }
            case 'escasez_urgencia_garantia':
              return {
                escasez_urgencia_garantia:
                  await generateEscasezUrgenciaGarantia(ctx),
              }
            case 'nombre_evento': {
              const ne = await generateNombreEvento(ctx)
              return { nombre_evento: ne.principal }
            }
            case 'cta': {
              const cta = await generateCta(ctx)
              return {
                cta: `${cta.texto_boton}\n\n${cta.microcopy_debajo}`,
              }
            }
          }
        } catch (e) {
          console.error(`[loadOrGenerateOferta] bloque ${block} falló`, e)
          return null
        }
        return null
      })
    )

    // Mergemos los resultados que sí tuvieron éxito en UN solo update
    const update = results
      .filter((r): r is Record<string, unknown> => r !== null)
      .reduce((acc, r) => ({ ...acc, ...r }), {})

    if (Object.keys(update).length > 0) {
      const { error } = await supabase
        .from('ofertas')
        .upsert({ launch_id: launchId, ...update }, { onConflict: 'launch_id' })
      if (error) throw error
    }

    revalidatePath('/mi-lanzamiento/oferta')
    return { success: true }
  } catch (e) {
    return {
      success: false,
      error: e instanceof Error ? e.message : 'Error desconocido',
    }
  }
}

/**
 * Genera una SUGERENCIA para un paso. NO la guarda.
 *
 * Antes esta funcion escribia directamente en la base de datos y se
 * cargaba lo que el usuario tenia escrito. El 28 ago 2026 le borro a
 * Ruben su promesa y la sustituyo por un mensaje de la IA pidiendo mas
 * contexto. Eso es perdida de datos, y no se admite.
 *
 * Ahora devuelve el texto y decide el usuario: aceptar o descartar.
 * Si descarta, lo suyo no se ha tocado en ningun momento.
 */
export async function regenerateOfertaBlock(
  launchId: string,
  block: OfertaBlock
): Promise<{ success: boolean; texto?: string; error?: string }> {
  try {
    const ctx = await loadContextForLaunch(launchId)

    let texto = ''

    switch (block) {
      case 'promesa':
      case 'headline':
        texto = await generateHeadline(ctx)
        break
      case 'problema':
        texto = await generateProblema(ctx)
        break
      case 'solucion':
        texto = await generateSolucion(ctx)
        break
      case 'entregables':
      case 'incluye': {
        const items = await generateIncluye(ctx)
        texto = (items as Array<{ item?: string } | string>)
          .map((i) => (typeof i === 'string' ? i : i.item ?? ''))
          .filter(Boolean)
          .join('\n')
        break
      }
      case 'garantia':
      case 'escasez_urgencia_garantia':
        texto = await generateEscasezUrgenciaGarantia(ctx)
        break
      case 'nombre_evento': {
        const ne = await generateNombreEvento(ctx)
        texto = ne.principal
        break
      }
      case 'cta': {
        const cta = await generateCta(ctx)
        texto = `${cta.texto_boton}\n\n${cta.microcopy_debajo}`
        break
      }
      default:
        return {
          success: false,
          error:
            'Este paso todavía no tiene generador propio. Escríbelo tú y guárdalo.',
        }
    }

    if (!texto || texto.trim().length === 0) {
      return { success: false, error: 'La IA no devolvió nada. Vuelve a intentarlo.' }
    }

    return { success: true, texto }
  } catch (e) {
    return {
      success: false,
      error: e instanceof Error ? e.message : 'Error desconocido',
    }
  }
}

/**
 * Coge lo que la persona HA ESCRITO y lo baja a tierra.
 *
 * No es lo mismo que `regenerateOfertaBlock`, que escribe desde cero.
 * Aquí se parte de su texto y se traduce de característica a deseo,
 * respetando su voz. Es lo que hace que un bonus deje de ser "un
 * taller de ventas" y pase a ser "haz que todos quieran comprarte sin
 * perseguir clientes".
 *
 * Devuelve el texto y NO lo guarda: la IA propone, la persona acepta.
 */
export async function sugerirVentaBlock(
  launchId: string,
  block: OfertaBlock,
  escrito: string
): Promise<{ success: boolean; texto?: string; error?: string }> {
  try {
    const ctx = await loadContextForLaunch(launchId)
    const intencion =
      INTENCION_POR_CAMPO[block] ?? 'Baja a tierra este texto de la oferta.'

    const userPrompt = `SU OFERTA, para que no te salgas de lo que de verdad vende:
${JSON.stringify(
  {
    promesa: ctx.resultado_prometido ?? ctx.event_promise,
    clienteIdeal: ctx.avatar_breve ?? ctx.para_quien ?? ctx.nicho,
    transformacion: ctx.event_transformation,
    factorX: ctx.factor_x,
    enemigoComun: ctx.enemigo_comun,
  },
  null,
  2
)}

QUÉ CAMPO ESTÁS BAJANDO A TIERRA:
${intencion}

LO QUE HA ESCRITO ESTA PERSONA:
${escrito.trim() ? escrito : '(está vacío, escribe una primera versión)'}

Devuelve solo el texto sugerido.`

    const texto = await streamTextWithMetodologia({
      pdfs: [],
      systemRole: `${BAJAR_A_TIERRA}\n\n${LOS_4_INGREDIENTES}\n\n${LOS_4_MOTORES_PERSUASION}`,
      userPrompt,
      tier: 'sonnet',
    })

    const limpio = texto
      .trim()
      .replace(/^```[a-z]*\s*/i, '')
      .replace(/```\s*$/i, '')
      .replace(/^["'«»]+|["'«»]+$/g, '')
      .trim()

    if (!limpio) {
      return { success: false, error: 'La IA no devolvió nada. Vuelve a intentarlo.' }
    }
    return { success: true, texto: limpio }
  } catch (e) {
    return {
      success: false,
      error: e instanceof Error ? e.message : 'Error desconocido',
    }
  }
}

export async function saveOfertaBlock(
  launchId: string,
  block: OfertaBlock,
  value: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('No autenticado')

    /**
     * UPSERT, NUNCA UPDATE. Esto costó el trabajo de una clienta.
     *
     * Un `update ... where launch_id = X` sobre una fila que NO EXISTE
     * no da error: afecta a cero filas y devuelve que todo ha ido bien.
     * La pantalla decía "guardado", el texto seguía en pantalla porque
     * vivía en el navegador, y al refrescar no había nada. Una clienta
     * rellenó los once pasos, refrescó y los perdió todos.
     *
     * Y la fila no existía porque solo se creaba al usar la generación
     * con IA. Quien empezaba escribiendo a mano, escribía al vacío.
     *
     * Con upsert, si no hay fila se crea, y si hay se actualiza.
     */
    const { error } = await supabase
      .from('ofertas')
      .upsert({ launch_id: launchId, [block]: value }, { onConflict: 'launch_id' })
    if (error) throw error

    revalidatePath('/mi-lanzamiento/oferta')
    return { success: true }
  } catch (e) {
    return {
      success: false,
      error: e instanceof Error ? e.message : 'Error desconocido',
    }
  }
}

/**
 * GUARDA UNA LISTA CON PRECIOS (paso 5 y paso 6).
 *
 * Los entregables se escriben en los dos sitios a la vez, `entregables`
 * y `incluye`, y siempre desde aquí. Eran dos columnas con la misma
 * cosa dentro y cada una se llenaba por su lado: Rubén escribió sus
 * cuatro entregables a mano en una y las diapositivas se montaban con
 * los de la otra, que los había escrito la IA. Con un solo punto de
 * escritura eso ya no puede volver a pasar.
 */
export async function guardarPartidasOferta(
  launchId: string,
  campo: 'entregables' | 'bonus',
  partidas: Partida[]
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('No autenticado')

    const texto = escribirPartidas(partidas)
    const update: Record<string, unknown> =
      campo === 'entregables'
        ? { entregables: texto, incluye: comoJson(partidas) }
        : { bonus: texto }

    // Upsert y no update, por lo mismo que arriba: sin fila, un update
    // no escribe nada y no se queja.
    const { error } = await supabase
      .from('ofertas')
      .upsert({ launch_id: launchId, ...update }, { onConflict: 'launch_id' })
    if (error) throw error

    revalidatePath('/mi-lanzamiento/oferta')
    return { success: true }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Error desconocido' }
  }
}

/**
 * EL PRECIO REAL, el único número de los tres que se escribe.
 *
 * Los otros dos se suman solos desde los precios de cada entregable y
 * de cada bonus, y por eso no se guardan: un total guardado se queda
 * viejo en cuanto alguien cambia un precio, y entonces la lámina dice
 * una cifra que ya no cuadra con la lista de encima.
 */
export async function guardarPrecioReal(
  launchId: string,
  precio: number | null
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('No autenticado')

    const { error } = await supabase
      .from('ofertas')
      .upsert({ launch_id: launchId, precio_venta: precio }, { onConflict: 'launch_id' })
    if (error) throw error

    revalidatePath('/mi-lanzamiento/oferta')
    return { success: true }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Error desconocido' }
  }
}
