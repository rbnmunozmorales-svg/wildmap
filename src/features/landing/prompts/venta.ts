// v1.0 — 2026-04-25 · Landing de venta (programa/producto)
// Esta es la página DE VENTA que se muestra al final del evento gratuito.
// Aquí SÍ se habla de precio, mensualidad, módulos del programa, garantía
// de devolución, opciones de pago y carrito.

import { z } from 'zod'
import { generateObjectWithMetodologia } from '@/features/ai/services/callWithMetodologia'
import { launchContextSchema, type LaunchContext } from '@/features/ai/types'

const PDFS = [
  '15_📜 Como Escribir anuncios ganadores.pdf',
  '18_M3 - PROPUESTA UNICA DE VALOR.pdf',
  '11_📜 Manual Del Gran Vendedor Salvaje.pdf',
] as const

// ─── Schemas ────────────────────────────────────────────────────────────────

export const heroVentaSchema = z.object({
  overline: z.string().describe('Pre-titular corto. Ej. "Programa de 12 semanas · Cohorte Octubre"'),
  headline: z.string().describe('Promesa principal del programa. Resultado tangible + tiempo. Máx 18 palabras.'),
  subhead: z.string().describe('Bajada que aclara para quién es y qué consigues. 25-40 palabras.'),
  precio_destacado: z.string().describe('Precio en formato corto. Ej. "Desde 87€/mes" o "1.200€ pago único"'),
  cta_text: z.string().describe('Imperativo. Ej. "QUIERO ENTRAR AL PROGRAMA"'),
  urgency_label: z.string().describe('Microcopy de escasez bajo el botón. Ej. "Cierra el carrito en 48h"'),
})
export type HeroVenta = z.infer<typeof heroVentaSchema>

export const transformacionSchema = z.object({
  overline: z.string().describe('Ej. "TU SITUACIÓN HOY VS DENTRO DE 12 SEMANAS"'),
  antes: z
    .array(z.string())
    .describe('3-5 frases del estado ACTUAL del avatar. Concretas, dolorosas, en 1ª persona.'),
  despues: z
    .array(z.string())
    .describe('3-5 frases del estado DESPUÉS del programa. Concretas, medibles, mismo formato que antes/.'),
})
export type Transformacion = z.infer<typeof transformacionSchema>

export const incluyeSchema = z.object({
  titulo: z.string().describe('Ej. "Esto es lo que te llevas dentro del programa"'),
  items: z
    .array(
      z.object({
        nombre: z.string().describe('Nombre corto del entregable'),
        descripcion: z
          .string()
          .describe('Una línea concreta de qué es y para qué sirve'),
      })
    )
    .describe('5-8 entregables del programa: sesiones, materiales, comunidad, soporte, etc.'),
})
export type Incluye = z.infer<typeof incluyeSchema>

export const modulosProgramaSchema = z.object({
  titulo: z.string().describe('Ej. "El recorrido del programa"'),
  modulos: z
    .array(
      z.object({
        numero: z.string().describe('01, 02, 03...'),
        nombre: z.string().describe('Nombre del módulo'),
        descripcion: z.string().describe('Qué consigue el alumno tras este módulo'),
        sesiones: z.array(z.string()).describe('2-4 lecciones/sesiones del módulo'),
      })
    )
    .describe('4-8 módulos progresivos. Cada uno con 2-4 sesiones.'),
})
export type ModulosPrograma = z.infer<typeof modulosProgramaSchema>

export const bonusSchema = z.object({
  titulo: z.string().describe('Ej. "Y además, estos bonus ESTA cohorte"'),
  items: z
    .array(
      z.object({
        nombre: z.string().describe('Nombre del bonus'),
        descripcion: z.string().describe('Qué incluye y por qué importa'),
        valor_estimado: z
          .string()
          .describe('Valor de mercado estimado, ej. "Valor: 297€"'),
      })
    )
    .describe('3-5 bonus que aumentan el valor percibido'),
})
export type Bonus = z.infer<typeof bonusSchema>

