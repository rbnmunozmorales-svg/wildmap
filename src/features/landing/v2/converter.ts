// Convierte el modelo viejo (11 columnas fijas) al nuevo (Block[]).
// Se usa al cargar una landing por primera vez en V2 si blocks_v2 está vacío.

import type { Block } from './schema'
import { newBlock } from './blockRegistry'

interface OldCaptacionData {
  hero?: unknown
  casos_exito?: unknown
  cta_intermedio?: unknown
  pregunta_transicion?: unknown
  problema?: unknown
  solucion?: unknown
  que_aprenderas?: unknown
  sobre_mi?: unknown
  garantia?: unknown
  faq?: unknown
  cta_final?: unknown
}

interface OldVentaData {
  hero_venta?: unknown
  transformacion?: unknown
  incluye?: unknown
  modulos_programa?: unknown
  bonus?: unknown
  testimonios_venta?: unknown
  sobre_mi_venta?: unknown
  pricing?: unknown
  garantia_venta?: unknown
  faq_venta?: unknown
  cta_final_venta?: unknown
}

function nonEmpty(v: unknown): boolean {
  if (v == null) return false
  if (typeof v === 'object') return Object.keys(v as object).length > 0
  if (Array.isArray(v)) return (v as unknown[]).length > 0
  return Boolean(v)
}

function asArr<T>(v: unknown): T[] {
  return Array.isArray(v) ? (v as T[]) : []
}

function asObj<T extends Record<string, unknown>>(v: unknown): Partial<T> {
  if (!v || typeof v !== 'object') return {}
  return v as Partial<T>
}

/** Contexto extra del launch (campos que NO están en el JSON viejo de
 * landings y que queremos sembrar al convertir, p.ej. la foto del creador
 * subida en el onboarding compartido). */
export interface ConvertContext {
  /** URL de la foto del creador para el bloque "Quien guía el evento". */
  creatorPhotoCloseUrl?: string | null
}

