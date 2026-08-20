'use client'

import { useState } from 'react'
import type { Page, PageNode, Element, Section, Row, Column, Spacing, MobileOverride, FieldStyle } from './schema'
import { ELEMENT_REGISTRY } from './registry'
import { MethodBlockFields } from '../v2/BlockDrawer'
import type { Block as V2Block, BlockType as V2BlockType, DataOf as V2DataOf } from '../v2/schema'

interface Props {
  page: Page
  selectedId: string | null
  subSelection?: { methodId: string; field: string } | null
  /** Viewport activo en el editor. Cuando es 'mobile', los sliders editan style.mobile.*. */
  device?: 'desktop' | 'mobile'
  onChangePage: (next: Page) => void
  onChangeFieldStyle?: (methodId: string, field: string, patch: FieldStyle) => void
  onClose: () => void
  onCloseSubSelection?: () => void
  onMoveUp: (id: string) => void
  onMoveDown: (id: string) => void
  onDuplicate: (id: string) => void
  onDelete: (id: string) => void
}

type Found =
  | { kind: 'section'; node: Section }
  | { kind: 'row'; node: Row; sectionId: string }
  | { kind: 'column'; node: Column; sectionId: string; rowId: string }
  | { kind: 'element'; node: Element; sectionId: string; rowId: string; columnId: string }
  | { kind: 'method'; node: PageNode & { type: 'method_block' } }
  | null

function findById(page: Page, id: string): Found {
  for (const n of page) {
    if (n.id === id) {
      if (n.type === 'section') return { kind: 'section', node: n }
      return { kind: 'method', node: n }
    }
    if (n.type === 'section') {
      for (const row of n.rows) {
        if (row.id === id) return { kind: 'row', node: row, sectionId: n.id }
        for (const col of row.columns) {
          if (col.id === id) return { kind: 'column', node: col, sectionId: n.id, rowId: row.id }
          for (const el of col.elements) {
            if (el.id === id) return { kind: 'element', node: el, sectionId: n.id, rowId: row.id, columnId: col.id }
          }
        }
      }
    }
  }
  return null
}

function updatePage(page: Page, id: string, fn: (n: PageNode | Row | Column | Element) => unknown): Page {
  return page.map((n) => {
    if (n.id === id) return fn(n) as PageNode
    if (n.type === 'section') {
      const rows = n.rows.map((row) => {
        if (row.id === id) return fn(row) as Row
        const columns = row.columns.map((col) => {
          if (col.id === id) return fn(col) as Column
          const elements = col.elements.map((el) => (el.id === id ? (fn(el) as Element) : el))
          return { ...col, elements }
        })
        return { ...row, columns }
      })
      return { ...n, rows }
    }
    return n
  })
}

export function PropertiesPanel({ page, selectedId, subSelection, device = 'desktop', onChangePage, onChangeFieldStyle, onClose, onCloseSubSelection, onMoveUp, onMoveDown, onDuplicate, onDelete }: Props) {
  // Si hay subSelection activa y el método correspondiente sigue existiendo,
  // mostramos el panel de sub-elemento (segundo nivel).
  if (subSelection && selectedId === subSelection.methodId && onChangeFieldStyle && onCloseSubSelection) {
    const node = page.find((n) => n.id === subSelection.methodId)
    if (node && node.type === 'method_block') {
      const currentStyle = node.field_styles?.[subSelection.field] ?? {}
      return (
        <SubElementPanel
          field={subSelection.field}
          style={currentStyle}
          onChange={(patch) => onChangeFieldStyle(subSelection.methodId, subSelection.field, patch)}
          onBack={onCloseSubSelection}
        />
      )
    }
  }

  if (!selectedId) {
    return (
      <aside className="sticky top-0 flex h-screen w-[320px] flex-shrink-0 flex-col items-center justify-center border-l border-neutral-200 bg-cream px-6 text-center">
        <div className="mb-3 text-2xl">✨</div>
        <div className="text-[12.5px] text-neutral-400">
          Click en un elemento del canvas para editar sus propiedades aquí.
        </div>
      </aside>
    )
  }
  const found = findById(page, selectedId)
  if (!found) {
    return (
      <aside className="sticky top-0 flex h-screen w-[320px] flex-shrink-0 flex-col items-center justify-center border-l border-neutral-200 bg-cream px-5 text-center">
        <div className="text-[12px] text-neutral-400">Selección no encontrada.</div>
        <button onClick={onClose} className="mt-3 text-[11px] font-bold text-salvaje-deep">Limpiar</button>
      </aside>
    )
  }

  function update(id: string, fn: (n: never) => unknown) {
    onChangePage(updatePage(page, id, fn as never))
  }

  return (
    <aside className="sticky top-0 flex h-screen w-[320px] flex-shrink-0 flex-col overflow-hidden border-l border-neutral-200 bg-cream">
      <PropsHeader
        found={found}
        onClose={onClose}
        onMoveUp={() => onMoveUp(selectedId)}
        onMoveDown={() => onMoveDown(selectedId)}
        onDuplicate={() => onDuplicate(selectedId)}
        onDelete={() => onDelete(selectedId)}
      />
      {device === 'mobile' && (
        <div className="border-b border-salvaje-pale/60 bg-salvaje-faint px-4 py-2 text-[10.5px] font-bold uppercase tracking-[0.1em] text-salvaje-deep">
          📱 Editando vista móvil — los cambios solo afectan a pantallas pequeñas
        </div>
      )}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {found.kind === 'element' && <ElementProps el={found.node} update={update} device={device} />}
        {found.kind === 'column' && <ColumnProps col={found.node} update={update} />}
        {found.kind === 'row' && <RowProps row={found.node} update={update} device={device} />}
        {found.kind === 'section' && <SectionProps section={found.node} update={update} device={device} />}
        {found.kind === 'method' && <MethodBlockProps node={found.node} update={update} />}
      </div>
    </aside>
  )
}

