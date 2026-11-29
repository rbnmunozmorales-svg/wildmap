import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'
import { BLOQUES, type Bloque } from '../bloques'

export type EstadoBloque = 'superado' | 'aqui' | 'abierto' | 'bloqueado'

/**
 * Los módulos que están abiertos desde el primer día.
 *
 * Brújula y Mindset. Nadie entra a un programa de once semanas para
 * encontrarse una sola puerta: los dos primeros van juntos porque son
 * identidad, y la identidad no se entrega por fascículos.
 */
export const ABIERTOS_DE_ENTRADA = 2

export interface BloqueConEstado extends Bloque {
  estado: EstadoBloque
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
 * Un bloque se cierra cuando la persona marca sus tres casillas: ha
 * visto el contenido, ha hecho la acción y no le quedan dudas.
 *
 * "Aquí" es siempre el primer bloque no superado. Así el alumno nunca
 * tiene que decidir por dónde sigue: hay una sola respuesta.
 */
export const getCamino = cache(
  async (
    launchId: string,
  ): Promise<{ bloques: BloqueConEstado[]; actual: BloqueConEstado | null }> => {
    const supabase = await createClient()

    const [cierres, ficha] = await Promise.all([
      supabase
        .from('cierres_modulo')
        .select('bloque, visto, hecho, hecho_2, sin_dudas')
        .eq('launch_id', launchId)
        .then((r) => leer('cierres de módulo', r)),
      // Lo que su ficha dice HOY de su progreso, para no reescribirla
      // si no ha cambiado.
      (async () => {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return null
        return supabase
          .from('fichas_salvajes')
          .select('id, modulo_actual, modulos_totales')
          .eq('id', user.id)
          .maybeSingle()
          .then((r) => leer('ficha de la familia', r))
      })(),
    ])

    // UN MÓDULO SE CIERRA CON SUS CASILLAS, y con nada más.
    //
    // Tres, o cuatro en el que tiene dos acciones de verdad distintas.
    // La cuarta solo se exige si ese módulo la tiene declarada: al
    // resto no les afecta.
    //
    // Antes se cerraba solo cuando ciertos campos estaban llenos. Era
    // listo y era invisible: se podía terminar un módulo, no avanzar, y
    // no tener forma de saber por qué. Un sistema que bloquea sin decir
    // la razón no es exigente, es opaco.
    const superados = new Set<number>(
      (cierres ?? [])
        .filter((c) => {
          const b = BLOQUES.find((x) => x.numero === c.bloque)
          return c.visto && c.hecho && c.sin_dudas && (!b?.hecho2 || c.hecho_2)
        })
        .map((c) => c.bloque as number),
    )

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
          : b.numero <= ABIERTOS_DE_ENTRADA
            ? 'abierto'
            : 'bloqueado',
    }))

    // El progreso viaja a la ficha de la familia.
    //
    // Se escribe AQUÍ porque este es el único sitio del sistema donde
    // se sabe de verdad: las señales que cierran un módulo se calculan
    // en TypeScript y la vista de la familia no puede deducirlas sola.
    //
    // Se guardan los módulos SUPERADOS, no el número del módulo en el
    // que estás. Quien acaba de entrar está en el 1 y lleva 0 hechos,
    // y su ficha tiene que decir 0%, no 9%.
    //
    // Y solo se escribe cuando cambia. Cerrar un módulo pasa once
    // veces en la vida de un alumno; pintar el camino, cientos.
    if (
      ficha &&
      (ficha.modulo_actual !== superados.size ||
        ficha.modulos_totales !== BLOQUES.length)
    ) {
      // Upsert y no update: si la ficha no existiera, un update no
      // escribiría nada y tampoco daría error, y el avance se quedaría
      // en cero para siempre sin que nadie se enterase.
      const { error } = await supabase
        .from('fichas_salvajes')
        .upsert(
          {
            id: ficha.id,
            modulo_actual: superados.size,
            modulos_totales: BLOQUES.length,
          },
          { onConflict: 'id' },
        )
      if (error) {
        // Es un dato de escaparate, no del negocio: se avisa y se
        // sigue. Nunca se rompe el camino por la ficha.
        console.error(
          `[camino] no se pudo apuntar el progreso en la ficha: ${error.message}`,
        )
      }
    }

    return {
      bloques,
      actual: bloques.find((b) => b.estado === 'aqui') ?? null,
    }
  },
)
