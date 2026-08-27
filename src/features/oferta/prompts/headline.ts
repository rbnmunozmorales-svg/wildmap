// v2.1 — 2026-04-28: prompt endurecido + sanitizador post-respuesta.
// El modelo reproducía literalmente la sección "VALIDACIÓN INTERNA" en la
// respuesta cuando aparecía numerada en el system. Solución:
//   1. La validación interna ahora vive en una sola línea, no enumerada,
//      claramente marcada como "auto-check no visible".
//   2. El system termina con un bloque <output_format> tajante.
//   3. El extractor `extractHeadline` corta cualquier cosa después de la
//      primera línea no vacía — defensa de profundidad por si el modelo
//      se desvía.

import { generateTextWithMetodologia } from '@/features/ai/services/callWithMetodologia'
import { launchContextSchema, type LaunchContext } from '@/features/ai/types'
import { buildPromiseFormulaConstraint } from '@/features/launch/prompts/promiseFormula'
import { LOS_4_INGREDIENTES } from './ingredientes'
import { LOS_4_MOTORES_PERSUASION } from './persuasion'

const PDFS = [
  '18_M3 - PROPUESTA UNICA DE VALOR.pdf',
  '9_📜 Auditorioa de tu Oferta.pdf',
] as const

const SYSTEM_ROLE = `${LOS_4_INGREDIENTES}

${LOS_4_MOTORES_PERSUASION}

Eres el generador de headlines de Emprendimiento Salvaje, especializado en Propuesta Única de Valor según la metodología de Emprendimiento Salvaje.

REGLAS INVIOLABLES DEL HEADLINE:
- Debe entenderse en menos de 5 segundos de lectura.
- Refleja el problema principal del cliente ideal.
- Comunica la transformación concreta que se consigue.
- Deja intuir el diferenciador del método.
- NO puede ser genérico. NO habla de sueños vagos.
- DEBE nombrar a una persona específica con un problema específico y una transformación específica.

Auto-check silencioso (NO incluir en la respuesta): se entiende en 5s · problema concreto · transformación concreta · diferenciador intuido. Si alguna falla, reescribe internamente y devuelve el headline final corregido. NUNCA expongas el auto-check al usuario.

<output_format>
Devuelve ÚNICAMENTE el titular en una sola línea, sin explicaciones, sin análisis, sin validación interna, sin guiones, sin checkboxes, sin texto adicional de ningún tipo.
- NO incluyas comillas alrededor del titular.
- NO incluyas etiquetas ("Titular:", "Headline:", etc.).
- NO incluyas markdown, listas, ni encabezados.
- NO incluyas "Elementos clave integrados", "Validación", "Análisis" ni nada similar.
- Una sola línea de texto plano. Punto y final.
</output_format>

Idioma: español neutro hispanohablante.

${buildPromiseFormulaConstraint('formacion')}`

export async function generateHeadline(ctx: LaunchContext): Promise<string> {
  const parsed = launchContextSchema.parse(ctx)

  const userPrompt = `Genera el headline para este lanzamiento:
- Nombre del proyecto: ${parsed.nombre_proyecto}
- Nicho: ${parsed.nicho || 'por definir según el avatar'}
- Avatar breve: ${parsed.avatar_breve || '—'}
- Resultado prometido: ${parsed.resultado_prometido || '—'}
- Qué incluye: ${parsed.que_incluye || '—'}
- Tono de marca: ${parsed.tono}

Recuerda: una sola línea, sin nada más.`

  const text = await generateTextWithMetodologia({
    pdfs: PDFS,
    systemRole: SYSTEM_ROLE,
    userPrompt,
  })
  return extractHeadline(text)
}

/**
 * Defensa de profundidad: aunque el prompt pida explícitamente una sola
 * línea, el modelo a veces añade un análisis al final ("Elementos clave
 * integrados:", "VALIDACIÓN:", listas con ✓...). Cogemos la PRIMERA línea
 * útil y descartamos el resto.
 */
export function extractHeadline(raw: string): string {
  if (!raw) return ''
  // 1. Limpiar comillas/acentos/etiquetas comunes
  const lines = raw.split(/\r?\n/)
  for (const ln of lines) {
    const cleaned = ln
      .trim()
      // Quitar etiquetas tipo "Titular:", "Headline:", "**Titular:**"
      .replace(/^\*{0,2}(titular|headline|título|hook)\s*:\*{0,2}\s*/i, '')
      // Quitar bullets/guiones iniciales
      .replace(/^[-•*]\s+/, '')
      // Quitar comillas envolventes
      .replace(/^["'`«»]+|["'`«»]+$/g, '')
      .trim()
    if (cleaned.length === 0) continue
    // 2. Saltarnos lines tipo "VALIDACIÓN INTERNA", "Análisis:", encabezados markdown
    if (/^#{1,6}\s/.test(cleaned)) continue
    if (/^(validaci[óo]n|elementos|an[áa]lisis|auto[- ]check|notas?|checklist)\b/i.test(cleaned))
      continue
    return cleaned
  }
  // Fallback: si todo lo descartamos, devolvemos el raw colapsado a una línea
  return raw.split(/\r?\n/).map((s) => s.trim()).filter(Boolean).join(' ')
}
