// v1.0 — 2026-04-24 · Landing de captación estilo "El Método" (curso 11.10K)

import { z } from 'zod'
import { generateObjectWithMetodologia } from '@/features/ai/services/callWithMetodologia'
import { launchContextSchema, type LaunchContext } from '@/features/ai/types'

const PDFS = [
  '15_📜 Como Escribir anuncios ganadores.pdf',
  '18_M3 - PROPUESTA UNICA DE VALOR.pdf',
  '11_📜 Manual Del Gran Vendedor Salvaje.pdf',
] as const

// ─── Schemas de cada sección ───

export const heroSchema = z.object({
  fecha_evento_label: z.string().describe('Línea con fecha del evento, ej. "Taller Online Gratuito · 24-26 Abril · 11:00h"'),
  headline: z.string().describe('Promesa principal. Claramente el "qué consigues" con "en cuánto tiempo". Máx 20 palabras.'),
  subtitulo: z.string().describe('Anti-objeción en una línea. Ej. "Sin depender de sesiones 1 a 1, sin necesitar miles de seguidores..."'),
  cta_texto: z.string().describe('Máx 5 palabras en imperativo. Ej. "CONSEGUIR MI ACCESO GRATIS"'),
})
export type Hero = z.infer<typeof heroSchema>

export const casoExitoSchema = z.object({
  nombre: z.string().describe('Nombre ficticio si no hay datos reales'),
  cifra: z.string().describe('Cifra facturada destacada, ej. "4.000€" o "+14.000€"'),
  cita: z.string().describe('Testimonio en 1ª persona, con números, 15-30 palabras'),
})
export type CasoExito = z.infer<typeof casoExitoSchema>

export const ctaIntermedioSchema = z.object({
  headline_corto: z.string().describe('Micro-titular que activa el siguiente paso. Ej. "Si sabes que podrías estar generando más ingresos..."'),
  subcopy: z.string().describe('Una línea que refuerza la transformación'),
  cta_texto: z.string().describe('Botón corto, ej. "RESERVA TU PLAZA"'),
  countdown_label: z.string().describe('Etiqueta para el contador, ej. "Quedan"'),
})
export type CtaIntermedio = z.infer<typeof ctaIntermedioSchema>

export const preguntaTransicionSchema = z.object({
  overline: z.string().describe('Ej. "LA PREGUNTA QUE..."'),
  pregunta: z.string().describe('Pregunta retórica que conecta con el avatar'),
  meta: z.string().optional().describe('Submensaje aclaratorio'),
})
export type PreguntaTransicion = z.infer<typeof preguntaTransicionSchema>

export const problemaSchema = z.object({
  titulo: z.string().describe('Titular emocional. Ej. "Llevas años dando vueltas a lo mismo"'),
  parrafos: z.array(z.string()).describe('2-3 párrafos que describen el dolor actual'),
})
export type Problema = z.infer<typeof problemaSchema>

export const solucionSchema = z.object({
  titulo: z.string().describe('Titular que nombra el método'),
  intro: z.string().describe('Párrafo intro al método'),
  pilares: z.array(
    z.object({
      numero: z.string().describe('01, 02, 03...'),
      nombre: z.string().describe('Nombre del pilar'),
      descripcion: z.string().describe('Qué hace este pilar'),
    })
  ).describe('3 pilares numerados del método'),
})
export type Solucion = z.infer<typeof solucionSchema>

export const queAprenderasSchema = z.object({
  overline: z.string().describe('Ej. "EN ESTOS 3 DÍAS APRENDERÁS:"'),
  items: z.array(z.string()).describe('5-8 bullets concretos de lo que se enseña. Cada uno empieza con verbo.'),
})
export type QueAprenderas = z.infer<typeof queAprenderasSchema>

export const sobreMiSchema = z.object({
  nombre: z.string().describe('Nombre del creador (usar el del usuario si lo tiene, si no "[Tu nombre]")'),
  credenciales: z.string().describe('1 línea con años + resultados medibles'),
  bio: z.string().describe('Biografía 80-120 palabras en 1ª persona'),
})
export type SobreMi = z.infer<typeof sobreMiSchema>

