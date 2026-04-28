'use server'

import { createClient } from '@/lib/supabase/server'
import { improveOnboardingAnswer } from '../prompts/mejorarRespuesta'

interface ImproveRequest {
  pregunta: string
  helper?: string
  respuesta: string
  contextoExtra?: string
}

export async function improveAnswer(
  req: ImproveRequest
): Promise<{ success: boolean; text?: string; error?: string }> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('No autenticado')

    if (!req.respuesta || req.respuesta.trim().length < 3) {
      return {
        success: false,
        error: 'Escribe al menos unas palabras antes de mejorar con IA.',
      }
    }

    const text = await improveOnboardingAnswer(req)
    return { success: true, text }
  } catch (e) {
    return {
      success: false,
      error: e instanceof Error ? e.message : String(e),
    }
  }
}