// ─── Header con título + acciones rápidas (igual Systeme) ───────────────────

function PropsHeader({ found, onClose, onMoveUp, onMoveDown, onDuplicate, onDelete }: {
  found: NonNullable<Found>
  onClose: () => void
  onMoveUp: () => void
  onMoveDown: () => void
  onDuplicate: () => void
  onDelete: () => void
}) {
  const label = labelFor(found)
  return (
    <header className="border-b border-neutral-200 bg-cream">
      <div className="flex items-center justify-between gap-2 px-4 py-3">
        <button onClick={onClose} className="flex items-center gap-1 text-[12px] font-bold text-neutral-700 hover:text-salvaje-deep">
          ← Atrás
        </button>
        <div className="flex items-center gap-1">
          <IconBtn title="Mover arriba" onClick={onMoveUp}>↑</IconBtn>
          <IconBtn title="Mover abajo" onClick={onMoveDown}>↓</IconBtn>
          <IconBtn title="Duplicar" onClick={onDuplicate}>⧉</IconBtn>
          <IconBtn title="Eliminar" onClick={onDelete} danger>🗑</IconBtn>
        </div>
      </div>
      <div className="px-4 pb-3 text-[18px] font-black text-salvaje-deep">{label}</div>
    </header>
  )
}

function IconBtn({ children, title, onClick, danger }: { children: React.ReactNode; title: string; onClick: () => void; danger?: boolean }) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={`flex h-8 w-8 items-center justify-center rounded-md border text-[14px] transition-colors ${danger ? 'border-status-red/30 text-status-red hover:bg-status-red-bg' : 'border-neutral-200 text-neutral-700 hover:border-salvaje-deep hover:bg-salvaje-faint'}`}
    >
      {children}
    </button>
  )
}

function labelFor(f: NonNullable<Found>): string {
  switch (f.kind) {
    case 'element': return ELEMENT_REGISTRY[f.node.type].label
    case 'column': return 'Columna'
    case 'row': return 'Fila'
    case 'section': return 'Sección'
    case 'method': return f.node.block.type
  }
}

// ─── SUB-ELEMENT panel (campo dentro de un MethodBlock) ─────────────────────

const FIELD_LABELS: Record<string, string> = {
  headline: 'Titular principal',
  subtitulo: 'Subtítulo',
  subhead: 'Subtítulo',
  cta_texto: 'Texto del CTA',
  cta_text: 'Texto del CTA',
  fecha_evento_label: 'Etiqueta de fecha',
  overline: 'Pre-titular',
  titulo: 'Título',
  microcopy: 'Microcopy',
  texto: 'Texto',
  badge: 'Badge',
  precio_destacado: 'Precio destacado',
  precio_principal: 'Precio principal',
  precio_compare: 'Precio comparado',
  unidad: 'Unidad',
  early_bird: 'Early bird',
  urgency_label: 'Microcopy de urgencia',
  pregunta: 'Pregunta',
  meta: 'Meta',
  headline_corto: 'Titular corto',
  subcopy: 'Subcopy',
  nombre: 'Nombre',
  credenciales: 'Credenciales',
  bio: 'Bio',
}

function SubElementPanel({ field, style, onChange, onBack }: {
  field: string
  style: FieldStyle
  onChange: (patch: FieldStyle) => void
  onBack: () => void
}) {
  const label = FIELD_LABELS[field] ?? field

  function set<K extends keyof FieldStyle>(key: K, value: FieldStyle[K]) {
    onChange({ [key]: value } as FieldStyle)
  }

  function setSpacing(key: 'padding' | 'margin', value: Spacing | undefined) {
    onChange({ [key]: value } as FieldStyle)
  }

  return (
    <aside className="sticky top-0 flex h-screen w-[320px] flex-shrink-0 flex-col overflow-hidden border-l border-neutral-200 bg-cream">
      <header className="border-b border-neutral-200 bg-cream">
        <div className="flex items-center justify-between gap-2 px-4 py-3">
          <button onClick={onBack} className="flex items-center gap-1 text-[12px] font-bold text-neutral-700 hover:text-salvaje-deep">
            ← Atrás
          </button>
        </div>
        <div className="px-4 pb-3">
          <div className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-salvaje-mid">Editando texto</div>
          <div className="mt-0.5 text-[18px] font-black text-salvaje-deep">{label}</div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
        {/* Tipografía */}
        <Group label="Tipografía">
          <Field label="Tamaño de la fuente">
            <Slider value={style.font_size ?? ''} onChange={(v) => set('font_size', v)} min={10} max={120} step={1} unit="px" />
          </Field>
          <Field label="Altura de la línea">
            <Slider value={style.line_height ?? ''} onChange={(v) => set('line_height', v)} min={80} max={200} step={5} unit="%" />
          </Field>
          <Field label="Tipo de fuente">
            <ButtonGroup
              options={[{ v: 'system', l: 'Sistema' }, { v: 'custom', l: 'Custom' }]}
              value={style.font_family ?? 'system'}
              onChange={(v) => set('font_family', v as 'system' | 'custom')}
            />
          </Field>
          {style.font_family === 'custom' && (
            <Field label="Nombre de fuente">
              <Input value={style.font_name ?? ''} onChange={(v) => set('font_name', v)} placeholder="Ej. Inter, Poppins…" />
            </Field>
          )}
          <Field label="Espacio entre letras">
            <Slider value={style.letter_spacing ?? ''} onChange={(v) => set('letter_spacing', v)} min={-5} max={20} step={1} unit="px" />
          </Field>
          <Field label="Peso">
            <ButtonGroup
              options={[{ v: '400', l: '400' }, { v: '500', l: '500' }, { v: '700', l: '700' }, { v: '900', l: '900' }]}
              value={style.font_weight ?? '700'}
              onChange={(v) => set('font_weight', v as '400' | '500' | '700' | '900')}
            />
          </Field>
        </Group>

        {/* Color */}
        <Group label="Color">
          <Field label="Color del texto">
            <ColorInput value={style.color ?? ''} onChange={(v) => set('color', v)} />
          </Field>
          <Field label="Color de fondo del texto">
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => set('bg_color', undefined)}
                className="flex h-9 w-9 items-center justify-center rounded border border-neutral-200 bg-cream text-[14px] hover:border-salvaje-deep"
                title="Sin color"
              >
                ⊘
              </button>
              <ColorInput value={style.bg_color ?? ''} onChange={(v) => set('bg_color', v)} />
            </div>
          </Field>
        </Group>

        {/* Tamaño y posición */}
        <Group label="Tamaño y posición">
          <Field label="Padding (px)">
            <FourSides value={style.padding} onChange={(p) => setSpacing('padding', p)} />
          </Field>
          <Field label="Margen (px)">
            <FourSides value={style.margin} onChange={(m) => setSpacing('margin', m)} />
          </Field>
          <Field label="Alineación">
            <ButtonGroup
              options={[{ v: 'left', l: '⇤' }, { v: 'center', l: '⇔' }, { v: 'right', l: '⇥' }]}
              value={style.align ?? 'left'}
              onChange={(v) => set('align', v as 'left' | 'center' | 'right')}
            />
          </Field>
          <button
            type="button"
            onClick={() => onChange({ font_size: undefined, line_height: undefined, font_family: undefined, font_name: undefined, letter_spacing: undefined, font_weight: undefined, color: undefined, bg_color: undefined, padding: undefined, margin: undefined, align: undefined })}
            className="w-full rounded-md border border-neutral-200 bg-cream px-2 py-1.5 text-[11px] font-bold text-neutral-500 hover:border-status-red hover:text-status-red"
          >
            ↺ Resetear estilos custom
          </button>
        </Group>
      </div>
    </aside>
  )
}

