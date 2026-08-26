// Generador IA v2: produce y regenera bloques tipados.
// Para la generación inicial: la IA NO inventa estructura — recibe una
// secuencia ordenada de tipos de bloques (la "receta" metodológica) y
// genera SOLO el data de cada uno. El layout final es la lista de bloques
// con sus IDs, en orden, listos para guardar.

import { z } from 'zod'
import { generateObjectWithMetodologia } from '@/features/ai/services/callWithMetodologia'
import { launchContextSchema, type LaunchContext } from '@/features/ai/types'
import {
  blockSchema,
  type Block,
  type BlockType,
  type DataOf,
  // schemas individuales:
  heroCaptacionDataSchema,
  casosExitoDataSchema,
  ctaIntermedioDataSchema,
  preguntaTransicionDataSchema,
  problemaDataSchema,
  solucionDataSchema,
  queAprenderasDataSchema,
  sobreMiDataSchema,
  garantiaDataSchema,
  faqDataSchema,
  ctaFinalDataSchema,
  heroVentaDataSchema,
  transformacionDataSchema,
  incluyeDataSchema,
  modulosProgramaDataSchema,
  bonusDataSchema,
  testimoniosVentaDataSchema,
  sobreMiVentaDataSchema,
  pricingDataSchema,
  garantiaVentaDataSchema,
  faqVentaDataSchema,
  ctaFinalVentaDataSchema,
  headingDataSchema,
  paragraphDataSchema,
  buttonDataSchema,
  quoteDataSchema,
  bulletsDataSchema,
} from './schema'
import { newBlock, BLOCK_REGISTRY } from './blockRegistry'

const PDFS_CAPTACION = [
  '15_📜 Como Escribir anuncios ganadores.pdf',
  '18_M3 - PROPUESTA UNICA DE VALOR.pdf',
  '11_📜 Manual Del Gran Vendedor Salvaje.pdf',
] as const

const PDFS_VENTA = [
  '15_📜 Como Escribir anuncios ganadores.pdf',
  '18_M3 - PROPUESTA UNICA DE VALOR.pdf',
  '11_📜 Manual Del Gran Vendedor Salvaje.pdf',
] as const

// ─── "Recetas" del layout inicial por kind ──────────────────────────────────

const CAPTACION_RECIPE: BlockType[] = [
  'hero_captacion',
  'casos_exito',
  'cta_intermedio',
  'pregunta_transicion',
  'problema',
  'solucion',
  'que_aprenderas',
  'sobre_mi',
  'garantia',
  'faq',
  'cta_final',
]

const VENTA_RECIPE: BlockType[] = [
  'hero_venta',
  'transformacion',
  'incluye',
  'modulos_programa',
  'bonus',
  'testimonios_venta',
  'sobre_mi_venta',
  'pricing',
  'garantia_venta',
  'faq_venta',
  'cta_final_venta',
]

// ─── System roles compartidos con V1 (reusables) ────────────────────────────

const SYSTEM_CAPTACION = `Eres el generador del landing de captación al EVENTO GRATUITO de Emprendimiento Salvaje.

⚠️ EVENTO ≠ PRODUCTO. Esta landing inscribe al evento gratuito. JAMÁS habla de precio del programa, mensualidad, módulos del programa, garantía de devolución, carrito, o cualquier cosa que pertenezca a la página de venta posterior.

Genera copy concreto, en 1ª persona del creador, español neutro hispanohablante.

Si el creador te ha pasado event_modules → ÚSALOS LITERALMENTE como pilares de SOLUCIÓN.
Si te ha pasado event_takeaways → ÚSALOS como base de QUÉ APRENDERÁS.

PALABRAS PROHIBIDAS: precio (€), mensualidad, membresía, "cancela cuando quieras", módulos del programa, garantía de devolución, carrito.`

const SYSTEM_VENTA = `Eres el generador del LANDING DE VENTA del programa/producto en Emprendimiento Salvaje.

Esta página VENDE el programa. AQUÍ SÍ aparecen precio numérico, opciones de pago, módulos del programa con sesiones, garantía de devolución, carrito, urgencia legítima, comparativa antes/después.

Genera copy concreto, en 1ª persona del creador, español neutro hispanohablante.
Si el usuario pasó precio_final/precio_mensual/precio_early_bird → ÚSALOS LITERALMENTE.
Si pasó que_incluye, duracion_programa, num_sesiones → ÚSALOS para construir INCLUYE y MODULOS.`

// ─── Map: type → schema individual ──────────────────────────────────────────