export const garantiaSchema = z.object({
  titulo: z.string().describe('Ej. "100% gratuito y sin compromiso" — habla SOLO del evento gratuito. NO menciones devolución de dinero porque no se ha vendido nada todavía.'),
  texto: z.string().describe('30-60 palabras explicando por qué inscribirse al evento es 100% sin riesgo. Habla de "sin tarjeta", "sin compromiso", "valor real desde el minuto 1". PROHIBIDO mencionar precio del programa, mensualidad, garantía de devolución de dinero.'),
})
export type Garantia = z.infer<typeof garantiaSchema>

export const faqItemSchema = z.object({
  pregunta: z.string(),
  respuesta: z.string().describe('60-120 palabras, tono cercano'),
})
export type FaqItem = z.infer<typeof faqItemSchema>

export const ctaFinalSchema = z.object({
  titulo: z.string().describe('Última llamada, emocional'),
  cta_texto: z.string().describe('Botón imperativo de inscripción al EVENTO GRATUITO'),
  microcopy: z.string().describe('Frase bajo el botón que reduce fricción de inscribirse al evento. PROHIBIDO mencionar precio (€), programa, mensualidad, "cancelar", "acceso inmediato al programa". Solo escasez/urgencia del evento gratuito (ej. "Solo 30 plazas · sin tarjeta · sin compromiso") o llamada emocional.'),
})
export type CtaFinal = z.infer<typeof ctaFinalSchema>

// ─── Schema completo ───

export const landingCaptacionSchema = z.object({
  hero: heroSchema,
  casos_exito: z.array(casoExitoSchema).describe('Exactamente 3 casos de éxito'),
  cta_intermedio: ctaIntermedioSchema,
  pregunta_transicion: preguntaTransicionSchema,
  problema: problemaSchema,
  solucion: solucionSchema,
  que_aprenderas: queAprenderasSchema,
  sobre_mi: sobreMiSchema,
  garantia: garantiaSchema,
  faq: z.array(faqItemSchema).describe('5-7 FAQs alineadas con las objeciones del avatar'),
  cta_final: ctaFinalSchema,
})
export type LandingCaptacion = z.infer<typeof landingCaptacionSchema>

// ─── Generador completo ───

