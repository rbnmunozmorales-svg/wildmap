'use server'

import { generateText, type LanguageModel } from 'ai'
import { pickModel } from '@/features/ai/services/aiClient'

/**
 * Genera el campo "Resultado prometido" del paso 1 del finalizar
 * siguiendo la fórmula obligatoria del onboarding:
 *
 *   Ayudo a [AVATAR] a [DESTINO] en [TIEMPO] aunque [OBJECIÓN COMÚN]
 *
 * Donde:
 *   AVATAR    — quién es la persona de forma específica (perfil + situación)
 *   DESTINO   — el resultado concreto y deseable que va a conseguir
 *   TIEMPO    — el plazo realista en el que lo consigue
 *   OBJECIÓN  — la creencia limitante o barrera principal
 *
 * Nota: cuando el usuario llega desde la selección de propuesta, el
 * campo ya viene pre-rellenado con `propuesta.promesa`, que se generó
 * en `propuestasNegocio.ts` con esta misma fórmula Hormozi. Este
 * servicio queda disponible para un futuro botón "+ Generar con IA"
 * en el textarea del resultado.
 */

const SYSTEM_PROMPT = `Escribe el resultado prometido para un producto
digital siguiendo ESTRICTAMENTE esta fórmula sin excepción:

"Ayudo a [avatar específico] a [destino concreto y deseable] en [tiempo realista] aunque [objeción o creencia limitante principal]."

REGLAS INVIOLABLES:
- El avatar debe ser ESPECÍFICO, no genérico:
  ✗ "personas que quieren X"
  ✓ "dueños de perros nerviosos", "terapeutas con agenda llena",
    "profesionales atrapados en empleos sin sentido"
- El destino debe ser TANGIBLE, MEDIBLE y TRANSFORMADOR:
  ✓ "pasear tranquilos sin tirones", "facturar +10.000€",
    "convertirse en adiestrador con clientes de pago"
- El tiempo debe ser CONCRETO en plazo:
  ✗ "rápido", "pronto"
  ✓ "en 60 días", "en 8 semanas", "en 3 meses"
- La objeción debe ser la EXCUSA MÁS COMÚN que ese perfil tiene para
  no empezar:
  ✓ "aún no sepan ni decir Hello", "tengan pocos seguidores",
    "ahora no puedan ni cruzar la calle sin que tire de la correa"

FORMATO DE SALIDA:
- Máximo 2 líneas. Sin guiones ni bullets.
- Una sola frase fluida.
- Empieza obligatoriamente con "Ayudo a".
- Devuelve SOLO la frase. Sin comillas, sin explicación, sin markdown.`

interface ResultadoPrometidoInput {
  /** Nicho o tema del producto. */
  nicho?: string
  /** Avatar/cliente ideal — descripción demográfica + psicográfica. */
  avatar?: string
  /** Promesa preexistente (Hormozi) si la hay — sirve como semilla. */
  promesa?: string
}

export async function generateResultadoPrometido(
  input: ResultadoPrometidoInput
): Promise<{ text: string; error?: string }> {
  try {
    const userPrompt = [
      input.nicho ? `Producto digital sobre: ${input.nicho}` : null,
      input.avatar ? `Avatar de partida: ${input.avatar}` : null,
      input.promesa ? `Promesa del nicho: ${input.promesa}` : null,
    ]
      .filter(Boolean)
      .join('\n')

    const model = pickModel('sonnet') as LanguageModel
    const { text } = await generateText({
      model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt || 'Genera la frase para un producto digital genérico.' },
      ],
    })

    // Limpieza: quitar comillas, markdown y saltos múltiples
    const cleaned = text
      .trim()
      .replace(/^["'`«»]+|["'`«»]+$/g, '')
      .replace(/\s+/g, ' ')
      .trim()

    return { text: cleaned }
  } catch (e) {
    console.error('[generateResultadoPrometido]', e instanceof Error ? e.message : e)
    return {
      text: '',
      error: e instanceof Error ? e.message : 'Error generando resultado prometido',
    }
  }
}