// ─── METHOD BLOCK props (reusa Fields de v2/BlockDrawer) ────────────────────

function MethodBlockProps({ node, update }: { node: PageNode & { type: 'method_block' }; update: (id: string, fn: (n: never) => unknown) => void }) {
  function setData<K extends V2BlockType>(updater: (d: V2DataOf<K>) => V2DataOf<K>) {
    update(node.id, ((n: PageNode & { type: 'method_block' }) => ({
      ...n,
      block: { ...n.block, data: updater(n.block.data as never) } as V2Block,
    })) as never)
  }

  return (
    <div className="space-y-4">
      <p className="rounded-md border border-neutral-200 bg-cream p-2.5 text-[11.5px] leading-[1.55] text-neutral-500">
        💡 Edita aquí cualquier campo manualmente, o usa el botón <strong>✦ IA</strong> en la cabecera del bloque para regenerar el copy con tu directiva.
      </p>
      <MethodBlockFields draft={node.block} setData={setData} />
    </div>
  )
}

// ─── ELEMENT props ──────────────────────────────────────────────────────────

function ElementProps({ el, update, device = 'desktop' }: { el: Element; update: (id: string, fn: (n: never) => unknown) => void; device?: 'desktop' | 'mobile' }) {
  function setData<T>(patch: T) {
    update(el.id, ((n: Element) => ({ ...n, data: { ...n.data, ...patch } })) as never)
  }
  function setStyle(patch: Partial<NonNullable<Element['style']>>) {
    update(el.id, ((n: Element) => ({ ...n, style: { ...(n.style ?? {}), ...patch } })) as never)
  }
  /**
   * Aplica un patch responsive al estilo según el viewport activo.
   *  - device='desktop' → escribe en style.<key>
   *  - device='mobile'  → escribe en style.mobile.<key> (override)
   * Limpia entradas vacías para no contaminar el JSON.
   */
  function setResponsive(patch: Partial<MobileOverride>) {
    if (device === 'mobile') {
      update(el.id, ((n: Element) => {
        const style = n.style ?? {}
        const mobile: MobileOverride = { ...(style.mobile ?? {}), ...patch }
        Object.keys(mobile).forEach((k) => {
          const v = (mobile as Record<string, unknown>)[k]
          if (v === undefined || v === '') delete (mobile as Record<string, unknown>)[k]
        })
        const next = { ...style, mobile: Object.keys(mobile).length > 0 ? mobile : undefined }
        return { ...n, style: next }
      }) as never)
    } else {
      // En desktop escribimos a la propiedad base equivalente
      const base: Partial<NonNullable<Element['style']>> = {}
      if (patch.font_size !== undefined) base.font_size = patch.font_size
      if (patch.align !== undefined) base.align = patch.align
      if (patch.padding !== undefined) base.padding = patch.padding
      if (patch.margin !== undefined) base.margin = patch.margin
      if (patch.width_pct !== undefined) base.width_pct = patch.width_pct
      setStyle(base)
    }
  }
  // Valor responsive efectivo a mostrar en el slider/input
  const respAlign = device === 'mobile' ? (el.style?.mobile?.align ?? el.style?.align ?? 'left') : (el.style?.align ?? 'left')
  const respPadding = device === 'mobile' ? (el.style?.mobile?.padding ?? el.style?.padding) : el.style?.padding
  const respMargin = device === 'mobile' ? (el.style?.mobile?.margin ?? el.style?.margin) : el.style?.margin
  const respWidthPct = device === 'mobile' ? (el.style?.mobile?.width_pct ?? el.style?.width_pct) : el.style?.width_pct

  // Render data fields según tipo
  let dataFields: React.ReactNode = null
  switch (el.type) {
    case 'heading':
      dataFields = (
        <Group label="Texto">
          <Field label="Nivel">
            <ButtonGroup options={[{ v: 'h1', l: 'H1' }, { v: 'h2', l: 'H2' }, { v: 'h3', l: 'H3' }, { v: 'h4', l: 'H4' }]} value={el.data.level} onChange={(v) => setData({ level: v })} />
          </Field>
          <Field label="Texto"><Textarea value={el.data.text} onChange={(v) => setData({ text: v })} rows={2} /></Field>
        </Group>
      )
      break
    case 'paragraph':
      dataFields = (
        <Group label="Texto">
          <Field label="Contenido"><Textarea value={el.data.text} onChange={(v) => setData({ text: v })} rows={6} /></Field>
        </Group>
      )
      break
    case 'image':
      dataFields = (
        <Group label="Imagen">
          <Field label="URL"><Input value={el.data.url} onChange={(v) => setData({ url: v })} placeholder="https://..." /></Field>
          <Field label="Alt"><Input value={el.data.alt} onChange={(v) => setData({ alt: v })} /></Field>
          <Field label="Pie"><Input value={el.data.caption ?? ''} onChange={(v) => setData({ caption: v })} /></Field>
          <Field label={device === 'mobile' ? 'Ancho % (móvil)' : 'Ancho %'}>
            <Slider
              value={respWidthPct ? String(respWidthPct) : '100'}
              onChange={(v) => setResponsive({ width_pct: v ? Number(v) : undefined })}
              min={10} max={100} step={5} unit="%"
            />
          </Field>
        </Group>
      )
      break
    case 'button':
      dataFields = (
        <Group label="Botón">
          <Field label="Texto"><Input value={el.data.label} onChange={(v) => setData({ label: v })} /></Field>
          <Field label="URL destino"><Input value={el.data.url} onChange={(v) => setData({ url: v })} /></Field>
          <Field label="Estilo">
            <ButtonGroup options={[{ v: 'primary', l: 'Sólido' }, { v: 'ghost', l: 'Outline' }, { v: 'outline', l: 'Inverso' }]} value={el.data.style} onChange={(v) => setData({ style: v })} />
          </Field>
        </Group>
      )
      break
    case 'form':
      dataFields = (
        <Group label="Formulario">
          <Field label="Texto del botón"><Input value={el.data.cta_text} onChange={(v) => setData({ cta_text: v })} /></Field>
          <Field label="Microcopy"><Input value={el.data.microcopy} onChange={(v) => setData({ microcopy: v })} /></Field>
        </Group>
      )
      break
    case 'video':
      dataFields = (
        <Group label="Vídeo">
          <Field label="URL"><Input value={el.data.url} onChange={(v) => setData({ url: v })} placeholder="YouTube / Vimeo" /></Field>
          <Field label="Pie"><Input value={el.data.caption ?? ''} onChange={(v) => setData({ caption: v })} /></Field>
        </Group>
      )
      break
    case 'quote':
      dataFields = (
        <Group label="Cita">
          <Field label="Texto"><Textarea value={el.data.quote} onChange={(v) => setData({ quote: v })} rows={4} /></Field>
          <Field label="Autor"><Input value={el.data.author ?? ''} onChange={(v) => setData({ author: v })} /></Field>
        </Group>
      )
      break
    case 'bullets':
      dataFields = (
        <Group label="Lista">
          <Field label="Título"><Input value={el.data.title ?? ''} onChange={(v) => setData({ title: v })} /></Field>
          <Field label="Items (uno por línea)">
            <Textarea value={el.data.items.join('\n')} onChange={(v) => setData({ items: v.split('\n').map((s) => s.trim()).filter(Boolean) })} rows={6} />
          </Field>
        </Group>
      )
      break
    case 'spacer':
      dataFields = (
        <Group label="Espaciador">
          <Field label="Tamaño">
            <ButtonGroup options={[{ v: 'sm', l: 'S' }, { v: 'md', l: 'M' }, { v: 'lg', l: 'L' }, { v: 'xl', l: 'XL' }]} value={el.data.size} onChange={(v) => setData({ size: v })} />
          </Field>
        </Group>
      )
      break
    case 'divider':
      dataFields = <p className="text-[12px] text-neutral-500">Línea horizontal — sin opciones de contenido.</p>
      break
    case 'countdown':
      dataFields = (
        <Group label="Countdown">
          <Field label="Etiqueta"><Input value={el.data.label} onChange={(v) => setData({ label: v })} /></Field>
          <Field label="Fecha objetivo (ISO)"><Input value={el.data.target_iso ?? ''} onChange={(v) => setData({ target_iso: v })} placeholder="2026-05-08T20:00:00Z" /></Field>
        </Group>
      )
      break
    case 'icon':
      dataFields = (
        <Group label="Icono">
          <Field label="Símbolo"><Input value={el.data.name} onChange={(v) => setData({ name: v })} placeholder="✦" /></Field>
        </Group>
      )
      break
    case 'html':
      dataFields = (
        <Group label="HTML personalizado">
          <Field label="Código"><Textarea value={el.data.html} onChange={(v) => setData({ html: v })} rows={10} /></Field>
        </Group>
      )
      break
  }

  // Estilo (texto, alineación, color) solo para elementos con texto
  const hasTextStyle = el.type === 'heading' || el.type === 'paragraph' || el.type === 'button' || el.type === 'icon'

  return (
    <div className="space-y-5">
      {dataFields}
      {hasTextStyle && (
        <Group label="Estilo del texto">
          <Field label="Color"><ColorInput value={el.style?.text_color ?? ''} onChange={(v) => setStyle({ text_color: v })} /></Field>
          <Field label={device === 'mobile' ? 'Alineación (móvil)' : 'Alineación'}>
            <AlignSelect value={respAlign as 'left' | 'center' | 'right'} onChange={(v) => setResponsive({ align: v })} />
          </Field>
          {(el.type === 'heading' || el.type === 'paragraph') && (
            <Field label="Peso">
              <ButtonGroup options={[{ v: '400', l: '400' }, { v: '500', l: '500' }, { v: '700', l: '700' }, { v: '900', l: '900' }]} value={el.style?.font_weight ?? '700'} onChange={(v) => setStyle({ font_weight: v })} />
            </Field>
          )}
        </Group>
      )}
      <SpacingGroup
        padding={respPadding}
        margin={respMargin}
        onChangePadding={(p) => setResponsive({ padding: p })}
        onChangeMargin={(m) => setResponsive({ margin: m })}
        device={device}
      />
      <BorderGroup
        kind={el.style?.border_kind ?? 'none'}
        width={el.style?.border_width ?? ''}
        color={el.style?.border_color ?? ''}
        radius={el.style?.border_radius ?? ''}
        onChange={(patch) => setStyle(patch)}
      />
      <ShadowGroup value={el.style?.shadow ?? 'none'} onChange={(v) => setStyle({ shadow: v })} />
      <VisibilityGroup
        hideDesktop={!!el.style?.hide_desktop}
        hideMobile={!!el.style?.hide_mobile}
        onChange={(patch) => setStyle(patch)}
      />
      <MobileOverridesGroup
        value={el.style?.mobile}
        onChange={(m) => setStyle({ mobile: m })}
        showFontSize
        showWidth
      />
    </div>
  )
}

