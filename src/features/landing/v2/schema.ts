// Emprendimiento Salvaje — Editor V2 · Schema de bloques
// Discriminated union sobre `type`. Cada bloque tiene id + hidden + data.
// data depende del type. Los bloques metodológicos guardan el copy
// estructurado (igual que las viejas secciones fijas); los freeform guardan
// solo lo necesario para renderizar.

import { z } from 'zod'

// ─── Schemas de DATA por tipo ───────────────────────────────────────────────

// === FREEFORM ===

export const headingDataSchema = z.object({
  level: z.enum(['h1', 'h2', 'h3']),
  text: z.string(),
  align: z.enum(['left', 'center']).default('left'),
})

export const paragraphDataSchema = z.object({
  text: z.string(),
  align: z.enum(['left', 'center']).default('left'),
})

export const imageDataSchema = z.object({
  url: z.string(),
  alt: z.string(),
  caption: z.string().optional().default(''),
})

export const buttonDataSchema = z.object({
  label: z.string(),
  url: z.string().optional().default('#'),
  style: z.enum(['primary', 'ghost']).default('primary'),
  align: z.enum(['left', 'center']).default('center'),
})

export const formDataSchema = z.object({
  cta_text: z.string(),
  microcopy: z.string().default('100% gratuito · sin tarjeta · sin compromiso'),
})

export const videoDataSchema = z.object({
  url: z.string(),
  caption: z.string().optional().default(''),
})

export const quoteDataSchema = z.object({
  quote: z.string(),
  author: z.string().optional().default(''),
})

export const bulletsDataSchema = z.object({
  title: z.string().optional().default(''),
  items: z.array(z.string()),
})

export const spacerDataSchema = z.object({
  size: z.enum(['sm', 'md', 'lg', 'xl']).default('md'),
})

export const dividerDataSchema = z.object({})

export const countdownDataSchema = z.object({
  label: z.string().default('Quedan'),
  target_iso: z.string().optional().default(''),
})

// === CAPTACIÓN (metodológicos) ===

export const heroCaptacionDataSchema = z.object({
  fecha_evento_label: z.string(),
  headline: z.string(),
  subtitulo: z.string(),
  cta_texto: z.string(),
  /** Imagen contextual del creador (image-to-image) — keynote en escenario. */
  imagen_url: z.string().nullable().optional(),
})

export const casosExitoDataSchema = z.object({
  overline: z.string().default('Antes que tú lo lograron'),
  titulo: z.string().default('La transformación es real'),
  items: z.array(
    z.object({
      nombre: z.string(),
      cifra: z.string(),
      cita: z.string(),
    })
  ),
})

export const ctaIntermedioDataSchema = z.object({
  overline: z.string().default('Ahora es el momento'),
  headline_corto: z.string(),
  subcopy: z.string(),
  cta_texto: z.string(),
  countdown_label: z.string().default('Quedan'),
  /** Imagen contextual del creador (image-to-image) — enseñando con energía. */
  imagen_url: z.string().nullable().optional(),
})

export const preguntaTransicionDataSchema = z.object({
  overline: z.string(),
  pregunta: z.string(),
  meta: z.string().optional().default(''),
})

export const problemaDataSchema = z.object({
  overline: z.string().default('El punto en el que estás'),
  titulo: z.string(),
  parrafos: z.array(z.string()),
})

export const solucionDataSchema = z.object({
  overline: z.string().default('Lo que verás en el evento'),
  titulo: z.string(),
  intro: z.string().optional().default(''),
  pilares: z.array(
    z.object({
      numero: z.string(),
      nombre: z.string(),
      descripcion: z.string(),
    })
  ),
})

export const queAprenderasDataSchema = z.object({
  overline: z.string(),
  items: z.array(z.string()),
})

export const sobreMiDataSchema = z.object({
  overline: z.string().default('Quien guía el evento'),
  nombre: z.string(),
  credenciales: z.string(),
  bio: z.string(),
  /** URL de la foto del creador (primer plano). Sembrada desde el onboarding. */
  foto_url: z.string().nullable().optional(),
})

