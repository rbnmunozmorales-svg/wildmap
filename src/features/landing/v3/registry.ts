// Registro V3: librería de elementos (Elementos) + bloques metodológicos
// (Bloques). Estructura idéntica al panel de Systeme.

import { uid, type Element, type ElementType, type MethodBlockNode } from './schema'
import { newBlock, BLOCK_REGISTRY as V2_BLOCK_REGISTRY } from '../v2/blockRegistry'
import type { BlockType as V2BlockType } from '../v2/schema'

// ─── Categorías de la librería de Elementos ─────────────────────────────────

export type ElementCategory = 'texto' | 'multimedia' | 'estructura' | 'formulario' | 'otro'

export interface ElementMeta {
  type: ElementType
  label: string
  icon: string
  category: ElementCategory
  defaults: () => Element
}

const ELEMENT_DEFAULTS: Record<ElementType, () => Element['data']> = {
  heading: () => ({ level: 'h2', text: 'Tu titular' }),
  paragraph: () => ({ text: 'Escribe aquí tu texto. Puedes hacer doble click para editar inline.' }),
  image: () => ({ url: '', alt: '' }),
  button: () => ({ label: 'Quiero esto', url: '#', style: 'primary' }),
  form: () => ({ cta_text: 'Reservar mi plaza', microcopy: '100% gratuito · sin tarjeta · sin compromiso' }),
  video: () => ({ url: '' }),
  quote: () => ({ quote: 'Una frase potente que mueva al lector.', author: '' }),
  bullets: () => ({ title: '', items: ['Primer punto', 'Segundo punto', 'Tercer punto'] }),
  spacer: () => ({ size: 'md' }),
  divider: () => ({}),
  countdown: () => ({ label: 'Quedan', target_iso: '' }),
  html: () => ({ html: '<!-- HTML personalizado -->' }),
  icon: () => ({ name: '✦' }),
}

function makeElement<T extends ElementType>(type: T): Element {
  const data = ELEMENT_DEFAULTS[type]()
  return { id: uid('el'), type, data, style: {} } as Element
}

export const ELEMENT_REGISTRY: Record<ElementType, ElementMeta> = {
  heading:   { type: 'heading',   label: 'Titular',         icon: 'H',  category: 'texto',       defaults: () => makeElement('heading') },
  paragraph: { type: 'paragraph', label: 'Texto',           icon: '¶',  category: 'texto',       defaults: () => makeElement('paragraph') },
  bullets:   { type: 'bullets',   label: 'Lista de viñetas',icon: '≡',  category: 'texto',       defaults: () => makeElement('bullets') },
  quote:     { type: 'quote',     label: 'Cita',            icon: '"',  category: 'texto',       defaults: () => makeElement('quote') },
  image:     { type: 'image',     label: 'Imagen',          icon: '⬚',  category: 'multimedia',  defaults: () => makeElement('image') },
  video:     { type: 'video',     label: 'Vídeo',           icon: '▶',  category: 'multimedia',  defaults: () => makeElement('video') },
  spacer:    { type: 'spacer',    label: 'Espaciador',      icon: '↕',  category: 'estructura',  defaults: () => makeElement('spacer') },
  divider:   { type: 'divider',   label: 'Línea horizontal',icon: '—',  category: 'estructura',  defaults: () => makeElement('divider') },
  icon:      { type: 'icon',      label: 'Icono',           icon: '✦',  category: 'estructura',  defaults: () => makeElement('icon') },
  form:      { type: 'form',      label: 'Formulario',      icon: '✎',  category: 'formulario',  defaults: () => makeElement('form') },
  button:    { type: 'button',    label: 'Botón',           icon: '◉',  category: 'formulario',  defaults: () => makeElement('button') },
  countdown: { type: 'countdown', label: 'Cuenta regresiva',icon: '⏱',  category: 'otro',        defaults: () => makeElement('countdown') },
  html:      { type: 'html',      label: 'Código HTML',     icon: '</>',category: 'otro',        defaults: () => makeElement('html') },
}

export const ELEMENT_CATEGORIES: Array<{ key: ElementCategory; label: string }> = [
  { key: 'texto',      label: 'Texto' },
  { key: 'multimedia', label: 'Multimedia' },
  { key: 'estructura', label: 'Estructura' },
  { key: 'formulario', label: 'Formulario' },
  { key: 'otro',       label: 'Otro' },
]

// ─── MethodBlocks: usa el registry de V2 + envuelve en MethodBlockNode ──────

export function newMethodNode(type: V2BlockType): MethodBlockNode {
  const block = newBlock(type)
  return { id: uid('mb'), type: 'method_block', block }
}

export function methodLabel(type: V2BlockType): string {
  return V2_BLOCK_REGISTRY[type].label
}

export function methodIcon(type: V2BlockType): string {
  return V2_BLOCK_REGISTRY[type].icon
}

export { V2_BLOCK_REGISTRY }

// ─── Constructores de Section/Row/Column ────────────────────────────────────

import type { Section, Row, Column } from './schema'

export function newColumn(width: number = 12): Column {
  return { id: uid('col'), type: 'column', style: { width }, elements: [] }
}

export function newRow(columns: number = 1): Row {
  const widths = columns === 1 ? [12] : columns === 2 ? [6, 6] : columns === 3 ? [4, 4, 4] : [3, 3, 3, 3]
  return { id: uid('row'), type: 'row', style: { gap: '24', vertical_align: 'start' }, columns: widths.map((w) => newColumn(w)) }
}

export function newSection(opts?: { columns?: number; theme?: Section['style'] extends { theme?: infer T } ? T : never }): Section {
  return {
    id: uid('sec'),
    type: 'section',
    style: { padding_y: '80', padding_x: '24', bg_kind: 'theme', theme: (opts?.theme as never) ?? 'cream', full_width: false, min_height: 'auto' },
    rows: [newRow(opts?.columns ?? 1)],
  }
}
