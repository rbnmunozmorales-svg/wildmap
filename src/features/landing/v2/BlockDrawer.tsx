'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { Block, BlockType, DataOf } from './schema'
import { BLOCK_REGISTRY } from './blockRegistry'
import { InfoTooltip } from '@/shared/components/InfoTooltip'

interface Props {
  block: Block | null
  onClose: () => void
  onSave: (updated: Block) => void
}

/**
 * Drawer único de edición. Switch sobre block.type y muestra los campos
 * apropiados. Cambios se hacen en draft local; al guardar se devuelve al host.
 */
export function BlockDrawer({ block, onClose, onSave }: Props) {
  const [draft, setDraft] = useState<Block | null>(block)

  useEffect(() => {
    setDraft(block)
  }, [block])

  if (!block || !draft) return null
  const meta = BLOCK_REGISTRY[draft.type]

  function setData<T extends BlockType>(updater: (d: DataOf<T>) => DataOf<T>) {
    if (!draft) return
    setDraft({ ...draft, data: updater(draft.data as DataOf<T>) } as Block)
  }

  function commit() {
    if (draft) onSave(draft)
    onClose()
  }

  return (
    <AnimatePresence>
      {block && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="fixed inset-0 z-40 bg-neutral-900/40 backdrop-blur-sm" />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-neutral-200 bg-cream shadow-2xl"
          >
            <header className="flex items-center justify-between border-b border-neutral-200 bg-salvaje-deep px-5 py-4">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-salvaje-pale">
                  Editar bloque
                </div>
                <div className="mt-0.5 text-[16px] font-black text-cream">
                  {meta.icon} {meta.label}
                </div>
              </div>
              <button type="button" onClick={onClose} className="rounded-md border border-cream/25 bg-cream/10 px-2.5 py-1 text-[12px] font-bold text-cream hover:bg-cream/20">
                ✕ Cerrar
              </button>
            </header>

            <div className="flex-1 overflow-y-auto px-5 py-5">
              <MethodBlockFields draft={draft} setData={setData} />
            </div>

            <footer className="flex items-center justify-end gap-2 border-t border-neutral-200 bg-sand px-5 py-3">
              <button type="button" onClick={onClose} className="act-btn">Cancelar</button>
              <button type="button" onClick={commit} className="btn-primary">Guardar bloque</button>
            </footer>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}

// ─── Switch de campos por tipo ──────────────────────────────────────────────

export function MethodBlockFields<T extends BlockType>({
  draft,
  setData,
}: {
  draft: Block
  setData: <K extends BlockType>(updater: (d: DataOf<K>) => DataOf<K>) => void
}) {
  switch (draft.type) {
    case 'heading': {
      const d = draft.data
      return (
        <div className="space-y-4">
          <Field label="Nivel">
            <div className="flex gap-2">
              {(['h1', 'h2', 'h3'] as const).map((lvl) => (
                <button key={lvl} type="button" onClick={() => setData<'heading'>((x) => ({ ...x, level: lvl }))} className={btnSel(d.level === lvl)}>{lvl.toUpperCase()}</button>
              ))}
            </div>
          </Field>
          <Field label="Texto">
            <textarea rows={2} value={d.text} onChange={(e) => setData<'heading'>((x) => ({ ...x, text: e.target.value }))} className={input()} />
          </Field>
          <AlignField value={d.align} onChange={(v) => setData<'heading'>((x) => ({ ...x, align: v }))} />
        </div>
      )
    }

    case 'paragraph': {
      const d = draft.data
      return (
        <div className="space-y-4">
          <Field label="Texto" hint="Cada salto de línea = párrafo nuevo">
            <textarea rows={8} value={d.text} onChange={(e) => setData<'paragraph'>((x) => ({ ...x, text: e.target.value }))} className={input()} />
          </Field>
          <AlignField value={d.align} onChange={(v) => setData<'paragraph'>((x) => ({ ...x, align: v }))} />
        </div>
      )
    }

    case 'image': {
      const d = draft.data
      return (
        <div className="space-y-4">
          <Field label="URL imagen"><input type="url" value={d.url} onChange={(e) => setData<'image'>((x) => ({ ...x, url: e.target.value }))} placeholder="https://..." className={input()} /></Field>
          <Field label="Alt text"><input value={d.alt} onChange={(e) => setData<'image'>((x) => ({ ...x, alt: e.target.value }))} className={input()} /></Field>
          <Field label="Pie (opcional)"><input value={d.caption ?? ''} onChange={(e) => setData<'image'>((x) => ({ ...x, caption: e.target.value }))} className={input()} /></Field>
        </div>
      )
    }

    case 'button': {
      const d = draft.data
      return (
        <div className="space-y-4">
          <Field label="Texto del botón"><input value={d.label} onChange={(e) => setData<'button'>((x) => ({ ...x, label: e.target.value }))} className={input()} /></Field>
          <Field label="URL"><input value={d.url} onChange={(e) => setData<'button'>((x) => ({ ...x, url: e.target.value }))} className={input()} /></Field>
          <Field label="Estilo">
            <div className="flex gap-2">
              {(['primary', 'ghost'] as const).map((s) => (
                <button key={s} type="button" onClick={() => setData<'button'>((x) => ({ ...x, style: s }))} className={btnSel(d.style === s)}>{s === 'primary' ? 'Sólido' : 'Outline'}</button>
              ))}
            </div>
          </Field>
          <AlignField value={d.align} onChange={(v) => setData<'button'>((x) => ({ ...x, align: v }))} />
        </div>
      )
    }

    case 'form': {
      const d = draft.data
      return (
        <div className="space-y-4">
          <Field label="Texto del botón"><input value={d.cta_text} onChange={(e) => setData<'form'>((x) => ({ ...x, cta_text: e.target.value }))} className={input()} /></Field>
          <Field label="Microcopy bajo el formulario"><input value={d.microcopy} onChange={(e) => setData<'form'>((x) => ({ ...x, microcopy: e.target.value }))} className={input()} /></Field>
        </div>
      )
    }

    case 'video': {
      const d = draft.data
      return (
        <div className="space-y-4">
          <Field label="URL del vídeo" hint="YouTube, Vimeo o embed directo">
            <input type="url" value={d.url} onChange={(e) => setData<'video'>((x) => ({ ...x, url: e.target.value }))} placeholder="https://youtube.com/watch?v=..." className={input()} />
          </Field>
          <Field label="Pie (opcional)"><input value={d.caption ?? ''} onChange={(e) => setData<'video'>((x) => ({ ...x, caption: e.target.value }))} className={input()} /></Field>
        </div>
      )
    }

    case 'quote': {
      const d = draft.data
      return (
        <div className="space-y-4">
          <Field label="Cita"><textarea rows={4} value={d.quote} onChange={(e) => setData<'quote'>((x) => ({ ...x, quote: e.target.value }))} className={input()} /></Field>
          <Field label="Autor (opcional)"><input value={d.author ?? ''} onChange={(e) => setData<'quote'>((x) => ({ ...x, author: e.target.value }))} className={input()} /></Field>
        </div>
      )
    }

    case 'bullets': {
      const d = draft.data
      return (
        <div className="space-y-4">
          <Field label="Título (opcional)"><input value={d.title ?? ''} onChange={(e) => setData<'bullets'>((x) => ({ ...x, title: e.target.value }))} className={input()} /></Field>
          <StringList label="Items" items={d.items} onChange={(items) => setData<'bullets'>((x) => ({ ...x, items }))} />
        </div>
      )
    }

    case 'spacer': {
      const d = draft.data
      return (
        <Field label="Tamaño">
          <div className="grid grid-cols-4 gap-2">
            {(['sm', 'md', 'lg', 'xl'] as const).map((s) => (
              <button key={s} type="button" onClick={() => setData<'spacer'>((x) => ({ ...x, size: s }))} className={btnSel(d.size === s)}>{s.toUpperCase()}</button>
            ))}
          </div>
        </Field>
      )
    }

    case 'divider':
      return <p className="text-[12.5px] text-neutral-500">Este bloque no tiene opciones — solo separa visualmente.</p>

    case 'countdown': {
      const d = draft.data
      return (
        <div className="space-y-4">
          <Field label="Etiqueta"><input value={d.label} onChange={(e) => setData<'countdown'>((x) => ({ ...x, label: e.target.value }))} className={input()} /></Field>
          <Field label="Fecha objetivo (ISO 8601)" hint="Ej. 2026-05-08T20:00:00Z. Si vacío usa la fecha del evento."><input value={d.target_iso ?? ''} onChange={(e) => setData<'countdown'>((x) => ({ ...x, target_iso: e.target.value }))} className={input()} /></Field>
        </div>
      )
    }

    // ─── Captación ──────────────────────────────────────────────────────────
    case 'hero_captacion': {
      const d = draft.data
      return (
        <div className="space-y-4">
          <Field label="Etiqueta de fecha"><input value={d.fecha_evento_label} onChange={(e) => setData<'hero_captacion'>((x) => ({ ...x, fecha_evento_label: e.target.value }))} className={input()} /></Field>
          <Field label="Headline"><textarea rows={2} value={d.headline} onChange={(e) => setData<'hero_captacion'>((x) => ({ ...x, headline: e.target.value }))} className={input()} /></Field>
          <Field label="Subtítulo"><textarea rows={2} value={d.subtitulo} onChange={(e) => setData<'hero_captacion'>((x) => ({ ...x, subtitulo: e.target.value }))} className={input()} /></Field>
          <Field label="CTA"><input value={d.cta_texto} onChange={(e) => setData<'hero_captacion'>((x) => ({ ...x, cta_texto: e.target.value }))} className={input()} /></Field>
        </div>
      )
    }

    case 'casos_exito': {
      const d = draft.data
      return (
        <div className="space-y-4">
          <Field label="Overline"><input value={d.overline} onChange={(e) => setData<'casos_exito'>((x) => ({ ...x, overline: e.target.value }))} className={input()} /></Field>
          <Field label="Título"><input value={d.titulo} onChange={(e) => setData<'casos_exito'>((x) => ({ ...x, titulo: e.target.value }))} className={input()} /></Field>
          <ObjectList label="Casos" items={d.items} fields={[{ key: 'nombre', label: 'Nombre' }, { key: 'cifra', label: 'Cifra' }, { key: 'cita', label: 'Cita', textarea: true }]} empty={{ nombre: '', cifra: '', cita: '' }} onChange={(items) => setData<'casos_exito'>((x) => ({ ...x, items }))} />
        </div>
      )
    }

    case 'cta_intermedio': {
      const d = draft.data
      return (
        <div className="space-y-4">
          <Field label="Overline"><input value={d.overline} onChange={(e) => setData<'cta_intermedio'>((x) => ({ ...x, overline: e.target.value }))} className={input()} /></Field>
          <Field label="Headline corto"><input value={d.headline_corto} onChange={(e) => setData<'cta_intermedio'>((x) => ({ ...x, headline_corto: e.target.value }))} className={input()} /></Field>
          <Field label="Subcopy"><textarea rows={2} value={d.subcopy} onChange={(e) => setData<'cta_intermedio'>((x) => ({ ...x, subcopy: e.target.value }))} className={input()} /></Field>
          <Field label="Etiqueta countdown"><input value={d.countdown_label} onChange={(e) => setData<'cta_intermedio'>((x) => ({ ...x, countdown_label: e.target.value }))} className={input()} /></Field>
          <Field label="CTA"><input value={d.cta_texto} onChange={(e) => setData<'cta_intermedio'>((x) => ({ ...x, cta_texto: e.target.value }))} className={input()} /></Field>
        </div>
      )
    }

    case 'pregunta_transicion': {
      const d = draft.data
      return (
        <div className="space-y-4">
          <Field label="Overline"><input value={d.overline} onChange={(e) => setData<'pregunta_transicion'>((x) => ({ ...x, overline: e.target.value }))} className={input()} /></Field>
          <Field label="Pregunta"><textarea rows={3} value={d.pregunta} onChange={(e) => setData<'pregunta_transicion'>((x) => ({ ...x, pregunta: e.target.value }))} className={input()} /></Field>
          <Field label="Meta (opcional)"><input value={d.meta ?? ''} onChange={(e) => setData<'pregunta_transicion'>((x) => ({ ...x, meta: e.target.value }))} className={input()} /></Field>
        </div>
      )
    }

    case 'problema': {
      const d = draft.data
      return (
        <div className="space-y-4">
          <Field label="Overline"><input value={d.overline} onChange={(e) => setData<'problema'>((x) => ({ ...x, overline: e.target.value }))} className={input()} /></Field>
          <Field label="Título"><input value={d.titulo} onChange={(e) => setData<'problema'>((x) => ({ ...x, titulo: e.target.value }))} className={input()} /></Field>
          <StringList label="Párrafos" items={d.parrafos} onChange={(items) => setData<'problema'>((x) => ({ ...x, parrafos: items }))} />
        </div>
      )
    }

    case 'solucion': {
      const d = draft.data
      return (
        <div className="space-y-4">
          <Field label="Overline"><input value={d.overline} onChange={(e) => setData<'solucion'>((x) => ({ ...x, overline: e.target.value }))} className={input()} /></Field>
          <Field label="Título"><input value={d.titulo} onChange={(e) => setData<'solucion'>((x) => ({ ...x, titulo: e.target.value }))} className={input()} /></Field>
          <Field label="Intro (opcional)"><textarea rows={2} value={d.intro ?? ''} onChange={(e) => setData<'solucion'>((x) => ({ ...x, intro: e.target.value }))} className={input()} /></Field>
          <ObjectList label="Pilares" items={d.pilares} fields={[{ key: 'numero', label: 'Nº' }, { key: 'nombre', label: 'Nombre' }, { key: 'descripcion', label: 'Descripción', textarea: true }]} empty={{ numero: '', nombre: '', descripcion: '' }} onChange={(items) => setData<'solucion'>((x) => ({ ...x, pilares: items }))} />
        </div>
      )
    }

    case 'que_aprenderas': {
      const d = draft.data
      return (
        <div className="space-y-4">
          <Field label="Overline"><input value={d.overline} onChange={(e) => setData<'que_aprenderas'>((x) => ({ ...x, overline: e.target.value }))} className={input()} /></Field>
          <StringList label="Items" items={d.items} onChange={(items) => setData<'que_aprenderas'>((x) => ({ ...x, items }))} />
        </div>
      )
    }

    case 'sobre_mi':
    case 'sobre_mi_venta': {
      const d = draft.data
      return (
        <div className="space-y-4">
          <Field label="Overline"><input value={d.overline} onChange={(e) => setData(((x: typeof d) => ({ ...x, overline: e.target.value })) as never)} className={input()} /></Field>
          <Field label="Nombre"><input value={d.nombre} onChange={(e) => setData(((x: typeof d) => ({ ...x, nombre: e.target.value })) as never)} className={input()} /></Field>
          <Field label="Credenciales"><input value={d.credenciales} onChange={(e) => setData(((x: typeof d) => ({ ...x, credenciales: e.target.value })) as never)} className={input()} /></Field>
          <Field label="Bio"><textarea rows={6} value={d.bio} onChange={(e) => setData(((x: typeof d) => ({ ...x, bio: e.target.value })) as never)} className={input()} /></Field>
        </div>
      )
    }

    case 'garantia': {
      const d = draft.data
      return (
        <div className="space-y-4">
          <Field label="Badge"><input value={d.badge} onChange={(e) => setData<'garantia'>((x) => ({ ...x, badge: e.target.value }))} className={input()} /></Field>
          <Field label="Título"><input value={d.titulo} onChange={(e) => setData<'garantia'>((x) => ({ ...x, titulo: e.target.value }))} className={input()} /></Field>
          <Field label="Texto"><textarea rows={4} value={d.texto} onChange={(e) => setData<'garantia'>((x) => ({ ...x, texto: e.target.value }))} className={input()} /></Field>
          <Field label="CTA"><input value={d.cta_texto} onChange={(e) => setData<'garantia'>((x) => ({ ...x, cta_texto: e.target.value }))} className={input()} /></Field>
        </div>
      )
    }

    case 'faq':
    case 'faq_venta': {
      const d = draft.data
      return (
        <div className="space-y-4">
          <Field label="Overline"><input value={d.overline} onChange={(e) => setData(((x: typeof d) => ({ ...x, overline: e.target.value })) as never)} className={input()} /></Field>
          <Field label="Título"><input value={d.titulo} onChange={(e) => setData(((x: typeof d) => ({ ...x, titulo: e.target.value })) as never)} className={input()} /></Field>
          <ObjectList label="Preguntas" items={d.items} fields={[{ key: 'pregunta', label: 'Pregunta' }, { key: 'respuesta', label: 'Respuesta', textarea: true }]} empty={{ pregunta: '', respuesta: '' }} onChange={(items) => setData(((x: typeof d) => ({ ...x, items })) as never)} />
        </div>
      )
    }

    case 'cta_final': {
      const d = draft.data
      return (
        <div className="space-y-4">
          <Field label="Overline"><input value={d.overline} onChange={(e) => setData<'cta_final'>((x) => ({ ...x, overline: e.target.value }))} className={input()} /></Field>
          <Field label="Título"><textarea rows={2} value={d.titulo} onChange={(e) => setData<'cta_final'>((x) => ({ ...x, titulo: e.target.value }))} className={input()} /></Field>
          <Field label="Microcopy"><input value={d.microcopy} onChange={(e) => setData<'cta_final'>((x) => ({ ...x, microcopy: e.target.value }))} className={input()} /></Field>
          <Field label="CTA"><input value={d.cta_texto} onChange={(e) => setData<'cta_final'>((x) => ({ ...x, cta_texto: e.target.value }))} className={input()} /></Field>
        </div>
      )
    }

    // ─── Venta ──────────────────────────────────────────────────────────────
    case 'hero_venta': {
      const d = draft.data
      return (
        <div className="space-y-4">
          <Field label="Overline"><input value={d.overline} onChange={(e) => setData<'hero_venta'>((x) => ({ ...x, overline: e.target.value }))} className={input()} /></Field>
          <Field label="Headline"><textarea rows={2} value={d.headline} onChange={(e) => setData<'hero_venta'>((x) => ({ ...x, headline: e.target.value }))} className={input()} /></Field>
          <Field label="Subhead"><textarea rows={2} value={d.subhead} onChange={(e) => setData<'hero_venta'>((x) => ({ ...x, subhead: e.target.value }))} className={input()} /></Field>
          <Field label="Precio destacado"><input value={d.precio_destacado} onChange={(e) => setData<'hero_venta'>((x) => ({ ...x, precio_destacado: e.target.value }))} className={input()} /></Field>
          <Field label="CTA"><input value={d.cta_text} onChange={(e) => setData<'hero_venta'>((x) => ({ ...x, cta_text: e.target.value }))} className={input()} /></Field>
          <Field label="Microcopy escasez"><input value={d.urgency_label} onChange={(e) => setData<'hero_venta'>((x) => ({ ...x, urgency_label: e.target.value }))} className={input()} /></Field>
        </div>
      )
    }

    case 'transformacion': {
      const d = draft.data
      return (
        <div className="space-y-4">
          <Field label="Overline"><input value={d.overline} onChange={(e) => setData<'transformacion'>((x) => ({ ...x, overline: e.target.value }))} className={input()} /></Field>
          <StringList label="Antes" items={d.antes} onChange={(antes) => setData<'transformacion'>((x) => ({ ...x, antes }))} />
          <StringList label="Después" items={d.despues} onChange={(despues) => setData<'transformacion'>((x) => ({ ...x, despues }))} />
        </div>
      )
    }

    case 'incluye': {
      const d = draft.data
      return (
        <div className="space-y-4">
          <Field label="Título"><input value={d.titulo} onChange={(e) => setData<'incluye'>((x) => ({ ...x, titulo: e.target.value }))} className={input()} /></Field>
          <ObjectList label="Items" items={d.items} fields={[{ key: 'nombre', label: 'Nombre' }, { key: 'descripcion', label: 'Descripción', textarea: true }]} empty={{ nombre: '', descripcion: '' }} onChange={(items) => setData<'incluye'>((x) => ({ ...x, items }))} />
        </div>
      )
    }

    case 'modulos_programa': {
      const d = draft.data
      return (
        <div className="space-y-4">
          <Field label="Título"><input value={d.titulo} onChange={(e) => setData<'modulos_programa'>((x) => ({ ...x, titulo: e.target.value }))} className={input()} /></Field>
          <div>
            <div className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-salvaje-mid">Módulos</div>
            <div className="space-y-3">
              {d.modulos.map((m, idx) => (
                <div key={idx} className="rounded-md border border-neutral-200 bg-off-white p-3">
                  <div className="grid grid-cols-2 gap-2">
                    <input placeholder="01" value={m.numero} onChange={(e) => { const next = [...d.modulos]; next[idx] = { ...m, numero: e.target.value }; setData<'modulos_programa'>((x) => ({ ...x, modulos: next })) }} className={input()} />
                    <input placeholder="Nombre" value={m.nombre} onChange={(e) => { const next = [...d.modulos]; next[idx] = { ...m, nombre: e.target.value }; setData<'modulos_programa'>((x) => ({ ...x, modulos: next })) }} className={input()} />
                  </div>
                  <textarea rows={2} placeholder="Descripción" value={m.descripcion} onChange={(e) => { const next = [...d.modulos]; next[idx] = { ...m, descripcion: e.target.value }; setData<'modulos_programa'>((x) => ({ ...x, modulos: next })) }} className={`${input()} mt-2`} />
                  <textarea rows={3} placeholder="Sesiones (una por línea)" value={m.sesiones.join('\n')} onChange={(e) => { const next = [...d.modulos]; next[idx] = { ...m, sesiones: e.target.value.split('\n').filter(Boolean) }; setData<'modulos_programa'>((x) => ({ ...x, modulos: next })) }} className={`${input()} mt-2`} />
                  <button type="button" onClick={() => setData<'modulos_programa'>((x) => ({ ...x, modulos: d.modulos.filter((_, i) => i !== idx) }))} className="mt-2 text-[11px] font-bold text-status-red hover:underline">✕ Eliminar módulo</button>
                </div>
              ))}
            </div>
            <button type="button" onClick={() => setData<'modulos_programa'>((x) => ({ ...x, modulos: [...d.modulos, { numero: String(d.modulos.length + 1).padStart(2, '0'), nombre: '', descripcion: '', sesiones: [] }] }))} className="mt-2 text-[12px] font-bold text-salvaje-deep hover:underline">+ Añadir módulo</button>
          </div>
        </div>
      )
    }

    case 'bonus': {
      const d = draft.data
      return (
        <div className="space-y-4">
          <Field label="Título"><input value={d.titulo} onChange={(e) => setData<'bonus'>((x) => ({ ...x, titulo: e.target.value }))} className={input()} /></Field>
          <ObjectList label="Bonus" items={d.items} fields={[{ key: 'nombre', label: 'Nombre' }, { key: 'descripcion', label: 'Descripción', textarea: true }, { key: 'valor_estimado', label: 'Valor estimado' }]} empty={{ nombre: '', descripcion: '', valor_estimado: '' }} onChange={(items) => setData<'bonus'>((x) => ({ ...x, items }))} />
        </div>
      )
    }

    case 'testimonios_venta': {
      const d = draft.data
      return (
        <div className="space-y-4">
          <Field label="Overline"><input value={d.overline} onChange={(e) => setData<'testimonios_venta'>((x) => ({ ...x, overline: e.target.value }))} className={input()} /></Field>
          <Field label="Título"><input value={d.titulo} onChange={(e) => setData<'testimonios_venta'>((x) => ({ ...x, titulo: e.target.value }))} className={input()} /></Field>
          <ObjectList label="Testimonios" items={d.items} fields={[{ key: 'nombre', label: 'Nombre' }, { key: 'cifra', label: 'Cifra' }, { key: 'rol', label: 'Rol' }, { key: 'cita', label: 'Cita', textarea: true }]} empty={{ nombre: '', cifra: '', rol: '', cita: '' }} onChange={(items) => setData<'testimonios_venta'>((x) => ({ ...x, items }))} />
        </div>
      )
    }

    case 'pricing': {
      const d = draft.data
      return (
        <div className="space-y-4">
          <Field label="Overline"><input value={d.overline} onChange={(e) => setData<'pricing'>((x) => ({ ...x, overline: e.target.value }))} className={input()} /></Field>
          <Field label="Título"><input value={d.titulo} onChange={(e) => setData<'pricing'>((x) => ({ ...x, titulo: e.target.value }))} className={input()} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Precio principal"><input value={d.precio_principal} onChange={(e) => setData<'pricing'>((x) => ({ ...x, precio_principal: e.target.value }))} className={input()} /></Field>
            <Field label="Precio comparado"><input value={d.precio_compare ?? ''} onChange={(e) => setData<'pricing'>((x) => ({ ...x, precio_compare: e.target.value }))} className={input()} /></Field>
          </div>
          <Field label="Unidad"><input value={d.unidad} onChange={(e) => setData<'pricing'>((x) => ({ ...x, unidad: e.target.value }))} className={input()} /></Field>
          <Field label="Early bird (opcional)"><input value={d.early_bird ?? ''} onChange={(e) => setData<'pricing'>((x) => ({ ...x, early_bird: e.target.value }))} className={input()} /></Field>
          <StringList label="Highlights (✓)" items={d.highlights} onChange={(items) => setData<'pricing'>((x) => ({ ...x, highlights: items }))} />
          <Field label="CTA"><input value={d.cta_text} onChange={(e) => setData<'pricing'>((x) => ({ ...x, cta_text: e.target.value }))} className={input()} /></Field>
          <StringList label="Opciones de pago" items={d.payment_options} onChange={(items) => setData<'pricing'>((x) => ({ ...x, payment_options: items }))} />
        </div>
      )
    }

    case 'garantia_venta': {
      const d = draft.data
      return (
        <div className="space-y-4">
          <Field label="Badge"><input value={d.badge} onChange={(e) => setData<'garantia_venta'>((x) => ({ ...x, badge: e.target.value }))} className={input()} /></Field>
          <Field label="Título"><input value={d.titulo} onChange={(e) => setData<'garantia_venta'>((x) => ({ ...x, titulo: e.target.value }))} className={input()} /></Field>
          <Field label="Texto"><textarea rows={5} value={d.texto} onChange={(e) => setData<'garantia_venta'>((x) => ({ ...x, texto: e.target.value }))} className={input()} /></Field>
        </div>
      )
    }

    case 'cta_final_venta': {
      const d = draft.data
      return (
        <div className="space-y-4">
          <Field label="Overline"><input value={d.overline} onChange={(e) => setData<'cta_final_venta'>((x) => ({ ...x, overline: e.target.value }))} className={input()} /></Field>
          <Field label="Título"><textarea rows={2} value={d.titulo} onChange={(e) => setData<'cta_final_venta'>((x) => ({ ...x, titulo: e.target.value }))} className={input()} /></Field>
          <Field label="Microcopy"><input value={d.microcopy} onChange={(e) => setData<'cta_final_venta'>((x) => ({ ...x, microcopy: e.target.value }))} className={input()} /></Field>
          <Field label="CTA"><input value={d.cta_text} onChange={(e) => setData<'cta_final_venta'>((x) => ({ ...x, cta_text: e.target.value }))} className={input()} /></Field>
        </div>
      )
    }
  }
}

// ─── UI helpers ─────────────────────────────────────────────────────────────

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <div className="mb-1.5 flex items-center gap-1.5">
        <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-salvaje-mid">
          {label}
        </span>
        {hint && <InfoTooltip>{hint}</InfoTooltip>}
      </div>
      {children}
    </label>
  )
}

