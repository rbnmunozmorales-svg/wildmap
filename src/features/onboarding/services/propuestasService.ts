'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { generatePropuestasNegocio } from '../prompts/propuestasNegocio'
import { generateProductNames } from './generateNames'
import type { IkigaiAnswers } from '../types'
import { MAX_REGEN_INTENTOS, type Propuesta } from '../types/propuestas'

interface PropuestasState {
  /** Las 3 propuestas RECIÉN generadas en el último intento. */
  current: Propuesta[]
  /** Todas las propuestas generadas en intentos anteriores (vacías en el 1er intento). */
  previous: Propuesta[]
  /** Número del intento actual (1..MAX_REGEN_INTENTOS+1). */
  intento: number
  max: number
  launchName: string
}

interface CachedShape {
  /** Histórico completo: cada entrada es un grupo de 3 generadas en un intento. */
  history?: LegacyPropuesta[][]
  intento?: number
  /** Compat V2: caché legacy con un solo grupo. */
  candidates?: LegacyPropuesta[]
}

/**
 * Forma "ancha" para deserializar propuestas viejas (V1/V2/V3) que
 * pueden tener `producto` (V3) o `icono` (V3) y la nueva V4 con
 * `que_vende`. Normalizamos en `normalizePropuesta`.
 */
interface LegacyPropuesta {
  titulo: string
  promesa: string
  avatar: string
  que_vende?: string
  /** V3 — antes se llamaba `producto`. */
  producto?: string
  /** V3 — emoji. La V4 ya no lo muestra pero puede venir en BD. */
  icono?: string
}

function normalizePropuesta(p: LegacyPropuesta): Propuesta {
  return {
    titulo: p.titulo,
    promesa: p.promesa,
    avatar: p.avatar,
    que_vende: p.que_vende ?? p.producto ?? '',
  }
}

function flattenPrevious(
  history: LegacyPropuesta[][],
  currentIdx: number
): Propuesta[] {
  // Aplanamos todos los grupos EXCEPTO el último (que va en `current`).
  return history.slice(0, currentIdx).flat().map(normalizePropuesta)
}

/** Cargar propuestas o generar las primeras 3. */
export async function loadPropuestasForLaunch(launchId: string): Promise<PropuestasState> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('No autenticado')

  const { data: launch, error: launchError } = await supabase
    .from('launches')
    .select('id, name, owner_id, selected_proposal')
    .eq('id', launchId)
    .single()
  if (launchError || !launch) throw new Error('Lanzamiento no encontrado')
  if (launch.owner_id !== user.id) throw new Error('No autorizado')

  const cached = launch.selected_proposal as CachedShape | null

  // Caché V3/V4 — `history` array de grupos
  if (cached?.history && cached.history.length > 0) {
    const lastIdx = cached.history.length - 1
    return {
      current: cached.history[lastIdx].map(normalizePropuesta),
      previous: flattenPrevious(cached.history, lastIdx),
      intento: cached.intento ?? cached.history.length,
      max: MAX_REGEN_INTENTOS,
      launchName: launch.name,
    }
  }

  // Caché V2 legacy — un solo grupo en `candidates`
  if (cached?.candidates && cached.candidates.length === 3) {
    return {
      current: cached.candidates.map(normalizePropuesta),
      previous: [],
      intento: cached.intento ?? 1,
      max: MAX_REGEN_INTENTOS,
      launchName: launch.name,
    }
  }

  // Primera vez: generar 3 propuestas
  const { data: ans } = await supabase
    .from('onboarding_answers')
    .select('answers')
    .eq('launch_id', launchId)
    .single()
  if (!ans) throw new Error('Respuestas Ikigai no encontradas')

  const propuestas = await generatePropuestasNegocio(ans.answers as IkigaiAnswers)
  await supabase
    .from('launches')
    .update({
      selected_proposal: { history: [propuestas], intento: 1 } satisfies CachedShape,
    })
    .eq('id', launchId)

  return {
    current: propuestas,
    previous: [],
    intento: 1,
    max: MAX_REGEN_INTENTOS,
    launchName: launch.name,
  }
}

/**
 * Regenera 3 nuevas propuestas distintas a las anteriores. Las acumula
 * en `selected_proposal.history` para que el usuario las siga viendo
 * en pantalla bajo "Propuestas anteriores".
 */