export const testimonioVentaSchema = z.object({
  nombre: z.string(),
  cifra: z.string().describe('Resultado medible. Ej. "+12k€ en 90 días"'),
  cita: z.string().describe('Testimonio en 1ª persona, 25-50 palabras, con números'),
  rol: z.string().describe('Profesión / contexto, 3-6 palabras'),
})
export type TestimonioVenta = z.infer<typeof testimonioVentaSchema>

export const sobreMiVentaSchema = z.object({
  nombre: z.string(),
  credenciales: z
    .string()
    .describe('1 línea con años + resultados medibles. Ej. "+8 años · 200 alumnas · 1M€ facturado"'),
  bio: z.string().describe('Biografía orientada a venta: por qué tú, qué hace tu método único. 100-150 palabras.'),
})
export type SobreMiVenta = z.infer<typeof sobreMiVentaSchema>

export const pricingSchema = z.object({
  overline: z.string().describe('Ej. "INVERSIÓN EN TU TRANSFORMACIÓN"'),
  titulo: z.string().describe('Ej. "El programa entero, sin recortes"'),
  precio_principal: z.string().describe('Precio destacado, ej. "1.200€" o "97€/mes"'),
  precio_compare: z
    .string()
    .optional()
    .describe('Precio tachado opcional, ej. "Antes: 1.800€"'),
  unidad: z
    .string()
    .describe('Etiqueta bajo el precio. Ej. "Pago único", "12 cuotas mensuales", "Acceso de por vida"'),
  highlights: z
    .array(z.string())
    .describe('4-6 bullets del valor recibido. Cada uno empieza con "✓"'),
  early_bird: z
    .string()
    .optional()
    .describe('Beneficio por entrar AHORA. Ej. "Hasta el 30/04: 200€ de descuento"'),
  cta_text: z.string().describe('CTA directo a checkout. Ej. "QUIERO MI PLAZA"'),
  payment_options: z
    .array(z.string())
    .describe('2-4 opciones de pago disponibles. Ej. ["Pago único 1.200€", "3 cuotas de 420€", "12 cuotas de 110€"]'),
})
export type Pricing = z.infer<typeof pricingSchema>

export const garantiaVentaSchema = z.object({
  titulo: z.string().describe('Ej. "Garantía de devolución de 14 días"'),
  texto: z
    .string()
    .describe('60-90 palabras. Explica plazo, condiciones, por qué la das. Tono honesto, no defensivo.'),
})
export type GarantiaVenta = z.infer<typeof garantiaVentaSchema>

export const faqVentaItemSchema = z.object({
  pregunta: z.string(),
  respuesta: z.string().describe('60-120 palabras, tono cercano, resuelve la objeción'),
})
export type FaqVentaItem = z.infer<typeof faqVentaItemSchema>

export const ctaFinalVentaSchema = z.object({
  titulo: z.string().describe('Última llamada emocional con escasez'),
  microcopy: z
    .string()
    .describe('Subtítulo con condiciones (cierre del carrito, plazas disponibles, etc.)'),
  cta_text: z.string().describe('CTA al carrito. Ej. "ENTRAR AL PROGRAMA AHORA"'),
})
export type CtaFinalVenta = z.infer<typeof ctaFinalVentaSchema>

// ─── Schema completo ───

export const landingVentaSchema = z.object({
  hero_venta: heroVentaSchema,
  transformacion: transformacionSchema,
  incluye: incluyeSchema,
  modulos_programa: modulosProgramaSchema,
  bonus: bonusSchema,
  testimonios_venta: z
    .array(testimonioVentaSchema)
    .describe('Exactamente 3 testimonios con cifras'),
  sobre_mi_venta: sobreMiVentaSchema,
  pricing: pricingSchema,
  garantia_venta: garantiaVentaSchema,
  faq_venta: z
    .array(faqVentaItemSchema)
    .describe('5-7 FAQs orientadas a OBJECIONES DE COMPRA (precio, tiempo, dudas técnicas, garantía...)'),
  cta_final_venta: ctaFinalVentaSchema,
})
export type LandingVenta = z.infer<typeof landingVentaSchema>
export type VentaSection = keyof LandingVenta