// ─── COLUMN / ROW / SECTION props ───────────────────────────────────────────

function ColumnProps({ col, update }: { col: Column; update: (id: string, fn: (n: never) => unknown) => void }) {
  function setStyle(patch: Partial<NonNullable<Column['style']>>) {
    update(col.id, ((n: Column) => ({ ...n, style: { ...(n.style ?? {}), ...patch } })) as never)
  }
  return (
    <div className="space-y-5">
      <Group label="Tamaño">
        <Field label={`Ancho escritorio · ${col.style?.width ?? 12}/12 (grid)`}>
          <Slider value={String(col.style?.width ?? 12)} onChange={(v) => setStyle({ width: Math.max(1, Math.min(12, Number(v) || 12)) })} min={1} max={12} step={1} unit="" />
        </Field>
        <Field label={`Ancho móvil · ${col.style?.mobile_width ?? 12}/12`}>
          <Slider value={String(col.style?.mobile_width ?? 12)} onChange={(v) => setStyle({ mobile_width: Math.max(1, Math.min(12, Number(v) || 12)) })} min={1} max={12} step={1} unit="" />
        </Field>
        <Field label="Alineación vertical">
          <ButtonGroup options={[{ v: 'start', l: '↑' }, { v: 'center', l: '↔' }, { v: 'end', l: '↓' }]} value={col.style?.vertical_align ?? 'start'} onChange={(v) => setStyle({ vertical_align: v })} />
        </Field>
      </Group>
      <Group label="Padding interno">
        <FourSides value={col.style?.padding} onChange={(p) => setStyle({ padding: p })} />
      </Group>
    </div>
  )
}