function input() {
  return 'block w-full rounded-md border border-neutral-200 bg-off-white px-3 py-2.5 text-[14px] text-neutral-900 focus:border-salvaje-deep focus:outline-none focus:ring-1 focus:ring-salvaje-deep'
}

function btnSel(active: boolean) {
  return `flex-1 rounded-md border px-3 py-2 text-[12px] font-bold transition-colors ${active ? 'border-salvaje-deep bg-salvaje-faint text-salvaje-deep' : 'border-neutral-200 bg-cream text-neutral-700'}`
}

function AlignField({ value, onChange }: { value: 'left' | 'center'; onChange: (v: 'left' | 'center') => void }) {
  return (
    <Field label="Alineación">
      <div className="flex gap-2">
        {(['left', 'center'] as const).map((a) => (
          <button key={a} type="button" onClick={() => onChange(a)} className={btnSel(value === a)}>{a === 'left' ? 'Izquierda' : 'Centrado'}</button>
        ))}
      </div>
    </Field>
  )
}

function StringList({ label, items, onChange }: { label: string; items: string[]; onChange: (items: string[]) => void }) {
  return (
    <div>
      <div className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-salvaje-mid">{label}</div>
      <div className="space-y-2">
        {items.map((it, i) => (
          <div key={i} className="flex gap-2">
            <input value={it} onChange={(e) => { const next = [...items]; next[i] = e.target.value; onChange(next) }} className={input()} />
            <button type="button" onClick={() => onChange(items.filter((_, idx) => idx !== i))} className="self-start rounded-md border border-neutral-200 bg-cream px-2.5 py-2 text-[12px] text-neutral-500 hover:border-status-red hover:text-status-red">✕</button>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => onChange([...items, ''])} className="mt-2 text-[12px] font-bold text-salvaje-deep hover:underline">+ Añadir</button>
    </div>
  )
}

interface ListField<T> {
  key: keyof T & string
  label: string
  textarea?: boolean
}

function ObjectList<T extends Record<string, unknown>>({
  label,
  items,
  fields,
  empty,
  onChange,
}: {
  label: string
  items: T[]
  fields: ListField<T>[]
  empty: T
  onChange: (items: T[]) => void
}) {
  return (
    <div>
      <div className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-salvaje-mid">{label}</div>
      <div className="space-y-3">
        {items.map((it, idx) => (
          <div key={idx} className="rounded-md border border-neutral-200 bg-off-white p-3">
            <div className="space-y-2">
              {fields.map((f) => (
                <div key={f.key as string}>
                  <div className="mb-1 text-[10px] text-neutral-500">{f.label}</div>
                  {f.textarea ? (
                    <textarea rows={3} value={(it[f.key] as string) ?? ''} onChange={(e) => { const next = [...items]; next[idx] = { ...it, [f.key]: e.target.value }; onChange(next) }} className={input()} />
                  ) : (
                    <input value={(it[f.key] as string) ?? ''} onChange={(e) => { const next = [...items]; next[idx] = { ...it, [f.key]: e.target.value }; onChange(next) }} className={input()} />
                  )}
                </div>
              ))}
            </div>
            <button type="button" onClick={() => onChange(items.filter((_, i) => i !== idx))} className="mt-2 text-[11px] font-bold text-status-red hover:underline">✕ Eliminar</button>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => onChange([...items, { ...empty }])} className="mt-2 text-[12px] font-bold text-salvaje-deep hover:underline">+ Añadir</button>
    </div>
  )
}