// ─── Generador completo ───

const SYSTEM_ROLE = `Eres el generador del LANDING DE VENTA del programa/producto en Emprendimiento Salvaje.

⚠️ ESTA NO ES LA LANDING DE CAPTACIÓN. Esta es la PÁGINA DE VENTA que se muestra al final del evento gratuito (o que se visita directamente cuando hay un lead muy caliente).

═══════════════════════════════════════════════════════════════
QUÉ SÍ APARECE AQUÍ (a diferencia de la captación)
═══════════════════════════════════════════════════════════════
- Precio numérico (€) explícito y destacado
- Opciones de pago: pago único, cuotas mensuales, financiación
- Mensualidad / cuota / cohorte / membresía si aplica
- Módulos del programa con sesiones detalladas
- Stack de bonus con valor estimado
- Garantía de devolución de dinero (días, condiciones)
- Carrito abierto / cierre con countdown
- Comparativa antes/después específica
- Early bird, descuento, urgencia legítima

═══════════════════════════════════════════════════════════════
ESTRUCTURA FIJA (11 secciones — todas hablan del PROGRAMA)
═══════════════════════════════════════════════════════════════
1. HERO_VENTA — overline + headline (resultado + tiempo) + subhead (para quién es) + precio destacado + CTA carrito + microcopy de escasez
2. TRANSFORMACION — antes vs después en 3-5 puntos por columna, concreto
3. INCLUYE — checklist visual de 5-8 entregables del programa
4. MODULOS_PROGRAMA — 4-8 módulos numerados con sesiones por módulo
5. BONUS — 3-5 bonus con valor estimado
6. TESTIMONIOS_VENTA — 3 casos de éxito con cifras medibles
7. SOBRE_MI_VENTA — bio orientada a venta (por qué tú)
8. PRICING — precio principal + opciones de pago + early bird + highlights + CTA
9. GARANTIA_VENTA — devolución 14 días con condiciones claras
10. FAQ_VENTA — 5-7 preguntas que resuelven OBJECIONES DE COMPRA
11. CTA_FINAL_VENTA — última llamada emocional con escasez

═══════════════════════════════════════════════════════════════
REGLAS INVIOLABLES
═══════════════════════════════════════════════════════════════
- Todo el copy debe enfocarse en UNA conversión: comprar el programa.
- 1ª persona del creador.
- Si el usuario te dio precio_final, precio_mensual, precio_early_bird → ÚSALOS LITERALMENTE.
- Si el usuario te dio que_incluye, duracion_programa, num_sesiones → ÚSALOS para construir INCLUYE y MODULOS.
- Cifras de testimonios = transformaciones del producto, no del evento gratuito.
- FAQ_VENTA cubre objeciones reales: "¿es para mí si...", "¿cuánto tiempo necesito a la semana?", "¿hay financiación?", "¿qué pasa si no me funciona?", "¿cómo funciona la garantía?", "¿es en directo o grabado?".
- Tono honesto, no humo. Habla como vendedor consciente, no como guru.
- Español neutro hispanohablante.

ADN DE MARCA (Brand Book Salvaje):
- Si hay propósito, valores, enemigo común o factor X → INYÉCTALOS.
- Enemigo común aparece en TRANSFORMACION (antes/) y FAQ.
- Factor X aparece en INCLUYE y SOBRE_MI_VENTA — qué te diferencia.
- Propósito alimenta CTA_FINAL_VENTA emocional.`

// ─── Generador completo + por sección ───