export async function regeneratePropuestas(launchId: string): Promise<PropuestasState> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('No autenticado')

  const { data: launch } = await supabase
    .from('launches')
    .select('id, name, owner_id, selected_proposal')
    .eq('id', launchId)
    .single()
  if (!launch || launch.owner_id !== user.id) throw new Error('No autorizado')

  const cached = (launch.selected_proposal as CachedShape | null) ?? {}
  // Soporte legacy: si solo hay `candidates`, lo migramos a `history`.
  const history: LegacyPropuesta[][] =
    cached.history ?? (cached.candidates ? [cached.candidates] : [])

  const currentIntento = cached.intento ?? history.length
  if (currentIntento >= MAX_REGEN_INTENTOS + 1) {
    throw new Error(`Máximo de ${MAX_REGEN_INTENTOS} regeneraciones alcanzado`)
  }

  const { data: ans } = await supabase
    .from('onboarding_answers')
    .select('answers')
    .eq('launch_id', launchId)
    .single()
  if (!ans) throw new Error('Respuestas Ikigai no encontradas')

  // Pasamos los títulos de propuestas previas al prompt para que la IA
  // genere nichos DIFERENTES (no variaciones del mismo).
  const previousTitles = history.flat().map((p) => p.titulo)
  const propuestas = await generatePropuestasNegocio(
    ans.answers as IkigaiAnswers,
    { excludeTitles: previousTitles }
  )

  const newHistory: LegacyPropuesta[][] = [...history, propuestas]
  const nuevoIntento = currentIntento + 1

  await supabase
    .from('launches')
    .update({
      selected_proposal: { history: newHistory, intento: nuevoIntento } satisfies CachedShape,
    })
    .eq('id', launchId)

  return {
    current: propuestas.map(normalizePropuesta),
    previous: history.flat().map(normalizePropuesta),
    intento: nuevoIntento,
    max: MAX_REGEN_INTENTOS,
    launchName: launch.name,
  }
}

/**
 * Guarda la propuesta elegida + pre-crea product con sus datos para que
 * `/onboarding/finalizar` arranque pre-rellenado.
 */
export async function selectPropuesta(
  launchId: string,
  propuesta: Propuesta
): Promise<void> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('No autenticado')

  const { data: launch } = await supabase
    .from('launches')
    .select('id, owner_id')
    .eq('id', launchId)
    .single()
  if (!launch || launch.owner_id !== user.id) throw new Error('No autorizado')

  // Sustituye candidates por la final.
  await supabase
    .from('launches')
    .update({
      name: propuesta.titulo,
      selected_proposal: {
        elegida: propuesta,
        elegida_at: new Date().toISOString(),
      },
    })
    .eq('id', launchId)

  // Pre-crear product con los datos de la propuesta.
  // V4: ya no inferimos tipo desde `que_vende` (la IA tiene prohibido
  // mencionar formato de entrega). Default a 'formacion_curso' — el
  // cliente lo confirma luego en /finalizar.
  const tipo = 'formacion_curso'

  // V7 (2026-05-02): generamos un nombre corto branded SIGUIENDO las 4
  // fórmulas de naming (Método+Acrónimo / Método+Beneficio / Método+
  // Palabra clave / Nombre evocador) ANTES de redirigir al finalizar.
  // Así el usuario llega al paso 1 con un nombre ya propuesto en el
  // input — no con la frase larga descriptiva del nicho.
  // Si la IA falla, fallback al titulo de la propuesta (no rompe).
  let initialName = propuesta.titulo
  try {
    const namesRes = await generateProductNames({
      rawName: '',
      productType: tipo,
      resultadoPrometido: propuesta.promesa,
      paraQuien: propuesta.avatar,
    })
    if (namesRes.names && namesRes.names.length > 0) {
      initialName = namesRes.names[0]
    }
  } catch (e) {
    console.error('[selectPropuesta] generateProductNames falló:', e)
  }

  const { data: existingProduct } = await supabase
    .from('products')
    .select('id')
    .eq('launch_id', launchId)
    .maybeSingle()

  // En V3 la `transformacion` desaparece — usamos `promesa` para el
  // resultado prometido (que en formato "Ayudo a X a conseguir Y" ya
  // contiene tanto persona como resultado).
  const productPayload = {
    launch_id: launchId,
    tipo,
    nombre: initialName,
    resultado_prometido: propuesta.promesa,
    para_quien: propuesta.avatar,
    que_incluye: propuesta.que_vende,
  }
  if (existingProduct) {
    await supabase.from('products').update(productPayload).eq('id', existingProduct.id)
  } else {
    await supabase.from('products').insert(productPayload)
  }

  revalidatePath('/', 'layout')
  redirect(`/onboarding/finalizar/${launchId}`)
}