const DATA_SCHEMA: Partial<Record<BlockType, z.ZodTypeAny>> = {
  hero_captacion: heroCaptacionDataSchema,
  casos_exito: casosExitoDataSchema,
  cta_intermedio: ctaIntermedioDataSchema,
  pregunta_transicion: preguntaTransicionDataSchema,
  problema: problemaDataSchema,
  solucion: solucionDataSchema,
  que_aprenderas: queAprenderasDataSchema,
  sobre_mi: sobreMiDataSchema,
  garantia: garantiaDataSchema,
  faq: faqDataSchema,
  cta_final: ctaFinalDataSchema,
  hero_venta: heroVentaDataSchema,
  transformacion: transformacionDataSchema,
  incluye: incluyeDataSchema,
  modulos_programa: modulosProgramaDataSchema,
  bonus: bonusDataSchema,
  testimonios_venta: testimoniosVentaDataSchema,
  sobre_mi_venta: sobreMiVentaDataSchema,
  pricing: pricingDataSchema,
  garantia_venta: garantiaVentaDataSchema,
  faq_venta: faqVentaDataSchema,
  cta_final_venta: ctaFinalVentaDataSchema,
  heading: headingDataSchema,
  paragraph: paragraphDataSchema,
  button: buttonDataSchema,
  quote: quoteDataSchema,
  bullets: bulletsDataSchema,
}

// ─── Helpers de contexto ────────────────────────────────────────────────────

function buildAdn(parsed: LaunchContext): string {
  const lines: string[] = []
  if (parsed.proposito) lines.push(`PROPÓSITO: ${parsed.proposito}`)
  if (parsed.valores && parsed.valores.length) lines.push(`VALORES: ${parsed.valores.join(', ')}`)
  if (parsed.enemigo_comun) lines.push(`ENEMIGO COMÚN: ${parsed.enemigo_comun}`)
  if (parsed.factor_x) lines.push(`FACTOR X: ${parsed.factor_x}`)
  return lines.length ? `═══ ADN DE MARCA ═══\n${lines.join('\n')}` : ''
}

function buildEventBlock(parsed: LaunchContext): string {
  const formatLabel: Record<string, string> = {
    taller_live: 'Taller en directo', masterclass: 'Masterclass', reto: 'Reto',
    webinar: 'Webinar', workshop: 'Workshop', sesion_live: 'Sesión live',
  }
  const modulesBlock = parsed.event_modules?.length
    ? `\nMódulos del evento:\n${parsed.event_modules.map((m) => `Día ${m.day} — ${m.title}${m.description ? `: ${m.description}` : ''}`).join('\n')}`
    : ''
  const takeawaysBlock = parsed.event_takeaways?.length
    ? `\nTakeaways:\n${parsed.event_takeaways.map((t) => `- ${t}`).join('\n')}`
    : ''
  return `═══ EVENTO GRATUITO ═══
Nombre: ${parsed.event_name || '[por nombrar]'}
Formato: ${parsed.event_format ? formatLabel[parsed.event_format] : '—'}
Promesa: ${parsed.event_promise || '—'}
Duración: ${parsed.event_duration_days ?? 3} día(s)
${parsed.event_date ? `Fecha: ${parsed.event_date}` : ''}
${parsed.event_transformation ? `Transformación: ${parsed.event_transformation}` : ''}
${parsed.event_why_attend ? `Por qué venir: ${parsed.event_why_attend}` : ''}${modulesBlock}${takeawaysBlock}`
}

function buildVentaBlock(parsed: LaunchContext): string {
  const priceLines: string[] = []
  if (parsed.precio_final) priceLines.push(`Precio único: ${parsed.precio_final}€`)
  if (parsed.precio_mensual) priceLines.push(`Precio mensual: ${parsed.precio_mensual}€/mes`)
  if (parsed.precio_early_bird) priceLines.push(`Early bird: ${parsed.precio_early_bird}€`)
  if (parsed.cart_open_days) priceLines.push(`Días con carrito abierto: ${parsed.cart_open_days}`)
  return `═══ PRODUCTO/PROGRAMA ═══
Tipo: ${parsed.producto_tipo || '—'}
Nombre: ${parsed.producto_nombre || '—'}
Resultado prometido: ${parsed.resultado_prometido || '—'}
Para quién: ${parsed.para_quien || parsed.avatar_breve || '—'}
Qué incluye: ${parsed.que_incluye || '—'}
Duración: ${parsed.duracion_programa || '—'}
Periodicidad: ${parsed.periodicidad || '—'}
${priceLines.length ? `\n${priceLines.join('\n')}` : ''}`
}

function buildContextBlock(kind: 'captacion' | 'venta', parsed: LaunchContext): string {
  const adn = buildAdn(parsed)
  const main = kind === 'captacion' ? buildEventBlock(parsed) : buildVentaBlock(parsed)
  const ikigai = parsed.ikigai_summary ? `\nIkigai: ${parsed.ikigai_summary}` : ''
  return `═══ MARCA ═══
Marca/proyecto: ${parsed.nombre_proyecto}
Tono: ${parsed.tono ?? 'cercano_divertido'}

${main}

═══ AVATAR ═══
Para quién: ${parsed.para_quien || parsed.avatar_breve || '—'}

${adn}${ikigai}`
}