function RowProps({ row, update, device = 'desktop' }: { row: Row; update: (id: string, fn: (n: never) => unknown) => void; device?: 'desktop' | 'mobile' }) {
  function setStyle(patch: Partial<NonNullable<Row['style']>>) {
    update(row.id, ((n: Row) => ({ ...n, style: { ...(n.style ?? {}), ...patch } })) as never)
  }
  function setMobileOverride(patch: Partial<MobileOverride>) {
    update(row.id, ((n: Row) => {
      const style = n.style ?? {}
      const mobile: MobileOverride = { ...(style.mobile ?? {}), ...patch }
      Object.keys(mobile).forEach((k) => {
        const v = (mobile as Record<string, unknown>)[k]
        if (v === undefined || v === '') delete (mobile as Record<string, unknown>)[k]
      })
      return { ...n, style: { ...style, mobile: Object.keys(mobile).length > 0 ? mobile : undefined } }
    }) as never)
  }
  const respPadding = device === 'mobile' ? (row.style?.mobile?.padding ?? row.style?.padding) : row.style?.padding
  const respMargin = device === 'mobile' ? (row.style?.mobile?.margin ?? row.style?.margin) : row.style?.margin
  return (
    <div className="space-y-5">
      <Group label="Layout">
        <Field label="Gap entre columnas (px)">
          <Slider value={row.style?.gap ?? '24'} onChange={(v) => setStyle({ gap: v })} min={0} max={80} step={4} unit="px" />
        </Field>
        <Field label="Alineación vertical">
          <ButtonGroup options={[{ v: 'start', l: '↑' }, { v: 'center', l: '↔' }, { v: 'end', l: '↓' }]} value={row.style?.vertical_align ?? 'start'} onChange={(v) => setStyle({ vertical_align: v })} />
        </Field>
      </Group>
      <SpacingGroup
        padding={respPadding}
        margin={respMargin}
        onChangePadding={(p) => device === 'mobile' ? setMobileOverride({ padding: p }) : setStyle({ padding: p })}
        onChangeMargin={(m) => device === 'mobile' ? setMobileOverride({ margin: m }) : setStyle({ margin: m })}
        device={device}
      />
      <VisibilityGroup
        hideDesktop={!!row.style?.hide_desktop}
        hideMobile={!!row.style?.hide_mobile}
        onChange={(patch) => setStyle(patch)}
      />
    </div>
  )
}