const SECTION_SCHEMAS = {
  hero_venta: heroVentaSchema,
  transformacion: transformacionSchema,
  incluye: incluyeSchema,
  modulos_programa: modulosProgramaSchema,
  bonus: bonusSchema,
  testimonios_venta: z.array(testimonioVentaSchema),
  sobre_mi_venta: sobreMiVentaSchema,
  pricing: pricingSchema,
  garantia_venta: garantiaVentaSchema,
  faq_venta: z.array(faqVentaItemSchema),
  cta_final_venta: ctaFinalVentaSchema,
} as const

const SECTION_BRIEFS: Record<VentaSection, string> = {
  hero_venta: 'el HERO_VENTA: overline + headline (resultado + tiempo) + subhead + precio destacado + CTA + microcopy de escasez',
  transformacion: 'TRANSFORMACION: overline + array antes (3-5 frases del estado actual) + array después (3-5 frases del estado tras el programa)',
  incluye: 'INCLUYE: titulo + 5-8 items con nombre y descripción de cada entregable del programa',
  modulos_programa: 'MODULOS_PROGRAMA: titulo + 4-8 módulos con número, nombre, descripción y 2-4 sesiones cada uno',
  bonus: 'BONUS: titulo + 3-5 items con nombre, descripción y valor_estimado',
  testimonios_venta: '3 testimonios con nombre, cifra (resultado medible), cita y rol',
  sobre_mi_venta: 'SOBRE_MI_VENTA: nombre + credenciales (años + resultados) + bio orientada a venta (100-150 palabras)',
  pricing: 'PRICING: overline + titulo + precio_principal + precio_compare opcional + unidad + 4-6 highlights ✓ + early_bird opcional + cta_text + payment_options',
  garantia_venta: 'GARANTIA_VENTA: titulo + texto explicando plazo y condiciones de devolución (60-90 palabras)',
  faq_venta: '5-7 FAQs orientadas a objeciones de compra (precio, tiempo, dudas técnicas, garantía)',
  cta_final_venta: 'CTA_FINAL_VENTA: titulo emocional + microcopy con escasez + cta_text al carrito',
}

function buildContextBlock(parsed: LaunchContext): string {
  const adnLines: string[] = []
  if (parsed.proposito) adnLines.push(`PROPÓSITO: ${parsed.proposito}`)
  if (parsed.valores && parsed.valores.length)
    adnLines.push(`VALORES: ${parsed.valores.join(', ')}`)
  if (parsed.enemigo_comun) adnLines.push(`ENEMIGO COMÚN: ${parsed.enemigo_comun}`)
  if (parsed.factor_x) adnLines.push(`FACTOR X: ${parsed.factor_x}`)

  const priceLines: string[] = []
  if (parsed.precio_final) priceLines.push(`Precio único: ${parsed.precio_final}€`)
  if (parsed.precio_mensual) priceLines.push(`Precio mensual: ${parsed.precio_mensual}€/mes`)
  if (parsed.precio_early_bird)
    priceLines.push(`Early bird: ${parsed.precio_early_bird}€`)
  if (parsed.cart_open_days)
    priceLines.push(`Días con carrito abierto: ${parsed.cart_open_days}`)

  return `═══ MARCA ═══
Marca/proyecto: ${parsed.nombre_proyecto}
Tono: ${parsed.tono ?? 'cercano_divertido'}

═══ PRODUCTO/PROGRAMA (es lo que se vende aquí) ═══
Tipo: ${parsed.producto_tipo || '—'}
Nombre: ${parsed.producto_nombre || '—'}
Resultado prometido: ${parsed.resultado_prometido || '—'}
Para quién es: ${parsed.para_quien || parsed.avatar_breve || '—'}
Qué incluye: ${parsed.que_incluye || '—'}
Duración: ${parsed.duracion_programa || '—'}
Periodicidad: ${parsed.periodicidad || '—'}
Modalidad: ${parsed.modalidad || '—'}
${parsed.num_sesiones ? `Nº sesiones: ${parsed.num_sesiones}` : ''}
${parsed.num_plazas ? `Plazas: ${parsed.num_plazas}` : ''}
${priceLines.length ? `\nPRECIO Y CARRITO:\n${priceLines.join('\n')}` : ''}

${adnLines.length ? `═══ ADN DE MARCA ═══\n${adnLines.join('\n')}` : ''}
${parsed.ikigai_summary ? `\nIkigai: ${parsed.ikigai_summary}` : ''}`
}