export function convertCaptacionToBlocks(
  old: OldCaptacionData,
  ctx: ConvertContext = {}
): Block[] {
  const blocks: Block[] = []

  if (nonEmpty(old.hero)) {
    const h = asObj<{ fecha_evento_label?: string; headline?: string; subtitulo?: string; cta_texto?: string }>(old.hero)
    blocks.push(
      newBlock('hero_captacion', {
        data: {
          fecha_evento_label: h.fecha_evento_label ?? '',
          headline: h.headline ?? '',
          subtitulo: h.subtitulo ?? '',
          cta_texto: h.cta_texto ?? 'Reservar mi plaza',
        },
      } as Partial<Block>)
    )
  }

  const casos = asArr<{ nombre: string; cifra: string; cita: string }>(old.casos_exito)
  if (casos.length > 0) {
    blocks.push(
      newBlock('casos_exito', {
        data: {
          overline: 'Antes que tú lo lograron',
          titulo: 'La transformación es real',
          items: casos,
        },
      } as Partial<Block>)
    )
  }

  if (nonEmpty(old.cta_intermedio)) {
    const c = asObj<{ headline_corto?: string; subcopy?: string; cta_texto?: string; countdown_label?: string }>(old.cta_intermedio)
    blocks.push(
      newBlock('cta_intermedio', {
        data: {
          overline: 'Ahora es el momento',
          headline_corto: c.headline_corto ?? '',
          subcopy: c.subcopy ?? '',
          cta_texto: c.cta_texto ?? 'Reservar mi plaza',
          countdown_label: c.countdown_label ?? 'Quedan',
        },
      } as Partial<Block>)
    )
  }

  if (nonEmpty(old.pregunta_transicion)) {
    const p = asObj<{ overline?: string; pregunta?: string; meta?: string }>(old.pregunta_transicion)
    blocks.push(
      newBlock('pregunta_transicion', {
        data: { overline: p.overline ?? '', pregunta: p.pregunta ?? '', meta: p.meta ?? '' },
      } as Partial<Block>)
    )
  }

  if (nonEmpty(old.problema)) {
    const p = asObj<{ titulo?: string; parrafos?: string[] }>(old.problema)
    blocks.push(
      newBlock('problema', {
        data: { overline: 'El punto en el que estás', titulo: p.titulo ?? '', parrafos: p.parrafos ?? [] },
      } as Partial<Block>)
    )
  }

  if (nonEmpty(old.solucion)) {
    const s = asObj<{ titulo?: string; intro?: string; pilares?: Array<{ numero: string; nombre: string; descripcion: string }> }>(old.solucion)
    blocks.push(
      newBlock('solucion', {
        data: {
          overline: 'Lo que verás en el evento',
          titulo: s.titulo ?? '',
          intro: s.intro ?? '',
          pilares: s.pilares ?? [],
        },
      } as Partial<Block>)
    )
  }

  if (nonEmpty(old.que_aprenderas)) {
    const q = asObj<{ overline?: string; items?: string[] }>(old.que_aprenderas)
    blocks.push(
      newBlock('que_aprenderas', {
        data: { overline: q.overline ?? 'En este evento aprenderás', items: q.items ?? [] },
      } as Partial<Block>)
    )
  }

  if (nonEmpty(old.sobre_mi)) {
    const s = asObj<{
      nombre?: string
      credenciales?: string
      bio?: string
      foto_url?: string | null
    }>(old.sobre_mi)
    blocks.push(
      newBlock('sobre_mi', {
        data: {
          overline: 'Quien guía el evento',
          nombre: s.nombre ?? '',
          credenciales: s.credenciales ?? '',
          bio: s.bio ?? '',
          // Prioridad: foto explícita guardada en el bloque > foto del onboarding
          foto_url: s.foto_url ?? ctx.creatorPhotoCloseUrl ?? null,
        },
      } as Partial<Block>)
    )
  }

  if (nonEmpty(old.garantia)) {
    const g = asObj<{ titulo?: string; texto?: string }>(old.garantia)
    blocks.push(
      newBlock('garantia', {
        data: {
          badge: '🛡 100% gratuito',
          titulo: g.titulo ?? '',
          texto: g.texto ?? '',
          cta_texto: 'Reservar mi plaza',
        },
      } as Partial<Block>)
    )
  }

  const faqs = asArr<{ pregunta: string; respuesta: string }>(old.faq)
  if (faqs.length > 0) {
    blocks.push(
      newBlock('faq', {
        data: {
          overline: 'Preguntas frecuentes',
          titulo: 'Lo que te preguntas antes de apuntarte',
          items: faqs,
        },
      } as Partial<Block>)
    )
  }

  if (nonEmpty(old.cta_final)) {
    const c = asObj<{ titulo?: string; microcopy?: string; cta_texto?: string }>(old.cta_final)
    blocks.push(
      newBlock('cta_final', {
        data: {
          overline: 'Última llamada',
          titulo: c.titulo ?? '',
          microcopy: c.microcopy ?? '',
          cta_texto: c.cta_texto ?? 'Reservar mi plaza',
        },
      } as Partial<Block>)
    )
  }

  return blocks
}