const SYSTEM_ROLE = `Eres el generador del landing de captación de Emprendimiento Salvaje.
Tu misión: producir una landing **de captación a un EVENTO GRATUITO** — taller, masterclass, reto o sesión en directo — siguiendo el estilo del landing del curso "El Método" de Emprendimiento Salvaje.

═══════════════════════════════════════════════════════════════
⚠️ REGLA #1 — EVENTO ≠ PRODUCTO. NO LOS MEZCLES NUNCA.
═══════════════════════════════════════════════════════════════

Esta landing vende UNA sola cosa: que la persona se inscriba al EVENTO GRATUITO. Punto.

Lo que llega DESPUÉS del evento (programa, mentoría, membresía, curso) se vende en una página de ventas DISTINTA que se muestra al asistente al final del directo. **JAMÁS** debe aparecer en esta landing.

PALABRAS Y CONCEPTOS PROHIBIDOS (no los uses bajo ninguna excusa):
- "membresía", "mensual", "cuota", "suscripción", "cancela cuando quieras", "cancela cuando quiera"
- "ciclo", "puertas cerradas", "cohorte", "promoción", "abierta solo X días" (refiriéndose al carrito)
- "programa", "curso", "mentoría", "acceso al programa", "acceso inmediato al programa"
- "€/mes", "por solo X€", precios numéricos del producto, financiación, early bird, descuento
- "garantía de devolución", "te devolvemos el dinero", "30 días para probar"
- "módulos", "lecciones", "duración del programa", "sesiones del programa"
- "carrito abierto", "se cierra el carrito", "última oportunidad de comprar"

CONCEPTOS PERMITIDOS (estos son TUYOS):
- "Reserva tu plaza", "Apuntarme gratis", "Quiero ver el taller", "Conseguir mi acceso al evento"
- "100% gratuito · sin tarjeta · sin compromiso"
- "Solo quedan X plazas para el directo", "Las puertas del evento cierran cuando empiece"
- Sesiones DEL EVENTO, días DEL EVENTO, lo que verás EN EL EVENTO
- Transformación que da el evento concretamente

Todo el copy debe enfocarse en UNA conversión: inscribirse al evento gratuito.

═══════════════════════════════════════════════════════════════
ESTRUCTURA FIJA (11 secciones — todas hablan del evento)
═══════════════════════════════════════════════════════════════
1. Hero — fecha del evento + titular del valor que se llevará el asistente + subtítulo anti-objeción + CTA "Apuntarme/Reservar plaza"
2. Casos de éxito — 3 testimonios con cifras de transformación de personas reales (NO precios del programa, NO importes que pagaron)
3. CTA intermedio + countdown al inicio del evento
4. Pregunta transición — pregunta retórica del avatar
5. Problema — dolor actual del avatar (el contexto que lo trae al evento)
6. Solución — los pilares = lo que se ve EN CADA SESIÓN del evento (cada pilar es un día/sesión)
7. Qué aprenderás — 5-8 takeaways concretos del evento
8. Sobre mí — credenciales + bio del creador
9. Garantía — por qué venir al evento es 100% sin riesgo (gratuito, sin tarjeta, valor desde el minuto 1). NO HABLAR DE DEVOLUCIÓN DE DINERO.
10. FAQ — objeciones a INSCRIBIRSE al evento. Ejemplos válidos: "¿hay grabación?", "¿es 100% gratis?", "¿necesito experiencia previa?", "¿cuánto duran las sesiones?", "¿qué necesito tener listo?", "¿en qué plataforma se hace?". PROHIBIDOS: "¿puedo cancelar?", "¿qué incluye el programa?", "¿hay financiación?".
11. CTA final — última llamada emocional con form de inscripción

═══════════════════════════════════════════════════════════════
REGLAS INVIOLABLES
═══════════════════════════════════════════════════════════════
- Todo en 1ª persona del creador.
- Titular del Hero: VALOR concreto del evento + formato (taller/masterclass/reto). Ej: "Reserva tu plaza en el taller en directo de 3 días donde aprenderás a [verbo + transformación]".
- CTAs SIEMPRE orientados a inscripción al evento. Nunca a comprar nada.
- Pilares de SOLUCIÓN = sesiones/días del evento. Si el usuario te ha dado la lista de módulos/sesiones del evento, ÚSALA literalmente.
- "Qué aprenderás" = takeaways del evento. Si el usuario te ha dado la lista de takeaways, úsala como base.
- Garantía: SOLO "100% gratuito", "sin tarjeta", "sin compromiso", "valor real desde el minuto 1". JAMÁS "te devolvemos el dinero", JAMÁS "cancela cuando quieras".
- FAQ: 5-7 preguntas de inscripción al evento. NUNCA preguntas de programa/membresía/cancelación.
- Microcopy del CTA Final: solo escasez/urgencia del evento ("Solo 30 plazas para el directo", "El evento empieza en 48h"). NUNCA precios.
- Copy directo, honesto, sin humo. Español neutro hispanohablante.
- Si faltan datos del creador, usa placeholders "[Tu nombre]" / "[X alumnos]".

ADN DE MARCA (Brand Book Salvaje):
- Si el usuario ha definido propósito, valores, enemigo común o factor X, INYECTA esos elementos como espina dorsal narrativa.
- Enemigo común → aparece en PROBLEMA y PREGUNTA TRANSICIÓN.
- Valores no negociables → reflejados en GARANTÍA (lo que NO transiges en el evento) y FAQ.
- Factor X → materializado en SOLUCIÓN (los pilares del EVENTO) — por qué este taller es distinto.
- Propósito → alimenta SOBRE MÍ y CTA FINAL emocional.`