function SectionProps({ section, update, device = 'desktop' }: { section: Section; update: (id: string, fn: (n: never) => unknown) => void; device?: 'desktop' | 'mobile' }) {
  function setStyle(patch: Partial<NonNullable<Section['style']>>) {
    update(section.id, ((n: Section) => ({ ...n, style: { ...(n.style ?? {}), ...patch } })) as never)
  }
  function setMobileOverride(patch: Partial<MobileOverride>) {
    update(section.id, ((n: Section) => {
      const style = n.style ?? {}
      const mobile: MobileOverride = { ...(style.mobile ?? {}), ...patch }
      Object.keys(mobile).forEach((k) => {
        const v = (mobile as Record<string, unknown>)[k]
        if (v === undefined || v === '') delete (mobile as Record<string, unknown>)[k]
      })
      return { ...n, style: { ...style, mobile: Object.keys(mobile).length > 0 ? mobile : undefined } }
    }) as never)
  }
  const s = section.style ?? {}
  const respPadding = device === 'mobile'
    ? (s.mobile?.padding ?? s.padding ?? (s.padding_y || s.padding_x ? { top: s.padding_y, right: s.padding_x, bottom: s.padding_y, left: s.padding_x } : undefined))
    : (s.padding ?? (s.padding_y || s.padding_x ? { top: s.padding_y, right: s.padding_x, bottom: s.padding_y, left: s.padding_x } : undefined))
  const respMargin = device === 'mobile' ? (s.mobile?.margin ?? s.margin) : s.margin
  return (
    <div className="space-y-5">
      <Group label="Fondo">
        <Field label="Tipo">
          <ButtonGroup options={[{ v: 'theme', l: 'Tema' }, { v: 'color', l: 'Color' }, { v: 'gradient', l: 'Gradient' }, { v: 'image', l: 'Imagen' }]} value={s.bg_kind ?? 'theme'} onChange={(v) => setStyle({ bg_kind: v })} />
        </Field>
        {s.bg_kind === 'theme' && (
          <Field label="Tema">
            <Select value={s.theme ?? 'cream'} onChange={(v) => setStyle({ theme: v as 'hero-dark' | 'inverse-deep' | 'salvaje-band' | 'cream' | 'feature-light' | 'accent-band' })} options={['hero-dark', 'inverse-deep', 'salvaje-band', 'cream', 'feature-light', 'accent-band']} />
          </Field>
        )}
        {s.bg_kind === 'color' && (
          <Field label="Color"><ColorInput value={s.bg_color ?? ''} onChange={(v) => setStyle({ bg_color: v })} /></Field>
        )}
        {s.bg_kind === 'gradient' && (
          <>
            <Field label="Color A"><ColorInput value={s.bg_gradient_a ?? ''} onChange={(v) => setStyle({ bg_gradient_a: v })} /></Field>
            <Field label="Color B"><ColorInput value={s.bg_gradient_b ?? ''} onChange={(v) => setStyle({ bg_gradient_b: v })} /></Field>
          </>
        )}
        {s.bg_kind === 'image' && (
          <Field label="URL imagen"><Input value={s.bg_image_url ?? ''} onChange={(v) => setStyle({ bg_image_url: v })} /></Field>
        )}
      </Group>

      <Group label="Tamaño">
        <Field label="Altura mínima">
          <ButtonGroup options={[{ v: 'auto', l: 'Auto' }, { v: 'half', l: 'Media' }, { v: 'full', l: 'Pantalla' }]} value={s.min_height ?? 'auto'} onChange={(v) => setStyle({ min_height: v })} />
        </Field>
        <Field label="Ancho">
          <ButtonGroup options={[{ v: 'contained', l: 'Contenido' }, { v: 'full', l: 'Full width' }]} value={s.full_width ? 'full' : 'contained'} onChange={(v) => setStyle({ full_width: v === 'full' })} />
        </Field>
      </Group>

      <SpacingGroup
        padding={respPadding}
        margin={respMargin}
        onChangePadding={(p) => device === 'mobile' ? setMobileOverride({ padding: p }) : setStyle({ padding: p })}
        onChangeMargin={(m) => device === 'mobile' ? setMobileOverride({ margin: m }) : setStyle({ margin: m })}
        device={device}
      />

      <BorderGroup
        kind={s.border_kind ?? 'none'}
        width={s.border_width ?? ''}
        color={s.border_color ?? ''}
        radius={s.border_radius ?? ''}
        onChange={(patch) => setStyle(patch)}
      />
      <ShadowGroup value={s.shadow ?? 'none'} onChange={(v) => setStyle({ shadow: v })} />
      <VisibilityGroup
        hideDesktop={!!s.hide_desktop}
        hideMobile={!!s.hide_mobile}
        onChange={(patch) => setStyle(patch)}
      />
      <MobileOverridesGroup
        value={s.mobile}
        onChange={(m) => setStyle({ mobile: m })}
      />
    </div>
  )
}

// ─── Spacing 4-side ─────────────────────────────────────────────────────────

function SpacingGroup({ padding, margin, onChangePadding, onChangeMargin, device = 'desktop' }: {
  padding?: Spacing
  margin?: Spacing
  onChangePadding: (p: Spacing | undefined) => void
  onChangeMargin: (m: Spacing | undefined) => void
  device?: 'desktop' | 'mobile'
}) {
  const suffix = device === 'mobile' ? ' (móvil)' : ''
  return (
    <Group label={`Tamaño y posición${suffix}`}>
      <Field label={`Padding (px)${suffix}`}>
        <FourSides value={padding} onChange={onChangePadding} />
      </Field>
      <Field label={`Margen (px)${suffix}`}>
        <FourSides value={margin} onChange={onChangeMargin} />
      </Field>
    </Group>
  )
}

