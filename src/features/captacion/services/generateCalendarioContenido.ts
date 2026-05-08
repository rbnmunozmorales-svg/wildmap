'use server'

import { z } from 'zod'
import { generateObject, type LanguageModel } from 'ai'
import { pickModel } from '@/features/ai/services/aiClient'

/**
 * V2 (2026-05-03): cada día del calendario incluye un `contenido_completo`
 * con el texto exacto listo para grabar/publicar. La progresión narrativa
 * de los 7 días sigue un arco específico (validar dolor → mostrar
 * solución → posicionar → presentar evento → urgencia).
 */

const diaSchema = z.object({
  dia: z.string().describe('Etiqueta del día — "Día 1", "Día 2"…'),
  formato: z
    .enum(['Reel', 'Carrusel', 'Story', 'Post', 'Directo'])
    .describe('Formato sugerido'),
  tema: z.string().describe('Tema concreto del contenido — máx 12 palabras'),
  objetivo: z
    .string()
    .describe('Qué debe lograr ese día en la mente del avatar — máx 14 palabras'),
  contenido_completo: z
    .string()
    .describe(
      'Contenido detallado listo para ejecutar según el formato. ' +
        'REEL: gancho + amplificador + 3 puntos + CTA + caption completo. ' +
        'CARRUSEL: slide por slide con texto exacto + caption final. ' +
        'STORY: pantalla por pantalla con texto exacto + stickers sugeridos. ' +
        'DIRECTO: estructura completa + frase de apertura + CTA. ' +
        'POST: texto completo + descripción del visual sugerido.'
    ),
})

const calendarioSchema = z.object({
  dias: z.array(diaSchema).describe('Exactamente 7 días distintos'),
})

export type DiaCalendario = z.infer<typeof diaSchema>

const SYSTEM_PROMPT = `Eres un estratega de contenido digital experto en
lanzamientos de productos de conocimiento.

Genera un plan de 7 DÍAS de contenido en redes previo a un evento
gratuito de lanzamiento, dirigido a un avatar específico.

Cada día debe tener 5 campos:

1. dia — "Día 1", "Día 2", … "Día 7"

2. formato — uno de: Reel | Carrusel | Story | Post | Directo

3. tema — título del contenido, máx 12 palabras, específico para ese
   avatar

4. objetivo — qué debe lograr ese día en la mente del avatar, máx 14
   palabras (ej: validar el dolor, generar identificación, mostrar
   posibilidad, posicionar autoridad, calentar para el evento)

5. contenido_completo — el contenido detallado listo para ejecutar:

   · Si formato = Reel:
     GANCHO: ...
     AMPLIFICADOR: ...
     DESARROLLO:
       1. ...
       2. ...
       3. ...
     CTA: ...
     CAPTION: [texto completo del post listo para copiar]

   · Si formato = Carrusel:
     SLIDE 1 (PORTADA): título y subtítulo exactos
     SLIDE 2: contenido palabra por palabra
     SLIDE 3: contenido palabra por palabra
     ... (tantas slides como tenga sentido)
     SLIDE FINAL (CTA): texto exacto del CTA
     CAPTION: [texto del post listo para copiar]

   · Si formato = Story:
     PANTALLA 1: texto exacto + sticker sugerido (encuesta, pregunta, etc.)
     PANTALLA 2: texto exacto + sticker sugerido
     PANTALLA 3: texto exacto + sticker sugerido
     ... (tantas pantallas como tenga sentido, máx 5)

   · Si formato = Directo:
     INTRODUCCIÓN: frase de apertura exacta
     PUNTOS A TRATAR:
       1. ...
       2. ...
       3. ...
     CTA AL FINAL: texto exacto del cierre invitando al evento

   · Si formato = Post:
     TEXTO COMPLETO: el post listo para publicar
     VISUAL: descripción del visual sugerido (qué imagen, qué composición)

PROGRESIÓN NARRATIVA OBLIGATORIA de los 7 días:

  Días 1-2 — Validar el dolor del avatar y generar identificación
             ("esto es exactamente lo que me pasa")
  Días 3-4 — Mostrar que existe una solución y que el cambio es posible
  Día 5    — Posicionarte como la persona que tiene esa solución
  Día 6    — Presentar el evento gratuito directamente
  Día 7    — Urgencia y último recordatorio

REGLAS:
- Mezclar formatos. No todos reels, no todos posts.
- El día 7 (víspera del evento) debe ser un CTA fuerte (Directo, Reel
  recordatorio, o Story con cuenta atrás).
- Lenguaje específico del avatar, no marketing genérico.
- El "contenido_completo" debe estar LISTO para copiar y ejecutar — sin
  placeholders tipo "[insertar aquí tu historia]".`

interface CalendarioInput {
  avatar: string
  resultadoPrometido: string
  nombreEvento: string
  nicho?: string
}

export async function generateCalendarioContenido(
  input: CalendarioInput
): Promise<{ dias: DiaCalendario[]; error?: string }> {
  try {
    const userPrompt = [
      `Avatar: ${input.avatar}`,
      `Resultado prometido: ${input.resultadoPrometido}`,
      `Nombre del evento gratuito: ${input.nombreEvento}`,
      input.nicho ? `Nicho: ${input.nicho}` : null,
      '',
      'Genera un plan de 7 días con la progresión narrativa indicada y `contenido_completo` listo para ejecutar. Devuelve SOLO el JSON con la clave "dias" — array de 7 objetos.',
    ]
      .filter(Boolean)
      .join('\n')

    const model = pickModel('sonnet') as LanguageModel
    const { object } = await generateObject({
      model,
      schema: calendarioSchema,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
    })

    const dias = (object.dias ?? []).slice(0, 7)
    return { dias }
  } catch (e) {
    console.error(
      '[generateCalendarioContenido]',
      e instanceof Error ? e.message : e
    )
    return {
      dias: [],
      error: e instanceof Error ? e.message : 'Error generando calendario',
    }
  }
}
