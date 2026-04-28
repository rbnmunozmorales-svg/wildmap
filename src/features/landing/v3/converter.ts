// Convierte una página V2 (Block[]) al modelo V3 (PageNode[]).
// Estrategia:
//   - MethodBlocks (hero_captacion, pricing, faq, …) → MethodBlockNode al top-level.
//   - Freeform blocks (heading, paragraph, image, button, video, quote, bullets,
//     spacer, divider, countdown) → se envuelven en una Section con una Row de
//     1 columna que contiene el Element correspondiente.

import type { Block as V2Block } from '../v2/schema'
import { uid, type Page, type PageNode, type Element } from './schema'
import { newRow, newColumn } from './registry'

// Tipos atómicos de v2 que se mapean 1:1 a Element en v3
const FREEFORM_TYPES = new Set([
  'heading', 'paragraph', 'image', 'button', 'form', 'video', 'quote',
  'bullets', 'spacer', 'divider', 'countdown',
])

function freeformBlockToElement(b: V2Block): Element | null {
  if (!FREEFORM_TYPES.has(b.type)) return null
  // Los datos de V2 ya son compatibles con Element data en v3 (mismo shape).
  return { id: uid('el'), type: b.type, data: b.data as never, style: {} } as Element
}

function wrapInSection(el: Element): PageNode {
  return {
    id: uid('sec'),
    type: 'section',
    style: { padding_y: '40', padding_x: '24', bg_kind: 'theme', theme: 'cream', full_width: false, min_height: 'auto' },
    rows: [{
      ...newRow(1),
      columns: [{ ...newColumn(12), elements: [el] }],
    }],
  }
}

export function convertV2ToV3(blocks: V2Block[]): Page {
  const out: PageNode[] = []
  for (const b of blocks) {
    const el = freeformBlockToElement(b)
    if (el) {
      out.push(wrapInSection(el))
    } else {
      // Es un bloque metodológico: lo dejamos como MethodBlockNode al top-level.
      out.push({ id: uid('mb'), type: 'method_block', block: b })
    }
  }
  return out
}
