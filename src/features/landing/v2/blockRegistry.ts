// Registro central de tipos de bloque.
// Para cada type: etiqueta, icon, categoría, datos por defecto, regenerable
// con IA, y "kind" (captacion-only, venta-only, ambos).

import type { Block, BlockType, DataOf } from './schema'

export type BlockCategory = 'estructura' | 'captacion' | 'venta' | 'conversion' | 'media'
export type BlockKind = 'captacion' | 'venta' | 'shared'

export interface BlockMeta {
  type: BlockType
  label: string
  icon: string
  category: BlockCategory
  kind: BlockKind
  /** Si la IA puede regenerarlo individualmente */
  aiRegenerable: boolean
  /** Si la IA puede crearlo a partir de prompt corto del usuario */
  aiCreatable: boolean
  defaults: () => DataOf<BlockType>
}

function uid(): string {
  return `b_${Math.random().toString(36).slice(2, 10)}`
}

export function newBlockId(): string {
  return uid()
}

// ─── Defaults por tipo ──────────────────────────────────────────────────────

const defaults: Record<BlockType, () => DataOf<BlockType>> = {
  // Freeform
  heading: () => ({ level: 'h2', text: 'Tu titular aquí', align: 'left' }),
  paragraph: () => ({ text: 'Escribe aquí tu texto.', align: 'left' }),
  image: () => ({ url: '', alt: '', caption: '' }),
  button: () => ({ label: 'Quiero esto', url: '#', style: 'primary', align: 'center' }),
  form: () => ({ cta_text: 'Reservar mi plaza', microcopy: '100% gratuito · sin tarjeta · sin compromiso' }),
  video: () => ({ url: '', caption: '' }),
  quote: () => ({ quote: 'Una frase potente que mueva al lector.', author: '' }),
  bullets: () => ({ title: '', items: ['Primer punto', 'Segundo punto', 'Tercer punto'] }),
  spacer: () => ({ size: 'md' }),
  divider: () => ({}),
  countdown: () => ({ label: 'Quedan', target_iso: '' }),

  // Captación
  hero_captacion: () => ({
    fecha_evento_label: 'Taller Online Gratuito',
    headline: 'El titular que captura tu plaza',
    subtitulo: 'Anti-objeción en una línea',
    cta_texto: 'Reservar mi plaza',
  }),
  casos_exito: () => ({
    overline: 'Antes que tú lo lograron',
    titulo: 'La transformación es real',
    items: [
      { nombre: '[Nombre]', cifra: '+10k€', cita: 'Testimonio breve con cifras.' },
      { nombre: '[Nombre]', cifra: '+5k€', cita: 'Testimonio breve con cifras.' },
      { nombre: '[Nombre]', cifra: '+15k€', cita: 'Testimonio breve con cifras.' },
    ],
  }),
  cta_intermedio: () => ({
    overline: 'Ahora es el momento',
    headline_corto: 'Activa tu plaza antes de que se cierre',
    subcopy: 'Quedan plazas limitadas para el directo',
    cta_texto: 'Reservar mi plaza',
    countdown_label: 'Quedan',
  }),
  pregunta_transicion: () => ({
    overline: 'La pregunta que no te haces',
    pregunta: '¿Y si lo que llevas años intentando se resuelve en una sesión?',
    meta: '',
  }),
  problema: () => ({
    overline: 'El punto en el que estás',
    titulo: 'Llevas tiempo dándole vueltas a lo mismo',
    parrafos: ['Dolor 1.', 'Dolor 2.', 'Dolor 3.'],
  }),
  solucion: () => ({
    overline: 'Lo que verás en el evento',
    titulo: 'El método en 3 pilares',
    intro: '',
    pilares: [
      { numero: '01', nombre: 'Pilar 1', descripcion: 'Qué se ve en este pilar.' },
      { numero: '02', nombre: 'Pilar 2', descripcion: 'Qué se ve en este pilar.' },
      { numero: '03', nombre: 'Pilar 3', descripcion: 'Qué se ve en este pilar.' },
    ],
  }),
  que_aprenderas: () => ({
    overline: 'En este evento aprenderás',
    items: ['Bullet 1', 'Bullet 2', 'Bullet 3', 'Bullet 4', 'Bullet 5'],
  }),
  sobre_mi: () => ({
    overline: 'Quien guía el evento',
    nombre: '[Tu nombre]',
    credenciales: '[Años + resultados]',
    bio: 'Tu bio en 1ª persona.',
  }),
  garantia: () => ({
    badge: '🛡 100% gratuito',
    titulo: 'Sin tarjeta, sin compromiso',
    texto: 'Por qué este evento es 100% sin riesgo.',
    cta_texto: 'Reservar mi plaza',
  }),
  faq: () => ({
    overline: 'Preguntas frecuentes',
    titulo: 'Lo que te preguntas antes de apuntarte',
    items: [
      { pregunta: '¿Cuánto duran las sesiones?', respuesta: 'Respuesta...' },
      { pregunta: '¿Hay grabación?', respuesta: 'Respuesta...' },
    ],
  }),
  cta_final: () => ({
    overline: 'Última llamada',
    titulo: 'Esta es tu señal',
    microcopy: 'Solo 30 plazas · sin tarjeta · sin compromiso',
    cta_texto: 'Reservar mi plaza',
  }),

  // Venta
  hero_venta: () => ({
    overline: 'Programa · Cohorte',
    headline: 'Resultado concreto en N semanas',
    subhead: 'Para quién es y qué consigue.',
    precio_destacado: 'Desde XX€/mes',
    cta_text: 'Quiero entrar al programa',
    urgency_label: 'Cierra el carrito en 48h',
  }),
  transformacion: () => ({
    overline: 'Tu situación hoy vs después del programa',
    antes: ['Antes 1', 'Antes 2', 'Antes 3'],
    despues: ['Después 1', 'Después 2', 'Después 3'],
  }),
  incluye: () => ({
    titulo: 'Esto es lo que te llevas dentro del programa',
    items: [
      { nombre: 'Item', descripcion: 'Descripción.' },
      { nombre: 'Item', descripcion: 'Descripción.' },
    ],
  }),
  modulos_programa: () => ({
    titulo: 'El recorrido del programa',
    modulos: [
      { numero: '01', nombre: 'Módulo 1', descripcion: 'Qué consigue el alumno.', sesiones: ['Sesión A', 'Sesión B'] },
    ],
  }),
  bonus: () => ({
    titulo: 'Y además, estos bonus esta cohorte',
    items: [
      { nombre: 'Bonus', descripcion: 'Qué incluye.', valor_estimado: 'Valor: 297€' },
    ],
  }),
  testimonios_venta: () => ({
    overline: 'Casos reales del programa',
    titulo: 'Resultados que se pueden medir',
    items: [
      { nombre: '[Nombre]', cifra: '+12k€ en 90 días', rol: 'Coach', cita: 'Testimonio con cifras.' },
    ],
  }),
  sobre_mi_venta: () => ({
    overline: 'Tu guía en este programa',
    nombre: '[Tu nombre]',
    credenciales: '[Años + resultados medibles]',
    bio: 'Bio orientada a venta.',
  }),
  pricing: () => ({
    overline: 'Inversión en tu transformación',
    titulo: 'El programa entero, sin recortes',
    precio_principal: '1.200€',
    precio_compare: '',
    unidad: 'Pago único',
    highlights: ['✓ Acceso completo', '✓ Sesiones en directo', '✓ Comunidad', '✓ Bonus'],
    early_bird: '',
    cta_text: 'Quiero mi plaza',
    payment_options: ['Pago único 1.200€', '3 cuotas de 420€'],
  }),
  garantia_venta: () => ({
    badge: '🛡 Garantía',
    titulo: 'Garantía de devolución de 14 días',
    texto: 'Texto de garantía honesto, sin promesas mágicas.',
  }),
  faq_venta: () => ({
    overline: 'Preguntas frecuentes',
    titulo: 'Lo que te preguntas antes de comprar',
    items: [
      { pregunta: '¿Hay financiación?', respuesta: 'Respuesta...' },
    ],
  }),
  cta_final_venta: () => ({
    overline: 'Última llamada',
    titulo: 'Esta es tu señal',
    microcopy: 'Cierra el carrito en 48h',
    cta_text: 'Entrar al programa ahora',
  }),
}