function FourSides({ value, onChange }: { value?: Spacing; onChange: (v: Spacing | undefined) => void }) {
  const [linked, setLinked] = useState(false)
  const v = value ?? {}

  function set(side: keyof Spacing, val: string) {
    if (linked) {
      onChange({ top: val, right: val, bottom: val, left: val })
    } else {
      onChange({ ...v, [side]: val })
    }
  }

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <SideInput icon="↑" label="Sup" value={v.top ?? ''} onChange={(x) => set('top', x)} />
        <SideInput icon="←" label="Izq" value={v.left ?? ''} onChange={(x) => set('left', x)} />
        <SideInput icon="↓" label="Inf" value={v.bottom ?? ''} onChange={(x) => set('bottom', x)} />
        <SideInput icon="→" label="Der" value={v.right ?? ''} onChange={(x) => set('right', x)} />
      </div>
      <button
        type="button"
        onClick={() => setLinked((l) => !l)}
        className={`flex w-full items-center justify-center gap-1.5 rounded-md border py-1 text-[10.5px] font-bold uppercase tracking-[0.06em] transition-colors ${linked ? 'border-salvaje-deep bg-salvaje-faint text-salvaje-deep' : 'border-neutral-200 bg-cream text-neutral-500 hover:border-salvaje-deep'}`}
      >
        {linked ? '🔗 Lados sincronizados' : '⛓ Sincronizar 4 lados'}
      </button>
    </div>
  )
}

function SideInput({ icon, label, value, onChange }: { icon: string; label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex items-center gap-1 rounded-md border border-neutral-200 bg-cream px-1.5 py-1">
      <span className="text-[10px] text-neutral-400" title={label}>{icon}</span>
      <input
        type="number"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-transparent text-[12px] text-neutral-900 focus:outline-none"
        placeholder="0"
      />
    </label>
  )
}

// ─── Border ─────────────────────────────────────────────────────────────────

function BorderGroup({ kind, width, color, radius, onChange }: {
  kind: 'none' | 'all' | 'top' | 'bottom'
  width: string
  color: string
  radius: string
  onChange: (patch: { border_kind?: 'none' | 'all' | 'top' | 'bottom'; border_width?: string; border_color?: string; border_radius?: string }) => void
}) {
  return (
    <Group label="Borde">
      <Field label="Tipo">
        <ButtonGroup options={[{ v: 'none', l: 'No' }, { v: 'all', l: 'Todo' }, { v: 'top', l: 'Sup' }, { v: 'bottom', l: 'Inf' }]} value={kind} onChange={(v) => onChange({ border_kind: v })} />
      </Field>
      {kind !== 'none' && (
        <>
          <Field label="Ancho">
            <Slider value={width || '1'} onChange={(v) => onChange({ border_width: v })} min={1} max={10} step={1} unit="px" />
          </Field>
          <Field label="Color"><ColorInput value={color} onChange={(v) => onChange({ border_color: v })} /></Field>
        </>
      )}
      <Field label="Radio esquinas">
        <Slider value={radius || '0'} onChange={(v) => onChange({ border_radius: v })} min={0} max={48} step={2} unit="px" />
      </Field>
    </Group>
  )
}

function ShadowGroup({ value, onChange }: { value: 'none' | 'sm' | 'md' | 'lg' | 'xl'; onChange: (v: 'none' | 'sm' | 'md' | 'lg' | 'xl') => void }) {
  return (
    <Group label="Sombra">
      <ButtonGroup
        options={[{ v: 'none', l: 'No' }, { v: 'sm', l: 'S' }, { v: 'md', l: 'M' }, { v: 'lg', l: 'L' }, { v: 'xl', l: 'XL' }]}
        value={value}
        onChange={onChange}
      />
    </Group>
  )
}

function MobileOverridesGroup({ value, onChange, showFontSize, showWidth }: {
  value?: MobileOverride
  onChange: (m: MobileOverride | undefined) => void
  showFontSize?: boolean
  showWidth?: boolean
}) {
  const [open, setOpen] = useState(false)
  const v = value ?? {}
  function set(patch: Partial<MobileOverride>) {
    const next: MobileOverride = { ...v, ...patch }
    // Limpiar campos vacíos
    Object.keys(next).forEach((k) => {
      if ((next as Record<string, unknown>)[k] === undefined || (next as Record<string, unknown>)[k] === '') {
        delete (next as Record<string, unknown>)[k]
      }
    })
    onChange(Object.keys(next).length > 0 ? next : undefined)
  }
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="mb-2 flex w-full items-center justify-between text-[10.5px] font-bold uppercase tracking-[0.12em] text-salvaje-mid hover:text-salvaje-deep"
      >
        <span>📱 Móvil — overrides</span>
        <span>{open ? '▾' : '▸'}</span>
      </button>
      {open && (
        <div className="space-y-3 rounded-lg border border-salvaje-pale/50 bg-salvaje-faint/30 p-3">
          <div className="text-[10.5px] leading-[1.5] text-neutral-500">
            Estos valores ganan sobre los valores base solo en pantallas pequeñas (≤640px). Útil para ajustar el espaciado o tamaño cuando el escritorio se ve perfecto pero el móvil no.
          </div>
          <Field label="Padding (px) en móvil">
            <FourSides value={v.padding} onChange={(p) => set({ padding: p })} />
          </Field>
          <Field label="Margen (px) en móvil">
            <FourSides value={v.margin} onChange={(m) => set({ margin: m })} />
          </Field>
          {showFontSize && (
            <Field label="Tamaño fuente (px) en móvil">
              <Slider value={v.font_size ?? ''} onChange={(x) => set({ font_size: x })} min={10} max={64} step={1} unit="px" />
            </Field>
          )}
          <Field label="Alineación en móvil">
            <ButtonGroup options={[{ v: 'left', l: '⇤' }, { v: 'center', l: '⇔' }, { v: 'right', l: '⇥' }]} value={v.align ?? 'left'} onChange={(x) => set({ align: x as 'left' | 'center' | 'right' })} />
          </Field>
          {showWidth && (
            <Field label="Ancho % en móvil">
              <Slider value={v.width_pct ? String(v.width_pct) : ''} onChange={(x) => set({ width_pct: x ? Number(x) : undefined })} min={10} max={100} step={5} unit="%" />
            </Field>
          )}
        </div>
      )}
    </div>
  )
}