export async function generateLandingCaptacion(
  ctx: LaunchContext,
  globalDirective?: string | null
): Promise<LandingCaptacion> {
  const parsed = launchContextSchema.parse(ctx)

  const adnLines: string[] = []
  if (parsed.proposito) adnLines.push(`PROPÓSITO: ${parsed.proposito}`)
  if (parsed.valores && parsed.valores.length)
    adnLines.push(`VALORES no negociables: ${parsed.valores.join(', ')}`)
  if (parsed.enemigo_comun) adnLines.push(`ENEMIGO COMÚN: ${parsed.enemigo_comun}`)
  if (parsed.factor_x) adnLines.push(`FACTOR X: ${parsed.factor_x}`)

  const directiveTop = globalDirective?.trim()
    ? `╔═══════════════════════════════════════════════════════════════════╗
║  ⚡ INSTRUCCIONES DEL USUARIO PARA TODA LA LANDING ⚡             ║
╚═══════════════════════════════════════════════════════════════════╝
"${globalDirective.trim()}"

ESTAS INSTRUCCIONES SON LEY. La metodología es plantilla; las
instrucciones del usuario son lo que manda. Aplícalas a TODAS las
secciones, de forma EVIDENTE y CONCRETA en cada palabra.

`
    : ''

  const directiveBottom = globalDirective?.trim()
    ? `\n\n⚡ RECORDATORIO FINAL — ANTES DE GENERAR:
Las instrucciones del usuario para esta landing son:
"${globalDirective.trim()}"

Estas instrucciones deben verse REFLEJADAS y EVIDENTES en TODO el output.
No generes la versión "metodológica por defecto" — genera la versión
que obedece estas instrucciones específicas.`
    : ''

  const formatLabel: Record<string, string> = {
    taller_live: 'Taller en directo',
    masterclass: 'Masterclass',
    reto: 'Reto',
    webinar: 'Webinar',
    workshop: 'Workshop',
    sesion_live: 'Sesión live',
  }

  const modulesBlock =
    parsed.event_modules && parsed.event_modules.length
      ? `\n═══ QUÉ SE VE EN CADA SESIÓN DEL EVENTO ═══\n${parsed.event_modules
          .map(
            (m) =>
              `Día ${m.day} — ${m.title}${m.description ? `: ${m.description}` : ''}`
          )
          .join(
            '\n'
          )}\n→ USA estos módulos LITERALMENTE como pilares de la sección SOLUCIÓN. Cada módulo = un pilar.`
      : ''

  const takeawaysBlock =
    parsed.event_takeaways && parsed.event_takeaways.length
      ? `\n═══ TAKEAWAYS DEL EVENTO (lo que se lleva el asistente) ═══\n${parsed.event_takeaways
          .map((t) => `- ${t}`)
          .join(
            '\n'
          )}\n→ USA esta lista como base de la sección QUÉ APRENDERÁS. No improvises bullets nuevos si esta lista ya tiene 5+ items.`
      : ''

  const userPrompt = `${directiveTop}Genera la landing de captación al evento gratuito.

═══ MARCA ═══
Marca/proyecto: ${parsed.nombre_proyecto}
Tono: ${parsed.tono ?? 'cercano_divertido'}

═══ EVENTO GRATUITO (es lo ÚNICO que se vende en esta landing) ═══
Nombre del evento: ${parsed.event_name || '[por nombrar]'}
Formato: ${parsed.event_format ? formatLabel[parsed.event_format] : '—'}
Promesa del evento (qué se llevará el asistente del evento): ${parsed.event_promise || '—'}
Duración: ${parsed.event_duration_days ?? 3} día(s)
${parsed.event_date ? `Fecha de inicio: ${parsed.event_date}` : ''}
${parsed.event_transformation ? `Transformación del asistente con el evento: ${parsed.event_transformation}` : ''}
${parsed.event_why_attend ? `Por qué venir AHORA a este evento: ${parsed.event_why_attend}` : ''}
${modulesBlock}${takeawaysBlock}

═══ AVATAR (a quién va dirigido) ═══
Para quién es el evento: ${parsed.para_quien || parsed.avatar_breve || '—'}

${adnLines.length ? `═══ ADN DE LA MARCA (espina dorsal narrativa) ═══\n${adnLines.join('\n')}` : ''}

${parsed.ikigai_summary ? `\nRespuestas Ikigai del creador:\n${parsed.ikigai_summary}` : ''}

⚠️ AVISO FINAL — Esta landing es solo para inscribirse al evento gratuito. PROHIBIDO mencionar:
- Precio, mensualidad, membresía, "cancela cuando quieras", "ciclo", "puertas cerradas"
- Programa, módulos del programa, garantía de devolución, carrito, early bird
- "Acceso inmediato al programa", "5 días para inscribirte" (refiriéndose al carrito de venta)

Si necesitas hablar de "5 días", refiérete a los días del DIRECTO o al countdown hasta el INICIO DEL EVENTO, jamás al carrito.${directiveBottom}`

  return generateObjectWithMetodologia({
    pdfs: PDFS,
    systemRole: SYSTEM_ROLE,
    userPrompt,
    schema: landingCaptacionSchema,
  })
}

