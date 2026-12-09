'use server'

import { createClient } from '@/lib/supabase/server'
import { aterrizarPromesa, type AterrizarInput } from '../prompts/aterrizarPromesa'

/**
 * Acción de servidor del paso 2 del asistente: coge las ideas en bruto y
 * devuelve hasta 3 promesas aterrizadas. Exige sesión (nunca se llama
 * desde fuera) y no guarda nada por sí misma — solo propone.
 *
 * Este fichero 'use server' SOLO exporta funciones async, a propósito:
 * exportar un tipo o constante desde aquí rompe el build (ya pasó dos
 * veces). El tipo AterrizarInput se importa, no se reexporta.
 */
export async function bajarPromesaATierra(
  input: AterrizarInput
): Promise<{ success: boolean; promesas?: string[]; error?: string }> {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) throw new Error('No autenticado')

    if (!input.ideas || input.ideas.trim().length < 10) {
      return {
        success: false,
        error: 'Escribe un poco más sobre tu evento antes de aterrizar la promesa.',
      }
    }

    const promesas = await aterrizarPromesa(input)
    if (promesas.length === 0) {
      return { success: false, error: 'No se pudo generar la promesa. Inténtalo de nuevo.' }
    }
    return { success: true, promesas }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : String(e) }
  }
}