function VisibilityGroup({ hideDesktop, hideMobile, onChange }: {
  hideDesktop: boolean
  hideMobile: boolean
  onChange: (patch: { hide_desktop?: boolean; hide_mobile?: boolean }) => void
}) {
  return (
    <div>
      <div className="mb-2 text-[10.5px] font-bold uppercase tracking-[0.12em] text-salvaje-mid">
        Elemento visible en
      </div>
      <div className="space-y-2 rounded-lg border border-neutral-200 bg-off-white p-3">
        <CheckRow label="🖥 Ordenador" checked={!hideDesktop} onChange={(c) => onChange({ hide_desktop: !c })} />
        <CheckRow label="📱 Móvil" checked={!hideMobile} onChange={(c) => onChange({ hide_mobile: !c })} />
        {hideDesktop && hideMobile && (
          <p className="rounded-md bg-status-orange-bg px-2 py-1.5 text-[11px] text-status-orange">
            ⚠️ Marca al menos un dispositivo o el bloque no se verá nunca.
          </p>
        )}
      </div>
    </div>
  )
}

function CheckRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: (c: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 rounded border-neutral-300 accent-salvaje-deep"
      />
      <span className="text-[12.5px] text-neutral-700">{label}</span>
    </label>
  )
}

// ─── UI primitives ──────────────────────────────────────────────────────────

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-2 text-[10.5px] font-bold uppercase tracking-[0.12em] text-salvaje-mid">{label}</div>
      <div className="space-y-3 rounded-lg border border-neutral-200 bg-off-white p-3">{children}</div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <div className="mb-1 text-[10.5px] font-medium text-neutral-500">{label}</div>
      {children}
    </label>
  )
}

function Input({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <input
      type="text"
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-md border border-neutral-200 bg-cream px-2.5 py-2 text-[12.5px] focus:border-salvaje-deep focus:outline-none"
    />
  )
}

function Textarea({ value, onChange, rows = 4 }: { value: string; onChange: (v: string) => void; rows?: number }) {
  return (
    <textarea
      value={value}
      rows={rows}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-md border border-neutral-200 bg-cream px-2.5 py-2 text-[12.5px] focus:border-salvaje-deep focus:outline-none"
    />
  )
}

function Select({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-md border border-neutral-200 bg-cream px-2 py-2 text-[12.5px] focus:border-salvaje-deep focus:outline-none"
    >
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  )
}

function ButtonGroup<T extends string>({ options, value, onChange }: { options: Array<{ v: T; l: string }>; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-1">
      {options.map((opt) => (
        <button
          key={opt.v}
          type="button"
          onClick={() => onChange(opt.v)}
          className={`flex-1 min-w-[42px] rounded border px-2 py-1.5 text-[11px] font-bold transition-colors ${value === opt.v ? 'border-salvaje-deep bg-salvaje-faint text-salvaje-deep' : 'border-neutral-200 bg-cream text-neutral-700 hover:border-salvaje-deep'}`}
        >
          {opt.l}
        </button>
      ))}
    </div>
  )
}

function AlignSelect({ value, onChange }: { value: 'left' | 'center' | 'right'; onChange: (v: 'left' | 'center' | 'right') => void }) {
  return (
    <ButtonGroup options={[{ v: 'left', l: '⇤' }, { v: 'center', l: '⇔' }, { v: 'right', l: '⇥' }]} value={value} onChange={onChange} />
  )
}

function ColorInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex gap-1.5">
      <input
        type="color"
        value={value || '#000000'}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-12 cursor-pointer rounded border border-neutral-200"
      />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="#hex"
        className="flex-1 rounded-md border border-neutral-200 bg-cream px-2.5 py-2 text-[12px] font-mono focus:border-salvaje-deep focus:outline-none"
      />
    </div>
  )
}

function Slider({ value, onChange, min = 0, max = 200, step = 4, unit = 'px' }: { value: string; onChange: (v: string) => void; min?: number; max?: number; step?: number; unit?: string }) {
  const num = value ? Number(value) : 0
  return (
    <div className="flex items-center gap-2">
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={num}
        onChange={(e) => onChange(e.target.value)}
        className="flex-1 accent-salvaje-deep"
      />
      <input
        type="number"
        min={min}
        max={max}
        value={num}
        onChange={(e) => onChange(e.target.value)}
        className="w-14 rounded-md border border-neutral-200 bg-cream px-1.5 py-1 text-[11.5px] focus:border-salvaje-deep focus:outline-none"
      />
      <span className="text-[10px] text-neutral-400">{unit}</span>
    </div>
  )
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (c: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-2">
      <span className="text-[12.5px] text-neutral-700">{label}</span>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`relative h-5 w-9 rounded-full transition-colors ${checked ? 'bg-salvaje-deep' : 'bg-neutral-300'}`}
      >
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-4' : 'translate-x-0.5'}`} />
      </button>
    </label>
  )
}