// ─── Metadata por tipo ──────────────────────────────────────────────────────

export const BLOCK_REGISTRY: Record<BlockType, BlockMeta> = {
  // Freeform · Estructura
  heading: { type: 'heading', label: 'Titular', icon: 'H', category: 'estructura', kind: 'shared', aiRegenerable: true, aiCreatable: true, defaults: defaults.heading },
  paragraph: { type: 'paragraph', label: 'Párrafo', icon: '¶', category: 'estructura', kind: 'shared', aiRegenerable: true, aiCreatable: true, defaults: defaults.paragraph },
  bullets: { type: 'bullets', label: 'Bullets', icon: '≡', category: 'estructura', kind: 'shared', aiRegenerable: true, aiCreatable: true, defaults: defaults.bullets },
  spacer: { type: 'spacer', label: 'Espaciador', icon: '↕', category: 'estructura', kind: 'shared', aiRegenerable: false, aiCreatable: false, defaults: defaults.spacer },
  divider: { type: 'divider', label: 'Separador', icon: '—', category: 'estructura', kind: 'shared', aiRegenerable: false, aiCreatable: false, defaults: defaults.divider },
  quote: { type: 'quote', label: 'Cita', icon: '"', category: 'estructura', kind: 'shared', aiRegenerable: true, aiCreatable: true, defaults: defaults.quote },

  // Freeform · Media
  image: { type: 'image', label: 'Imagen', icon: '⬚', category: 'media', kind: 'shared', aiRegenerable: false, aiCreatable: false, defaults: defaults.image },
  video: { type: 'video', label: 'Vídeo', icon: '▶', category: 'media', kind: 'shared', aiRegenerable: false, aiCreatable: false, defaults: defaults.video },

  // Freeform · Conversión
  button: { type: 'button', label: 'Botón', icon: '◉', category: 'conversion', kind: 'shared', aiRegenerable: true, aiCreatable: true, defaults: defaults.button },
  form: { type: 'form', label: 'Formulario', icon: '✎', category: 'conversion', kind: 'shared', aiRegenerable: false, aiCreatable: false, defaults: defaults.form },
  countdown: { type: 'countdown', label: 'Countdown', icon: '⏱', category: 'conversion', kind: 'shared', aiRegenerable: false, aiCreatable: false, defaults: defaults.countdown },

  // Captación
  hero_captacion: { type: 'hero_captacion', label: 'Hero · Captación', icon: '✦', category: 'captacion', kind: 'captacion', aiRegenerable: true, aiCreatable: true, defaults: defaults.hero_captacion },
  casos_exito: { type: 'casos_exito', label: 'Casos de éxito', icon: '★', category: 'captacion', kind: 'captacion', aiRegenerable: true, aiCreatable: true, defaults: defaults.casos_exito },
  cta_intermedio: { type: 'cta_intermedio', label: 'CTA intermedio', icon: '→', category: 'captacion', kind: 'captacion', aiRegenerable: true, aiCreatable: true, defaults: defaults.cta_intermedio },
  pregunta_transicion: { type: 'pregunta_transicion', label: 'Pregunta transición', icon: '?', category: 'captacion', kind: 'captacion', aiRegenerable: true, aiCreatable: true, defaults: defaults.pregunta_transicion },
  problema: { type: 'problema', label: 'Problema', icon: '!', category: 'captacion', kind: 'captacion', aiRegenerable: true, aiCreatable: true, defaults: defaults.problema },
  solucion: { type: 'solucion', label: 'Solución', icon: '◆', category: 'captacion', kind: 'captacion', aiRegenerable: true, aiCreatable: true, defaults: defaults.solucion },
  que_aprenderas: { type: 'que_aprenderas', label: 'Qué aprenderás', icon: '✓', category: 'captacion', kind: 'captacion', aiRegenerable: true, aiCreatable: true, defaults: defaults.que_aprenderas },
  sobre_mi: { type: 'sobre_mi', label: 'Sobre mí', icon: '☻', category: 'captacion', kind: 'captacion', aiRegenerable: true, aiCreatable: true, defaults: defaults.sobre_mi },
  garantia: { type: 'garantia', label: 'Garantía evento', icon: '🛡', category: 'captacion', kind: 'captacion', aiRegenerable: true, aiCreatable: true, defaults: defaults.garantia },
  faq: { type: 'faq', label: 'FAQ', icon: '?', category: 'captacion', kind: 'captacion', aiRegenerable: true, aiCreatable: true, defaults: defaults.faq },
  cta_final: { type: 'cta_final', label: 'CTA final', icon: '◉', category: 'captacion', kind: 'captacion', aiRegenerable: true, aiCreatable: true, defaults: defaults.cta_final },

  // Venta
  hero_venta: { type: 'hero_venta', label: 'Hero · Venta', icon: '💰', category: 'venta', kind: 'venta', aiRegenerable: true, aiCreatable: true, defaults: defaults.hero_venta },
  transformacion: { type: 'transformacion', label: 'Antes / Después', icon: '⇄', category: 'venta', kind: 'venta', aiRegenerable: true, aiCreatable: true, defaults: defaults.transformacion },
  incluye: { type: 'incluye', label: 'Lo que incluye', icon: '✓', category: 'venta', kind: 'venta', aiRegenerable: true, aiCreatable: true, defaults: defaults.incluye },
  modulos_programa: { type: 'modulos_programa', label: 'Módulos', icon: '◫', category: 'venta', kind: 'venta', aiRegenerable: true, aiCreatable: true, defaults: defaults.modulos_programa },
  bonus: { type: 'bonus', label: 'Bonus', icon: '🎁', category: 'venta', kind: 'venta', aiRegenerable: true, aiCreatable: true, defaults: defaults.bonus },
  testimonios_venta: { type: 'testimonios_venta', label: 'Testimonios venta', icon: '★', category: 'venta', kind: 'venta', aiRegenerable: true, aiCreatable: true, defaults: defaults.testimonios_venta },
  sobre_mi_venta: { type: 'sobre_mi_venta', label: 'Sobre mí · Venta', icon: '☻', category: 'venta', kind: 'venta', aiRegenerable: true, aiCreatable: true, defaults: defaults.sobre_mi_venta },
  pricing: { type: 'pricing', label: 'Precio', icon: '€', category: 'venta', kind: 'venta', aiRegenerable: true, aiCreatable: true, defaults: defaults.pricing },
  garantia_venta: { type: 'garantia_venta', label: 'Garantía venta', icon: '🛡', category: 'venta', kind: 'venta', aiRegenerable: true, aiCreatable: true, defaults: defaults.garantia_venta },
  faq_venta: { type: 'faq_venta', label: 'FAQ venta', icon: '?', category: 'venta', kind: 'venta', aiRegenerable: true, aiCreatable: true, defaults: defaults.faq_venta },
  cta_final_venta: { type: 'cta_final_venta', label: 'CTA final venta', icon: '◉', category: 'venta', kind: 'venta', aiRegenerable: true, aiCreatable: true, defaults: defaults.cta_final_venta },
}

export const ALL_BLOCK_TYPES: BlockType[] = Object.keys(BLOCK_REGISTRY) as BlockType[]

export function blocksForKind(kind: 'captacion' | 'venta'): BlockType[] {
  return ALL_BLOCK_TYPES.filter((t) => {
    const meta = BLOCK_REGISTRY[t]
    return meta.kind === 'shared' || meta.kind === kind
  })
}

export function newBlock<T extends BlockType>(type: T, overrides?: Partial<Block>): Block {
  const meta = BLOCK_REGISTRY[type]
  return {
    id: newBlockId(),
    type,
    hidden: false,
    data: meta.defaults() as never,
    ...overrides,
  } as Block
}

export const CATEGORIES: Array<{ key: BlockCategory; label: string }> = [
  { key: 'estructura', label: 'Estructura' },
  { key: 'media', label: 'Media' },
  { key: 'conversion', label: 'Conversión' },
  { key: 'captacion', label: 'Captación · Metodología' },
  { key: 'venta', label: 'Venta · Metodología' },
]