export function convertVentaToBlocks(old: OldVentaData): Block[] {
  const blocks: Block[] = []

  if (nonEmpty(old.hero_venta)) {
    const h = asObj<{ overline?: string; headline?: string; subhead?: string; precio_destacado?: string; cta_text?: string; urgency_label?: string }>(old.hero_venta)
    blocks.push(
      newBlock('hero_venta', {
        data: {
          overline: h.overline ?? '',
          headline: h.headline ?? '',
          subhead: h.subhead ?? '',
          precio_destacado: h.precio_destacado ?? '',
          cta_text: h.cta_text ?? 'Quiero entrar al programa',
          urgency_label: h.urgency_label ?? '',
        },
      } as Partial<Block>)
    )
  }

  if (nonEmpty(old.transformacion)) {
    const t = asObj<{ overline?: string; antes?: string[]; despues?: string[] }>(old.transformacion)
    blocks.push(
      newBlock('transformacion', {
        data: { overline: t.overline ?? '', antes: t.antes ?? [], despues: t.despues ?? [] },
      } as Partial<Block>)
    )
  }

  if (nonEmpty(old.incluye)) {
    const i = asObj<{ titulo?: string; items?: Array<{ nombre: string; descripcion: string }> }>(old.incluye)
    blocks.push(newBlock('incluye', { data: { titulo: i.titulo ?? '', items: i.items ?? [] } } as Partial<Block>))
  }

  if (nonEmpty(old.modulos_programa)) {
    const m = asObj<{ titulo?: string; modulos?: Array<{ numero: string; nombre: string; descripcion: string; sesiones: string[] }> }>(old.modulos_programa)
    blocks.push(newBlock('modulos_programa', { data: { titulo: m.titulo ?? '', modulos: m.modulos ?? [] } } as Partial<Block>))
  }

  if (nonEmpty(old.bonus)) {
    const b = asObj<{ titulo?: string; items?: Array<{ nombre: string; descripcion: string; valor_estimado: string }> }>(old.bonus)
    blocks.push(newBlock('bonus', { data: { titulo: b.titulo ?? '', items: b.items ?? [] } } as Partial<Block>))
  }

  const testimonios = asArr<{ nombre: string; cifra: string; rol: string; cita: string }>(old.testimonios_venta)
  if (testimonios.length > 0) {
    blocks.push(
      newBlock('testimonios_venta', {
        data: {
          overline: 'Casos reales del programa',
          titulo: 'Resultados que se pueden medir',
          items: testimonios,
        },
      } as Partial<Block>)
    )
  }

  if (nonEmpty(old.sobre_mi_venta)) {
    const s = asObj<{ nombre?: string; credenciales?: string; bio?: string }>(old.sobre_mi_venta)
    blocks.push(
      newBlock('sobre_mi_venta', {
        data: {
          overline: 'Tu guía en este programa',
          nombre: s.nombre ?? '',
          credenciales: s.credenciales ?? '',
          bio: s.bio ?? '',
        },
      } as Partial<Block>)
    )
  }

  if (nonEmpty(old.pricing)) {
    const p = asObj<{
      overline?: string; titulo?: string; precio_principal?: string; precio_compare?: string; unidad?: string;
      highlights?: string[]; early_bird?: string; cta_text?: string; payment_options?: string[]
    }>(old.pricing)
    blocks.push(
      newBlock('pricing', {
        data: {
          overline: p.overline ?? '',
          titulo: p.titulo ?? '',
          precio_principal: p.precio_principal ?? '',
          precio_compare: p.precio_compare ?? '',
          unidad: p.unidad ?? '',
          highlights: p.highlights ?? [],
          early_bird: p.early_bird ?? '',
          cta_text: p.cta_text ?? 'Quiero mi plaza',
          payment_options: p.payment_options ?? [],
        },
      } as Partial<Block>)
    )
  }

  if (nonEmpty(old.garantia_venta)) {
    const g = asObj<{ titulo?: string; texto?: string }>(old.garantia_venta)
    blocks.push(newBlock('garantia_venta', { data: { badge: '🛡 Garantía', titulo: g.titulo ?? '', texto: g.texto ?? '' } } as Partial<Block>))
  }

  const faqs = asArr<{ pregunta: string; respuesta: string }>(old.faq_venta)
  if (faqs.length > 0) {
    blocks.push(
      newBlock('faq_venta', {
        data: {
          overline: 'Preguntas frecuentes',
          titulo: 'Lo que te preguntas antes de comprar',
          items: faqs,
        },
      } as Partial<Block>)
    )
  }

  if (nonEmpty(old.cta_final_venta)) {
    const c = asObj<{ titulo?: string; microcopy?: string; cta_text?: string }>(old.cta_final_venta)
    blocks.push(
      newBlock('cta_final_venta', {
        data: {
          overline: 'Última llamada',
          titulo: c.titulo ?? '',
          microcopy: c.microcopy ?? '',
          cta_text: c.cta_text ?? 'Entrar al programa ahora',
        },
      } as Partial<Block>)
    )
  }

  return blocks
}
