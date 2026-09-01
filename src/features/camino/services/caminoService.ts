import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'
import { BLOQUES, type Bloque, type Señal } from '../bloques'

export type EstadoBloque = 'superado' | 'aqui' | 'bloqueado'

export interface BloqueConEstado extends Bloque {
  estado: EstadoBloque
  /** true si se cerró solo, leyendo los datos reales. */
  automatico: boolean
}

/**
 * Si una consulta falla (una columna renombrada, por ejemplo) el dato
 * llega vacío y el bloque se quedaría cerrado para siempre sin que
 * nadie se entere. Eso es lo peor que puede pasar aquí: el alumno
 * entrega su activo y el camino no avanza.
 *
 * Así que un fallo se grita en el log del servidor. Nunca se traga.
 */
function leer<T>(
  nombre: string,
  r: { data: T | null; error: { message: string } | null },
): T | null {
  if (r.error) {
    console.error(
      `[camino] la señal "${nombre}" no se pudo leer: ${r.error.message}`,
    )
  }
  return r.data
}

/**
 * El camino del alumno, con el estado real de cada bloque.
 *
 * Un bloque se cierra por ENTREGAR su activo, no por ver el vídeo.
 * Donde hay una señal comprobable en los datos, se detecta sola y no
 * puede desincronizarse. El resto lo marca el alumno a mano.
 *
 * "Aquí" es siempre el primer bloque no superado. Así el alumno nunca
 * tiene que decidir por dónde sigue: hay una sola respuesta.
 */
export const getCamino = cache(
  async (
    launchId: string,
  ): Promise<{ bloques: BloqueConEstado[]; actual: BloqueConEstado | null }> => {
    const supabase = await createClient()

    const [manuales, launch, avatar, oferta, marca, deck, landing] =
      await Promise.all([
        supabase
          .from('bloques_completados')
          .select('bloque')
          .eq('launch_id', launchId)
          .then((r) => leer('marcas manuales', r)),
        supabase
          .from('launches')
          .select('event_date')
          .eq('id', launchId)
          .maybeSingle()
          .then((r) => leer('fecha del evento', r)),
        supabase
          .from('avatars')
          .select('cliente_ideal')
          .eq('launch_id', launchId)
          .maybeSingle()
          .then((r) => leer('avatar', r)),
        supabase
          .from('ofertas')
          .select('promesa')
          .eq('launch_id', launchId)
          .maybeSingle()
          .then((r) => leer('oferta', r)),
        supabase
          .from('brand_identity')
          .select('elecciones')
          .eq('launch_id', launchId)
          .maybeSingle()
          .then((r) => leer('marca', r)),
        // 'ready' es el único estado que significa diapositivas hechas.
        // 'generating' y 'error' no son un entregable.
        supabase
          .from('slide_decks')
          .select('status')
          .eq('launch_id', launchId)
          .maybeSingle()
          .then((r) => leer('diapositivas', r)),
        // El enum de la tabla es DRAFT | PUBLISHED. Un borrador no
        // llena un evento, así que solo cuenta publicada.
        supabase
          .from('landings')
          .select('status')
          .eq('launch_id', launchId)
          .maybeSingle()
          .then((r) => leer('página de registro', r)),
      ])

    const marcados = new Set((manuales ?? []).map((m) => m.bloque as number))

    const lleno = (v: unknown) =>
      typeof v === 'string'
        ? v.trim().length > 0
        : v != null && Object.keys(v as object).length > 0

    const señales: Record<Señal, boolean> = {
      avatar_y_oferta: lleno(avatar?.cliente_ideal) && lleno(oferta?.promesa),
      // La marca se cierra por las DECISIONES, no por tener el brand
      // book generado. Generar es de la IA; decidir es del alumno, y
      // es lo único que le da claridad.
      marca: (() => {
        const e = marca?.elecciones as
          | { factorX?: string; enemigo?: string; paleta?: Record<string, string> }
          | null
          | undefined
        return (
          lleno(e?.factorX) &&
          lleno(e?.enemigo) &&
          Object.keys(e?.paleta ?? {}).length > 0
        )
      })(),
      // Planificación pide las DOS cosas: la fecha y las diapositivas.
      // Con una sola, el bloque se cerraría a medias.
      evento_planificado:
        launch?.event_date != null && deck?.status === 'ready',
      pagina_registro: landing?.status === 'PUBLISHED',
    }

    const superados = new Set<number>()
    for (const b of BLOQUES) {
      const porSeñal = b.señal ? señales[b.señal] : false
      if (porSeñal || marcados.has(b.numero)) superados.add(b.numero)
    }

    // "Aquí" es el primero que no está superado. Una sola respuesta a
    // "¿por dónde sigo?".
    const primeroPendiente =
      BLOQUES.find((b) => !superados.has(b.numero))?.numero ?? null

    const bloques: BloqueConEstado[] = BLOQUES.map((b) => ({
      ...b,
      // Lo que viene DESPUÉS de donde estás va bloqueado.
      //
      // Se abre entregando, no esperando: el alumno avanza en cuanto
      // cierra su bloque. Un candado por calendario castigaría al que
      // va rápido, que es justo el que mejor cliente es.
      estado: superados.has(b.numero)
        ? 'superado'
        : b.numero === primeroPendiente
          ? 'aqui'
          : 'bloqueado',
      automatico: b.señal ? señales[b.señal] : false,
    }))

    return {
      bloques,
      actual: bloques.find((b) => b.estado === 'aqui') ?? null,
    }
  },
)