export const garantiaDataSchema = z.object({
  badge: z.string().default('🛡 100% gratuito'),
  titulo: z.string(),
  texto: z.string(),
  cta_texto: z.string().default('Reservar mi plaza'),
})

export const faqDataSchema = z.object({
  overline: z.string().default('Preguntas frecuentes'),
  titulo: z.string().default('Lo que te preguntas antes de apuntarte'),
  items: z.array(
    z.object({
      pregunta: z.string(),
      respuesta: z.string(),
    })
  ),
})

export const ctaFinalDataSchema = z.object({
  overline: z.string().default('Última llamada'),
  titulo: z.string(),
  microcopy: z.string(),
  cta_texto: z.string(),
})

// === VENTA (metodológicos) ===

export const heroVentaDataSchema = z.object({
  overline: z.string(),
  headline: z.string(),
  subhead: z.string(),
  precio_destacado: z.string(),
  cta_text: z.string(),
  urgency_label: z.string(),
})

export const transformacionDataSchema = z.object({
  overline: z.string().default('Tu situación hoy vs después del programa'),
  antes: z.array(z.string()),
  despues: z.array(z.string()),
})

export const incluyeDataSchema = z.object({
  titulo: z.string(),
  items: z.array(
    z.object({
      nombre: z.string(),
      descripcion: z.string(),
    })
  ),
})

export const modulosProgramaDataSchema = z.object({
  titulo: z.string(),
  modulos: z.array(
    z.object({
      numero: z.string(),
      nombre: z.string(),
      descripcion: z.string(),
      sesiones: z.array(z.string()),
    })
  ),
})

export const bonusDataSchema = z.object({
  titulo: z.string(),
  items: z.array(
    z.object({
      nombre: z.string(),
      descripcion: z.string(),
      valor_estimado: z.string(),
    })
  ),
})

export const testimoniosVentaDataSchema = z.object({
  overline: z.string().default('Casos reales del programa'),
  titulo: z.string().default('Resultados que se pueden medir'),
  items: z.array(
    z.object({
      nombre: z.string(),
      cifra: z.string(),
      rol: z.string(),
      cita: z.string(),
    })
  ),
})

export const sobreMiVentaDataSchema = z.object({
  overline: z.string().default('Tu guía en este programa'),
  nombre: z.string(),
  credenciales: z.string(),
  bio: z.string(),
})

export const pricingDataSchema = z.object({
  overline: z.string(),
  titulo: z.string(),
  precio_principal: z.string(),
  precio_compare: z.string().optional().default(''),
  unidad: z.string(),
  highlights: z.array(z.string()),
  early_bird: z.string().optional().default(''),
  cta_text: z.string(),
  payment_options: z.array(z.string()),
})

export const garantiaVentaDataSchema = z.object({
  badge: z.string().default('🛡 Garantía'),
  titulo: z.string(),
  texto: z.string(),
})

export const faqVentaDataSchema = z.object({
  overline: z.string().default('Preguntas frecuentes'),
  titulo: z.string().default('Lo que te preguntas antes de comprar'),
  items: z.array(
    z.object({
      pregunta: z.string(),
      respuesta: z.string(),
    })
  ),
})

export const ctaFinalVentaDataSchema = z.object({
  overline: z.string().default('Última llamada'),
  titulo: z.string(),
  microcopy: z.string(),
  cta_text: z.string(),
})

// ─── Discriminated union ───────────────────────────────────────────────────