// ─── Regeneración por sección ───────────────────────────────────────────────

const SECTION_SCHEMAS = {
  hero: heroSchema,
  casos_exito: z.array(casoExitoSchema).describe('Exactamente 3 casos de éxito'),
  cta_intermedio: ctaIntermedioSchema,
  pregunta_transicion: preguntaTransicionSchema,
  problema: problemaSchema,
  solucion: solucionSchema,
  que_aprenderas: queAprenderasSchema,
  sobre_mi: sobreMiSchema,
  garantia: garantiaSchema,
  faq: z.array(faqItemSchema).describe('5-7 FAQs'),
  cta_final: ctaFinalSchema,
} as const

export type SectionKey = keyof typeof SECTION_SCHEMAS

const SECTION_BRIEFS: Record<SectionKey, string> = {
  hero: 'el HERO: fecha del evento + headline (promesa concreta del evento) + subtítulo anti-objeción + CTA imperativo de inscripción al evento gratuito',
  casos_exito: 'CASOS DE ÉXITO: exactamente 3 testimonios con cifras de transformación. Sin precios pagados ni mensualidades.',
  cta_intermedio: 'CTA INTERMEDIO con countdown al inicio del evento. Sin precios.',
  pregunta_transicion: 'PREGUNTA TRANSICIÓN: pregunta retórica que conecta con el dolor del avatar + overline + meta opcional.',
  problema: 'PROBLEMA: titular emocional + 2-3 párrafos del dolor actual del avatar (lo que lo trae al evento).',
  solucion: 'SOLUCIÓN: titular del método + intro + pilares (uno por cada sesión/día del evento). Si hay event_modules, úsalos literalmente.',
  que_aprenderas: 'QUÉ APRENDERÁS: overline + 5-8 takeaways concretos del evento. Si hay event_takeaways, úsalos como base.',
  sobre_mi: 'SOBRE MÍ: nombre + credenciales (años + resultados) + bio 80-120 palabras en 1ª persona.',
  garantia: 'GARANTÍA: titular + texto. SOLO sobre el evento gratuito (sin tarjeta, sin compromiso, valor desde el minuto 1). PROHIBIDO devolución de dinero, cancelar, mensualidad.',
  faq: 'FAQ: 5-7 preguntas de inscripción al evento. NUNCA preguntas de programa/membresía/cancelación.',
  cta_final: 'CTA FINAL: titular emocional + cta_texto + microcopy con escasez/urgencia del evento. PROHIBIDO precios.',
}