export async function generateLandingVenta(
  ctx: LaunchContext,
  globalDirective?: string | null
): Promise<LandingVenta> {
  const parsed = launchContextSchema.parse(ctx)

  const directiveTop = globalDirective?.trim()
    ? `╔═══════════════════════════════════════════════════════════════════╗
║  ⚡ INSTRUCCIONES DEL USUARIO PARA TODA LA LANDING DE VENTA ⚡    ║
╚═══════════════════════════════════════════════════════════════════╝
"${globalDirective.trim()}"

ESTAS INSTRUCCIONES SON LEY. La metodología es plantilla; las
instrucciones del usuario son lo que manda. Aplícalas a TODAS las
secciones, de forma EVIDENTE y CONCRETA en cada palabra.

`
    : ''

  const directiveBottom = globalDirective?.trim()
    ? `\n\n⚡ RECORDATORIO FINAL: las instrucciones del usuario son "${globalDirective.trim()}". Aplícalas de forma evidente en TODO el output.`
    : ''

  const userPrompt = `${directiveTop}Genera la landing de venta del programa.

${buildContextBlock(parsed)}

⚠️ Esta página VENDE el programa. AQUÍ SÍ aparecen precio, módulos, garantía, opciones de pago, urgencia. NO escondas nada.${directiveBottom}`

  return generateObjectWithMetodologia({
    pdfs: PDFS,
    systemRole: SYSTEM_ROLE,
    userPrompt,
    schema: landingVentaSchema,
  })
}

export async function regenerateVentaSection<K extends VentaSection>(
  section: K,
  ctx: LaunchContext,
  globalDirective?: string | null,
  sectionDirective?: string | null
): Promise<LandingVenta[K]> {
  const parsed = launchContextSchema.parse(ctx)

  const sectionDirectiveTop = sectionDirective?.trim()
    ? `╔═══════════════════════════════════════════════════════════════════╗
║  ⚡ INSTRUCCIÓN DEL USUARIO PARA ESTA REGENERACIÓN ⚡             ║
╚═══════════════════════════════════════════════════════════════════╝
"${sectionDirective.trim()}"

ESTA INSTRUCCIÓN ES LEY. La metodología es una PLANTILLA; la
instrucción del usuario manda sobre la plantilla.

Aplica esta instrucción de forma EVIDENTE y CONCRETA en cada palabra
que generes para esta sección. Si la instrucción dice "más urgencia",
súbele la urgencia hasta que se note. Si dice "enfatiza el ROI", deja
los números mucho más visibles. Si dice "más corto", recorta de verdad.

`
    : ''

  const globalDirectiveTop = globalDirective?.trim()
    ? `╔═══════════════════════════════════════════════════════════════════╗
║  📌 DIRECTIVAS GLOBALES DE LA LANDING DE VENTA                     ║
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

${buildContextBlock(parsed)}

⚠️ Responde EXCLUSIVAMENTE con la estructura de la sección "${section}". No generes el resto de la landing.${sectionDirectiveBottom}`

  const result = await generateObjectWithMetodologia({
    pdfs: PDFS,
    systemRole: SYSTEM_ROLE,
    userPrompt,
    schema: SECTION_SCHEMAS[section] as never,
  })
  return result as LandingVenta[K]
}