export const blockSchema = z.discriminatedUnion('type', [
  // Freeform
  z.object({ id: z.string(), type: z.literal('heading'), hidden: z.boolean(), data: headingDataSchema }),
  z.object({ id: z.string(), type: z.literal('paragraph'), hidden: z.boolean(), data: paragraphDataSchema }),
  z.object({ id: z.string(), type: z.literal('image'), hidden: z.boolean(), data: imageDataSchema }),
  z.object({ id: z.string(), type: z.literal('button'), hidden: z.boolean(), data: buttonDataSchema }),
  z.object({ id: z.string(), type: z.literal('form'), hidden: z.boolean(), data: formDataSchema }),
  z.object({ id: z.string(), type: z.literal('video'), hidden: z.boolean(), data: videoDataSchema }),
  z.object({ id: z.string(), type: z.literal('quote'), hidden: z.boolean(), data: quoteDataSchema }),
  z.object({ id: z.string(), type: z.literal('bullets'), hidden: z.boolean(), data: bulletsDataSchema }),
  z.object({ id: z.string(), type: z.literal('spacer'), hidden: z.boolean(), data: spacerDataSchema }),
  z.object({ id: z.string(), type: z.literal('divider'), hidden: z.boolean(), data: dividerDataSchema }),
  z.object({ id: z.string(), type: z.literal('countdown'), hidden: z.boolean(), data: countdownDataSchema }),
  // Captación
  z.object({ id: z.string(), type: z.literal('hero_captacion'), hidden: z.boolean(), data: heroCaptacionDataSchema }),
  z.object({ id: z.string(), type: z.literal('casos_exito'), hidden: z.boolean(), data: casosExitoDataSchema }),
  z.object({ id: z.string(), type: z.literal('cta_intermedio'), hidden: z.boolean(), data: ctaIntermedioDataSchema }),
  z.object({ id: z.string(), type: z.literal('pregunta_transicion'), hidden: z.boolean(), data: preguntaTransicionDataSchema }),
  z.object({ id: z.string(), type: z.literal('problema'), hidden: z.boolean(), data: problemaDataSchema }),
  z.object({ id: z.string(), type: z.literal('solucion'), hidden: z.boolean(), data: solucionDataSchema }),
  z.object({ id: z.string(), type: z.literal('que_aprenderas'), hidden: z.boolean(), data: queAprenderasDataSchema }),
  z.object({ id: z.string(), type: z.literal('sobre_mi'), hidden: z.boolean(), data: sobreMiDataSchema }),
  z.object({ id: z.string(), type: z.literal('garantia'), hidden: z.boolean(), data: garantiaDataSchema }),
  z.object({ id: z.string(), type: z.literal('faq'), hidden: z.boolean(), data: faqDataSchema }),
  z.object({ id: z.string(), type: z.literal('cta_final'), hidden: z.boolean(), data: ctaFinalDataSchema }),
  // Venta
  z.object({ id: z.string(), type: z.literal('hero_venta'), hidden: z.boolean(), data: heroVentaDataSchema }),
  z.object({ id: z.string(), type: z.literal('transformacion'), hidden: z.boolean(), data: transformacionDataSchema }),
  z.object({ id: z.string(), type: z.literal('incluye'), hidden: z.boolean(), data: incluyeDataSchema }),
  z.object({ id: z.string(), type: z.literal('modulos_programa'), hidden: z.boolean(), data: modulosProgramaDataSchema }),
  z.object({ id: z.string(), type: z.literal('bonus'), hidden: z.boolean(), data: bonusDataSchema }),
  z.object({ id: z.string(), type: z.literal('testimonios_venta'), hidden: z.boolean(), data: testimoniosVentaDataSchema }),
  z.object({ id: z.string(), type: z.literal('sobre_mi_venta'), hidden: z.boolean(), data: sobreMiVentaDataSchema }),
  z.object({ id: z.string(), type: z.literal('pricing'), hidden: z.boolean(), data: pricingDataSchema }),
  z.object({ id: z.string(), type: z.literal('garantia_venta'), hidden: z.boolean(), data: garantiaVentaDataSchema }),
  z.object({ id: z.string(), type: z.literal('faq_venta'), hidden: z.boolean(), data: faqVentaDataSchema }),
  z.object({ id: z.string(), type: z.literal('cta_final_venta'), hidden: z.boolean(), data: ctaFinalVentaDataSchema }),
])

export type Block = z.infer<typeof blockSchema>
export type BlockType = Block['type']

// Type narrowing helpers
export type BlockOf<T extends BlockType> = Extract<Block, { type: T }>
export type DataOf<T extends BlockType> = BlockOf<T>['data']

export const blocksArraySchema = z.array(blockSchema)