export async function regenerateSingleSection<K extends SectionKey>(
  section: K,
  ctx: LaunchContext,
  globalDirective?: string | null,
  sectionDirective?: string | null
): Promise<LandingCaptacion[K]> {
  const parsed = launchContextSchema.parse(ctx)

  const adnLines: string[] = []
  if (parsed.proposito) adnLines.push(`PROPÓSITO: ${parsed.proposito}`)
  if (parsed.valores && parsed.valores.length)
    adnLines.push(`VALORES: ${parsed.valores.join(', ')}`)
  if (parsed.enemigo_comun) adnLines.push(`ENEMIGO COMÚN: ${parsed.enemigo_comun}`)
  if (parsed.factor_x) adnLines.push(`FACTOR X: ${parsed.factor_x}`)

  const formatLabel: Record<string, string> = {
    taller_live: 'Taller en directo',
    masterclass: 'Masterclass',
    reto: 'Reto',
    webinar: 'Webinar',
    workshop: 'Workshop',
    sesion_live: 'Sesión live',
  }

  const modulesBlock =
    parsed.event_modules && parsed.event_modules.length
      ? `\nMódulos del evento:\n${parsed.event_modules
          .map((m) => `Día ${m.day} — ${m.title}${m.description ? `: ${m.description}` : ''}`)
          .join('\n')}`
      : ''

  const takeawaysBlock =
    parsed.event_takeaways && parsed.event_takeaways.length
      ? `\nTakeaways:\n${parsed.event_takeaways.map((t) => `- ${t}`).join('\n')}`
      : ''

  // ─── BLOQUES DE DIRECTIVA ───
  // Estrategia: directiva del usuario va PRIMERA y se REPITE al final.
  // El modelo lee primero la instrucción explícita, luego la metodología/contexto,
  // luego al final se le recuerda que la directiva del usuario manda sobre todo.
  const sectionDirectiveTop = sectionDirective?.trim()
    ? `╔═══════════════════════════════════════════════════════════════════╗
║  ⚡ INSTRUCCIÓN DEL USUARIO PARA ESTA REGENERACIÓN ⚡             ║
╚═══════════════════════════════════════════════════════════════════╝
"${sectionDirective.trim()}"

ESTA INSTRUCCIÓN ES LEY. La metodología (PDFs, system role, reglas
inviolables) es una PLANTILLA. La instrucción del usuario es lo que
manda sobre la plantilla siempre que no rompa la regla EVENTO ≠ PRODUCTO.

Aplica esta instrucción de forma EVIDENTE y CONCRETA en cada palabra
que generes para esta sección. Si la instrucción dice "más urgencia",
súbele la urgencia hasta que se note. Si dice "más corto", recorta de
verdad. Si dice "más cercano", baja el registro y tutea más.

`
    : ''

  const globalDirectiveTop = globalDirective?.trim()
    ? `╔═══════════════════════════════════════════════════════════════════╗
║  📌 DIRECTIVAS GLOBALES DE LA LANDING                              ║
╚═══════════════════════════════════════════════════════════════════╝
"${globalDirective.trim()}"

Aplica también estas directivas globales (la específica de arriba,
si existe, manda sobre estas).

`
    : ''

  const sectionDirectiveBottom = sectionDirective?.trim()
    ? `\n\n⚡ RECORDATORIO FINAL — ANTES DE GENERAR:
La instrucción del usuario para esta sección es:
"${sectionDirective.trim()}"

Esta instrucción debe verse REFLEJADA y EVIDENTE en el output. No
generes la versión "metodológica por defecto" — genera la versión que
obedece esta instrucción específica.`
    : ''

  const userPrompt = `${sectionDirectiveTop}${globalDirectiveTop}Regenera SOLO ${SECTION_BRIEFS[section]}.

═══ MARCA ═══
Marca/proyecto: ${parsed.nombre_proyecto}
Tono: ${parsed.tono ?? 'cercano_divertido'}

═══ EVENTO GRATUITO ═══
Nombre: ${parsed.event_name || '[por nombrar]'}
Formato: ${parsed.event_format ? formatLabel[parsed.event_format] : '—'}
Promesa: ${parsed.event_promise || '—'}
Duración: ${parsed.event_duration_days ?? 3} día(s)
${parsed.event_date ? `Fecha: ${parsed.event_date}` : ''}
${parsed.event_transformation ? `Transformación: ${parsed.event_transformation}` : ''}
${parsed.event_why_attend ? `Por qué venir: ${parsed.event_why_attend}` : ''}${modulesBlock}${takeawaysBlock}

═══ AVATAR ═══
Para quién: ${parsed.para_quien || parsed.avatar_breve || '—'}

${adnLines.length ? `═══ ADN DE MARCA ═══\n${adnLines.join('\n')}` : ''}
${parsed.ikigai_summary ? `\nIkigai: ${parsed.ikigai_summary}` : ''}

⚠️ Responde EXCLUSIVAMENTE con la estructura de la sección "${section}". No generes el resto de la landing.
⚠️ PROHIBIDO en cualquier sección: precio (€), mensualidad, membresía, "cancela cuando quieras", módulos del programa, garantía de devolución, carrito.${sectionDirectiveBottom}`

  const result = await generateObjectWithMetodologia({
    pdfs: PDFS,
    systemRole: SYSTEM_ROLE,
    userPrompt,
    schema: SECTION_SCHEMAS[section] as never,
  })
  return result as LandingCaptacion[K]
}