function strongDirective(global?: string | null, section?: string | null): { top: string; bottom: string } {
  const sectionTop = section?.trim()
    ? `╔═══════════════════════════════════════════════════════════════════╗
║  ⚡ INSTRUCCIÓN DEL USUARIO PARA ESTA REGENERACIÓN ⚡             ║
╚═══════════════════════════════════════════════════════════════════╝
"${section.trim()}"

ESTA INSTRUCCIÓN ES LEY. La metodología es PLANTILLA; la instrucción del
usuario manda. Aplícala de forma EVIDENTE en cada palabra.

`
    : ''
  const globalTop = global?.trim()
    ? `╔═══════════════════════════════════════════════════════════════════╗
║  📌 DIRECTIVAS GLOBALES                                            ║
╚═══════════════════════════════════════════════════════════════════╝
"${global.trim()}"

`
    : ''
  const bottom = section?.trim()
    ? `\n\n⚡ RECORDATORIO FINAL: "${section.trim()}". Esta instrucción debe verse REFLEJADA en el output.`
    : global?.trim()
      ? `\n\n⚡ RECORDATORIO FINAL: aplica las directivas globales "${global.trim()}" en TODO el output.`
      : ''
  return { top: `${sectionTop}${globalTop}`, bottom }
}

// ─── Generación inicial: itera la receta y genera data por bloque ──────────

export async function generateLandingBlocks(
  kind: 'captacion' | 'venta',
  ctx: LaunchContext,
  globalDirective?: string | null
): Promise<Block[]> {
  const parsed = launchContextSchema.parse(ctx)
  const recipe = kind === 'captacion' ? CAPTACION_RECIPE : VENTA_RECIPE
  const systemRole = kind === 'captacion' ? SYSTEM_CAPTACION : SYSTEM_VENTA
  const pdfs = kind === 'captacion' ? PDFS_CAPTACION : PDFS_VENTA
  const contextBlock = buildContextBlock(kind, parsed)
  const dir = strongDirective(globalDirective, null)

  // Generamos en paralelo con caching de Anthropic (system + PDFs cacheados)
  const blocks = await Promise.all(
    recipe.map(async (type) => {
      const schema = DATA_SCHEMA[type]
      if (!schema) return null
      const meta = BLOCK_REGISTRY[type]
      const userPrompt = `${dir.top}Genera el data para el bloque "${type}" (${meta.label}) de la landing de ${kind}.

${contextBlock}

⚠️ Devuelve SOLO el data del bloque "${type}" siguiendo su schema. No escribas nada fuera del schema.${dir.bottom}`
      try {
        const data = await generateObjectWithMetodologia({
          pdfs: [...pdfs],
          systemRole,
          userPrompt,
          schema: schema as never,
        })
        return newBlock(type, { data: data as never })
      } catch (e) {
        console.error(`[generateLandingBlocks:${type}]`, e)
        return null
      }
    })
  )
  return blocks.filter((b): b is Block => b !== null)
}

// ─── Regeneración por bloque ────────────────────────────────────────────────

export async function regenerateBlock(
  block: Block,
  ctx: LaunchContext,
  globalDirective?: string | null,
  sectionDirective?: string | null,
  kindHint?: 'captacion' | 'venta'
): Promise<Block> {
  const parsed = launchContextSchema.parse(ctx)
  const meta = BLOCK_REGISTRY[block.type]
  const schema = DATA_SCHEMA[block.type]
  if (!schema) throw new Error(`No hay schema IA para ${block.type}`)

  // El kind se infiere si no se pasa
  const inferredKind: 'captacion' | 'venta' =
    kindHint ?? (meta.kind === 'venta' ? 'venta' : 'captacion')

  const systemRole = inferredKind === 'captacion' ? SYSTEM_CAPTACION : SYSTEM_VENTA
  const pdfs = inferredKind === 'captacion' ? PDFS_CAPTACION : PDFS_VENTA
  const contextBlock = buildContextBlock(inferredKind, parsed)
  const dir = strongDirective(globalDirective, sectionDirective)

  const currentDataDump = JSON.stringify(block.data, null, 2)

  const userPrompt = `${dir.top}Regenera el bloque "${block.type}" (${meta.label}) de la landing de ${inferredKind}.

${contextBlock}

═══ DATA ACTUAL DEL BLOQUE (referencia) ═══
\`\`\`json
${currentDataDump}
\`\`\`

⚠️ Devuelve SOLO el data del bloque "${block.type}" siguiendo su schema. Mantén la estructura, mejora el copy según las directivas.${dir.bottom}`

  const data = await generateObjectWithMetodologia({
    pdfs: [...pdfs],
    systemRole,
    userPrompt,
    schema: schema as never,
  })

  return { ...block, data: data as DataOf<typeof block.type> } as Block
}

export const blocksContractSchema = z.array(blockSchema)
