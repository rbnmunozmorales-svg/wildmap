'use client'

import { useState } from 'react'
import { useDroppable, useDraggable } from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import type { Page, PageNode, Section, Row, Column, Element, ElementType } from './schema'
import {
  resolveTheme,
  type BrandColors,
  type ResolvedTheme,
  type SectionTheme,
} from '../components/landingTheme'
import { BlockRender } from '../v2/BlockRender'
import { BLOCK_DEFAULT_THEME } from '../v2/themes'
import { ElementRender } from './ElementRender'
import { resolvePadding, resolveMargin, resolveBorder, resolveShadow, resolveColumnPadding, resolveRowSpacing, isHidden, resolveSectionPadding } from './styleHelpers'
import { SpacingHandles } from './SpacingHandles'
import { InsertSlot } from './InsertSlot'
import type { Spacing } from './schema'

interface Props {
  page: Page
  brand: BrandColors
  device: 'desktop' | 'mobile'
  selectedId: string | null
  /** Sub-selección dentro de method block (sólo activo si selectedId == methodId) */
  subSelection: { methodId: string; field: string } | null
  busyId: string | null
  onSelect: (id: string | null) => void
  onSubSelect: (methodId: string, field: string) => void
  onChangeElement: (sectionId: string, rowId: string, columnId: string, element: Element) => void
  onChangeSection: (sectionId: string, patch: { padding?: Spacing; mobilePadding?: Spacing }) => void
  onChangeElementStyle: (elementId: string, patch: { padding?: Spacing; mobilePadding?: Spacing }) => void
  onDuplicate: (id: string) => void
  onDelete: (id: string) => void
  onMoveUp: (id: string) => void
  onMoveDown: (id: string) => void
  onAddRowToSection: (sectionId: string, position: 'before' | 'after' | 'end', refRowId?: string) => void
  onAddColumnToRow: (rowId: string) => void
  onSplitColumn: (columnId: string) => void
  onAddElementToColumn: (columnId: string, type: ElementType, position: 'end' | 'before' | 'after', refElId?: string) => void
  onRegenerateMethod: (nodeId: string, directive: string) => void
  onRegenerateElement: (elementId: string, directive: string) => void
}

/**
 * Canvas editor V3: render con todos los controles de edición visual.
 * Renderiza el árbol Section→Row→Column→Element con:
 *  · Drop zones azules entre/dentro de cada nivel
 *  · Toolbar contextual al hover de cada nodo (drag, duplicar, borrar)
 *  · Botones "+ Añadir" entre filas, columnas y secciones
 */
export function EditorCanvas({
  page,
  brand,
  device,
  selectedId,
  subSelection,
  busyId,
  onSelect,
  onSubSelect,
  onChangeElement,
  onChangeSection,
  onChangeElementStyle,
  onDuplicate,
  onDelete,
  onMoveUp,
  onMoveDown,
  onAddRowToSection,
  onAddColumnToRow,
  onSplitColumn,
  onAddElementToColumn,
  onRegenerateMethod,
  onRegenerateElement,
}: Props) {
  const containerStyle =
    device === 'mobile' ? { maxWidth: 420, margin: '0 auto' } : { maxWidth: 1280, margin: '0 auto' }

  return (
    <div style={containerStyle}>
      <DropStrip id="drop:page:start" />
      {page.map((node) => (
        <div key={node.id}>
          <NodeRender
            node={node}
            brand={brand}
            device={device}
            selectedId={selectedId}
            subSelection={subSelection}
            busyId={busyId}
            onSelect={onSelect}
            onSubSelect={onSubSelect}
            onChangeElement={onChangeElement}
            onChangeSection={onChangeSection}
            onChangeElementStyle={onChangeElementStyle}
            onDuplicate={onDuplicate}
            onDelete={onDelete}
            onMoveUp={onMoveUp}
            onMoveDown={onMoveDown}
            onAddRowToSection={onAddRowToSection}
            onAddColumnToRow={onAddColumnToRow}
            onSplitColumn={onSplitColumn}
            onAddElementToColumn={onAddElementToColumn}
            onRegenerateMethod={onRegenerateMethod}
            onRegenerateElement={onRegenerateElement}
          />
          <DropStrip id={`drop:page:after:${node.id}`} />
        </div>
      ))}
      {page.length === 0 && <EmptyDropZone />}
    </div>
  )
}

// ─── Node level ─────────────────────────────────────────────────────────────

function NodeRender(props: {
  node: PageNode
  brand: BrandColors
  device: 'desktop' | 'mobile'
  selectedId: string | null
  subSelection: { methodId: string; field: string } | null
  busyId: string | null
  onSelect: (id: string | null) => void
  onSubSelect: Props['onSubSelect']
  onChangeElement: Props['onChangeElement']
  onChangeSection: Props['onChangeSection']
  onChangeElementStyle: Props['onChangeElementStyle']
  onDuplicate: Props['onDuplicate']
  onDelete: Props['onDelete']
  onMoveUp: Props['onMoveUp']
  onMoveDown: Props['onMoveDown']
  onAddRowToSection: Props['onAddRowToSection']
  onAddColumnToRow: Props['onAddColumnToRow']
  onSplitColumn: Props['onSplitColumn']
  onAddElementToColumn: Props['onAddElementToColumn']
  onRegenerateMethod: Props['onRegenerateMethod']
  onRegenerateElement: Props['onRegenerateElement']
}) {
  const {
    node, brand, device, selectedId, subSelection, busyId, onSelect, onSubSelect,
    onChangeElement, onChangeSection, onChangeElementStyle, onDuplicate, onDelete, onMoveUp, onMoveDown,
    onAddRowToSection, onAddColumnToRow, onSplitColumn, onAddElementToColumn, onRegenerateMethod, onRegenerateElement,
  } = props
  if (node.type === 'method_block') {
    const theme = resolveTheme(BLOCK_DEFAULT_THEME[node.block.type], brand)
    const subSelectedField = subSelection?.methodId === node.id ? subSelection.field : null
    return (
      <NodeWrap
        id={node.id}
        kind="method"
        selected={selectedId === node.id}
        busy={busyId === node.id}
        onSelect={onSelect}
        bg={theme.bg}
        draggableId={`node:${node.id}`}
        onDuplicate={onDuplicate}
        onDelete={onDelete}
        onMoveUp={onMoveUp}
        onMoveDown={onMoveDown}
        onRegenerate={(directive) => onRegenerateMethod(node.id, directive)}
      >
        <BlockRender
          block={node.block}
          theme={theme}
          variant="editor"
          editor={{
            subSelectedField,
            onFieldClick: (field) => onSubSelect(node.id, field),
            fieldStyles: node.field_styles,
          }}
        />
      </NodeWrap>
    )
  }
  return (
    <SectionRender
      node={node}
      brand={brand}
      device={device}
      selectedId={selectedId}
      busyId={busyId}
      onSelect={onSelect}
      onChangeElement={onChangeElement}
      onChangeSection={onChangeSection}
      onChangeElementStyle={onChangeElementStyle}
      onDuplicate={onDuplicate}
      onDelete={onDelete}
      onMoveUp={onMoveUp}
      onMoveDown={onMoveDown}
      onAddRowToSection={onAddRowToSection}
      onAddColumnToRow={onAddColumnToRow}
      onSplitColumn={onSplitColumn}
      onAddElementToColumn={onAddElementToColumn}
      onRegenerateElement={onRegenerateElement}
    />
  )
}

function SectionRender({
  node: section,
  brand,
  device,
  selectedId,
  busyId,
  onSelect,
  onChangeElement,
  onChangeSection,
  onChangeElementStyle,
  onDuplicate,
  onDelete,
  onMoveUp,
  onMoveDown,
  onAddRowToSection,
  onAddColumnToRow,
  onSplitColumn,
  onAddElementToColumn,
  onRegenerateElement,
}: { node: Section } & Omit<Props, 'page' | 'onRegenerateMethod' | 'subSelection' | 'onSubSelect'>) {
  const style = section.style ?? {}
  const themeKey: SectionTheme = (style.theme as SectionTheme) ?? 'cream'
  const baseTheme = resolveTheme(themeKey, brand)
  const sectionBg =
    style.bg_kind === 'color' && style.bg_color ? style.bg_color :
    style.bg_kind === 'gradient' && style.bg_gradient_a && style.bg_gradient_b ? `linear-gradient(165deg, ${style.bg_gradient_a} 0%, ${style.bg_gradient_b} 100%)` :
    style.bg_kind === 'image' && style.bg_image_url ? `url(${style.bg_image_url}) center/cover` :
    baseTheme.bg
  const minHeight = style.min_height === 'full' ? '100vh' : style.min_height === 'half' ? '50vh' : 'auto'
  // Padding con auto-defaults inteligentes en móvil
  const sectionInnerStyle: React.CSSProperties = {
    ...resolveSectionPadding(style, device),
    ...resolveMargin(style, device),
    ...resolveBorder(style),
    ...resolveShadow(style),
    minHeight,
  }

  return (
    <NodeWrap
      id={section.id}
      kind="section"
      selected={selectedId === section.id}
      busy={busyId === section.id}
      onSelect={onSelect}
      bg={sectionBg}
      draggableId={`node:${section.id}`}
      onDuplicate={onDuplicate}
      onDelete={onDelete}
      onMoveUp={onMoveUp}
      onMoveDown={onMoveDown}
      paddingValue={device === 'mobile' ? (style.mobile?.padding ?? style.padding) : style.padding}
      onPaddingChange={(next) => onChangeSection(section.id, device === 'mobile' ? { mobilePadding: next } : { padding: next })}
    >
      <div style={sectionInnerStyle}>
        <div className={style.full_width ? 'w-full' : 'mx-auto max-w-6xl'}>
          {/* Drop zone antes de la primera fila */}
          <DropStripInline id={`drop:section-rows:before:${section.rows[0]?.id ?? ''}:in:${section.id}`} hidden={section.rows.length === 0} />

          {section.rows.map((row, idx) => (
            <div key={row.id}>
              <RowRender
                row={row}
                sectionId={section.id}
                theme={baseTheme}
                device={device}
                selectedId={selectedId}
                busyId={busyId}
                onSelect={onSelect}
                onChangeElement={onChangeElement}
                onChangeElementStyle={onChangeElementStyle}
                onDuplicate={onDuplicate}
                onDelete={onDelete}
                onAddColumnToRow={onAddColumnToRow}
                onSplitColumn={onSplitColumn}
                onAddElementToColumn={onAddElementToColumn}
                onRegenerateElement={onRegenerateElement}
              />
              <DropStripInline id={`drop:section-rows:after:${row.id}:in:${section.id}`} />
              {idx === section.rows.length - 1 && (
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); onAddRowToSection(section.id, 'end') }}
                  className="mt-2 w-full rounded-md border-2 border-dashed border-blue-200 bg-blue-50/50 py-2 text-[11px] font-bold text-blue-500 hover:border-blue-400 hover:bg-blue-50"
                >
                  + Añadir fila
                </button>
              )}
            </div>
          ))}

          {section.rows.length === 0 && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onAddRowToSection(section.id, 'end') }}
              className="w-full rounded-md border-2 border-dashed border-blue-200 bg-blue-50/50 py-6 text-[13px] font-bold text-blue-500 hover:border-blue-400 hover:bg-blue-50"
            >
              + Añadir primera fila
            </button>
          )}
        </div>
      </div>
    </NodeWrap>
  )
}

// ─── Row ────────────────────────────────────────────────────────────────────

function RowRender({
  row,
  sectionId,
  theme,
  device,
  selectedId,
  busyId,
  onSelect,
  onChangeElement,
  onChangeElementStyle,
  onDuplicate,
  onDelete,
  onAddColumnToRow,
  onSplitColumn,
  onAddElementToColumn,
  onRegenerateElement,
}: {
  row: Row
  sectionId: string
  theme: ResolvedTheme
} & Pick<Props, 'selectedId' | 'busyId' | 'device' | 'onSelect' | 'onChangeElement' | 'onChangeElementStyle' | 'onDuplicate' | 'onDelete' | 'onAddColumnToRow' | 'onSplitColumn' | 'onAddElementToColumn' | 'onRegenerateElement'>) {
  const style = row.style ?? {}
  const gap = style.gap ?? '24'
  const valign = style.vertical_align === 'center' ? 'items-center' : style.vertical_align === 'end' ? 'items-end' : 'items-start'
  const isSelected = selectedId === row.id
  const totalWidth = row.columns.reduce((acc, c) => acc + (c.style?.width ?? Math.floor(12 / Math.max(row.columns.length, 1))), 0)
  const rowSpacing = resolveRowSpacing(style, device)

  // En móvil: stack vertical (flex-col). En desktop: grid de 12 columnas.
  const layoutClasses = device === 'mobile'
    ? `flex flex-col ${valign}`
    : `grid grid-cols-12 ${valign}`

  return (
    <div
      data-row-id={row.id}
      onClick={(e) => { e.stopPropagation(); onSelect(row.id) }}
      className={`group/row relative ${layoutClasses} my-2 rounded transition-all ${isSelected ? 'outline outline-2 outline-blue-400 outline-offset-2' : 'hover:outline hover:outline-1 hover:outline-blue-200 hover:outline-offset-1'}`}
      style={{ gap: `${gap}px`, ...rowSpacing }}
    >
      <RowToolbar
        rowId={row.id}
        visible={isSelected}
        onDuplicate={() => onDuplicate(row.id)}
        onDelete={() => onDelete(row.id)}
      />

      {row.columns.map((col) => (
        <ColumnRender
          key={col.id}
          col={col}
          row={row}
          sectionId={sectionId}
          theme={theme}
          device={device}
          selectedId={selectedId}
          busyId={busyId}
          onSelect={onSelect}
          onChangeElement={onChangeElement}
          onChangeElementStyle={onChangeElementStyle}
          onDuplicate={onDuplicate}
          onDelete={onDelete}
          onSplitColumn={onSplitColumn}
          onAddElementToColumn={onAddElementToColumn}
          onRegenerateElement={onRegenerateElement}
        />
      ))}

      {device !== 'mobile' && totalWidth < 12 && (
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); onAddColumnToRow(row.id) }}
          className="col-span-1 flex items-center justify-center rounded border-2 border-dashed border-blue-200 bg-blue-50/30 text-[18px] font-bold text-blue-400 hover:border-blue-400 hover:bg-blue-50"
          title="Añadir columna"
        >
          +
        </button>
      )}
    </div>
  )
}

// ─── Column ─────────────────────────────────────────────────────────────────

function ColumnRender({
  col,
  row,
  sectionId,
  theme,
  device,
  selectedId,
  busyId,
  onSelect,
  onChangeElement,
  onChangeElementStyle,
  onDuplicate,
  onDelete,
  onSplitColumn,
  onAddElementToColumn,
  onRegenerateElement,
}: {
  col: Column
  row: Row
  sectionId: string
  theme: ResolvedTheme
} & Pick<Props, 'selectedId' | 'busyId' | 'device' | 'onSelect' | 'onChangeElement' | 'onChangeElementStyle' | 'onDuplicate' | 'onDelete' | 'onSplitColumn' | 'onAddElementToColumn' | 'onRegenerateElement'>) {
  // En móvil cada columna ocupa 12 grid units por defecto, salvo override explícito mobile_width.
  const desktopW = col.style?.width ?? Math.floor(12 / row.columns.length)
  const mobileW = col.style?.mobile_width ?? 12
  const colW = device === 'mobile' ? mobileW : desktopW
  const isSelected = selectedId === col.id
  const valign = col.style?.vertical_align === 'center' ? 'justify-center' : col.style?.vertical_align === 'end' ? 'justify-end' : 'justify-start'

  return (
    <div
      data-col-id={col.id}
      onClick={(e) => { e.stopPropagation(); onSelect(col.id) }}
      className={`group/col relative flex flex-col ${valign} ${isSelected ? 'outline outline-2 outline-purple-400 outline-offset-2 rounded' : 'hover:outline hover:outline-1 hover:outline-purple-200 hover:outline-offset-1 rounded'}`}
      style={{
        // En móvil cada columna ocupa el 100% (flex-col del padre); en desktop grid span.
        ...(device === 'mobile'
          ? { width: '100%' }
          : { gridColumn: `span ${Math.max(1, Math.min(12, colW))} / span ${Math.max(1, Math.min(12, colW))}` }),
        ...resolveColumnPadding(col.style),
      }}
    >
      <ColumnToolbar
        visible={isSelected}
        onSplit={() => onSplitColumn(col.id)}
        onDelete={() => onDelete(col.id)}
      />

      {/* Drop zone vacía o entre elementos */}
      {col.elements.length === 0 ? (
        <>
          <ColumnEmptyDrop colId={col.id} />
          <InsertSlot
            alwaysVisible
            hint="Insertar elemento"
            onInsert={(type) => onAddElementToColumn(col.id, type, 'end')}
          />
        </>
      ) : (
        <>
          <ElementDropStrip id={`drop:col-elements:before:${col.elements[0].id}:in:${col.id}`} />
          <InsertSlot
            hint="Insertar elemento"
            onInsert={(type) => onAddElementToColumn(col.id, type, 'before', col.elements[0].id)}
          />
          {col.elements.map((el, idx) => (
            <div key={el.id}>
              <ElementWrap
                id={el.id}
                selected={selectedId === el.id}
                busy={busyId === el.id}
                onSelect={onSelect}
                onDuplicate={() => onDuplicate(el.id)}
                onDelete={() => onDelete(el.id)}
                onRegenerate={(directive) => onRegenerateElement(el.id, directive)}
                paddingValue={device === 'mobile' ? (el.style?.mobile?.padding ?? el.style?.padding) : el.style?.padding}
                onPaddingChange={(next) => onChangeElementStyle(el.id, device === 'mobile' ? { mobilePadding: next } : { padding: next })}
              >
                <ElementRender
                  element={el}
                  theme={theme}
                  variant="editor"
                  device={device}
                  selected={selectedId === el.id}
                  onChange={(next) => onChangeElement(sectionId, row.id, col.id, next)}
                />
              </ElementWrap>
              <ElementDropStrip id={`drop:col-elements:after:${el.id}:in:${col.id}`} />
              <InsertSlot
                alwaysVisible={idx === col.elements.length - 1}
                hint={idx === col.elements.length - 1 ? 'Añadir elemento al final' : 'Insertar elemento'}
                onInsert={(type) => onAddElementToColumn(col.id, type, 'after', el.id)}
              />
            </div>
          ))}
        </>
      )}
    </div>
  )
}

// ─── Wraps con toolbars y drag handle ───────────────────────────────────────

function NodeWrap({ id, kind, selected, busy, onSelect, bg, draggableId, onDuplicate, onDelete, onRegenerate, onMoveUp, onMoveDown, paddingValue, onPaddingChange, children }: {
  id: string
  kind: 'section' | 'method'
  selected: boolean
  busy?: boolean
  onSelect: (id: string | null) => void
  bg: string
  draggableId: string
  onDuplicate: (id: string) => void
  onDelete: (id: string) => void
  onRegenerate?: (directive: string) => void
  onMoveUp?: (id: string) => void
  onMoveDown?: (id: string) => void
  paddingValue?: Spacing
  onPaddingChange?: (next: Spacing) => void
  children: React.ReactNode
}) {
  const { attributes, listeners, setNodeRef, isDragging, transform } = useDraggable({ id: draggableId })
  const [askOpen, setAskOpen] = useState(false)
  const [directive, setDirective] = useState('')
  const style: React.CSSProperties = transform
    ? { transform: CSS.Translate.toString(transform), opacity: isDragging ? 0.4 : 1 }
    : {}

  function submitAI() {
    onRegenerate?.(directive.trim())
    setAskOpen(false)
    setDirective('')
  }

  return (
    <section
      ref={setNodeRef}
      data-node-id={id}
      onClick={(e) => { e.stopPropagation(); onSelect(id) }}
      className={`group relative cursor-pointer ${selected ? 'ring-2 ring-inset ring-salvaje-deep' : 'hover:ring-1 hover:ring-inset hover:ring-salvaje-pale'} ${busy ? 'animate-pulse' : ''}`}
      style={{ background: bg, ...style }}
    >
      {/* Toolbar superior izquierda — etiqueta de tipo */}
      <div className={`pointer-events-none absolute left-3 top-3 z-20 flex items-center gap-1.5 transition-opacity ${selected || askOpen ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
        <button type="button" {...attributes} {...listeners}
          className="pointer-events-auto flex h-7 w-7 cursor-grab items-center justify-center rounded-md bg-white/95 text-[14px] font-bold text-neutral-700 shadow-md ring-1 ring-neutral-200 hover:bg-white active:cursor-grabbing"
          title="Arrastrar" onClick={(e) => e.stopPropagation()}>⠿</button>
        <span className="pointer-events-none rounded-md bg-white/95 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-neutral-700 shadow-md ring-1 ring-neutral-200">
          {kind === 'section' ? 'Sección' : 'Bloque'}
        </span>
      </div>

      {/* Toolbar superior derecha — IA + duplicar + borrar */}
      <div className={`pointer-events-none absolute right-3 top-3 z-20 flex flex-col items-end gap-1.5 transition-opacity ${selected || askOpen ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
        <div className="pointer-events-auto flex items-center gap-1">
          {kind === 'method' && onRegenerate && (
            <button type="button" disabled={busy}
              onClick={(e) => { e.stopPropagation(); setAskOpen((v) => !v) }}
              className="flex items-center gap-1 rounded-md bg-salvaje-deep px-3 py-1.5 text-[11px] font-bold text-cream shadow-md hover:bg-salvaje-mid disabled:opacity-50"
              title="Regenerar con IA">
              <span>✦</span>
              <span>{busy ? 'Generando…' : 'IA'}</span>
            </button>
          )}
          {onMoveUp && (
            <IconBtnFloating title="Mover arriba" onClick={(e) => { e.stopPropagation(); onMoveUp(id) }}>↑</IconBtnFloating>
          )}
          {onMoveDown && (
            <IconBtnFloating title="Mover abajo" onClick={(e) => { e.stopPropagation(); onMoveDown(id) }}>↓</IconBtnFloating>
          )}
          <IconBtnFloating title="Duplicar" onClick={(e) => { e.stopPropagation(); onDuplicate(id) }}>⧉</IconBtnFloating>
          <IconBtnFloating title="Eliminar" onClick={(e) => { e.stopPropagation(); onDelete(id) }} danger>🗑</IconBtnFloating>
        </div>
        {askOpen && kind === 'method' && (
          <div className="pointer-events-auto w-[300px] rounded-lg border bg-white p-3 shadow-xl" style={{ borderColor: '#D9CFBF' }} onClick={(e) => e.stopPropagation()}>
            <div className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-salvaje-mid">Pídele a la IA</div>
            <textarea autoFocus rows={3} value={directive} onChange={(e) => setDirective(e.target.value)}
              placeholder="Más urgencia · más cercano · acortar copy…"
              className="w-full resize-none rounded-md border border-neutral-200 bg-off-white px-2.5 py-2 text-[12.5px] text-neutral-900 focus:border-salvaje-deep focus:outline-none focus:ring-1 focus:ring-salvaje-deep"
              onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); submitAI() } }}
            />
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-[10px] text-neutral-400">⌘+↵ enviar</span>
              <div className="flex gap-1.5">
                <button type="button" onClick={() => onRegenerate?.('')} className="rounded-md border border-neutral-200 bg-cream px-3 py-1.5 text-[11px] font-bold text-neutral-700 hover:border-salvaje-deep">Solo regenerar</button>
                <button type="button" onClick={submitAI} className="rounded-md bg-salvaje-deep px-3 py-1.5 text-[11px] font-bold text-cream hover:bg-salvaje-mid">✦ Aplicar</button>
              </div>
            </div>
          </div>
        )}
      </div>

      {children}

      {/* Drag handles para padding (visibles cuando seleccionado) */}
      {kind === 'section' && onPaddingChange && (
        <SpacingHandles padding={paddingValue} onChange={onPaddingChange} visible={selected} />
      )}
    </section>
  )
}

function IconBtnFloating({ children, title, onClick, danger }: { children: React.ReactNode; title: string; onClick: (e: React.MouseEvent) => void; danger?: boolean }) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={`flex h-8 w-8 items-center justify-center rounded-md text-[13px] font-bold shadow-md ring-1 transition-colors ${danger ? 'bg-status-red text-white ring-status-red/20 hover:bg-status-red/80' : 'bg-white/95 text-neutral-700 ring-neutral-200 hover:bg-white'}`}
    >
      {children}
    </button>
  )
}

function RowToolbar({ rowId, visible, onDuplicate, onDelete }: { rowId: string; visible: boolean; onDuplicate: () => void; onDelete: () => void }) {
  const { attributes, listeners, setNodeRef } = useDraggable({ id: `node:${rowId}` })
  return (
    <div className={`pointer-events-none absolute -left-2 top-0 z-10 flex flex-col gap-1 transition-opacity ${visible ? 'opacity-100' : 'opacity-0 group-hover/row:opacity-100'}`}>
      <button ref={setNodeRef} type="button" {...attributes} {...listeners}
        className="pointer-events-auto flex h-7 w-7 cursor-grab items-center justify-center rounded-md bg-blue-500 text-[12px] font-bold text-white shadow active:cursor-grabbing"
        onClick={(e) => e.stopPropagation()} title="Arrastrar fila">⠿</button>
      <button type="button" onClick={(e) => { e.stopPropagation(); onDuplicate() }} className="pointer-events-auto flex h-7 w-7 items-center justify-center rounded-md bg-blue-500 text-[12px] font-bold text-white shadow hover:bg-blue-600" title="Duplicar fila">⧉</button>
      <button type="button" onClick={(e) => { e.stopPropagation(); onDelete() }} className="pointer-events-auto flex h-7 w-7 items-center justify-center rounded-md bg-status-red text-[12px] font-bold text-white shadow hover:bg-status-red/80" title="Borrar fila">🗑</button>
    </div>
  )
}

function ColumnToolbar({ visible, onSplit, onDelete }: { visible: boolean; onSplit: () => void; onDelete: () => void }) {
  return (
    <div className={`pointer-events-none absolute right-1 top-1 z-10 flex gap-1 transition-opacity ${visible ? 'opacity-100' : 'opacity-0 group-hover/col:opacity-100'}`}>
      <button type="button" onClick={(e) => { e.stopPropagation(); onSplit() }} className="pointer-events-auto flex h-6 w-6 items-center justify-center rounded-md bg-purple-500 text-[11px] font-bold text-white shadow hover:bg-purple-600" title="Dividir columna">⫶</button>
      <button type="button" onClick={(e) => { e.stopPropagation(); onDelete() }} className="pointer-events-auto flex h-6 w-6 items-center justify-center rounded-md bg-status-red text-[11px] font-bold text-white shadow hover:bg-status-red/80" title="Borrar columna">🗑</button>
    </div>
  )
}

function ElementWrap({ id, selected, busy, onSelect, onDuplicate, onDelete, onRegenerate, paddingValue, onPaddingChange, children }: {
  id: string
  selected: boolean
  busy?: boolean
  onSelect: (id: string | null) => void
  onDuplicate: () => void
  onDelete: () => void
  onRegenerate?: (directive: string) => void
  paddingValue?: Spacing
  onPaddingChange?: (next: Spacing) => void
  children: React.ReactNode
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: `node:${id}` })
  const [askOpen, setAskOpen] = useState(false)
  const [directive, setDirective] = useState('')
  const style: React.CSSProperties = transform
    ? { transform: CSS.Translate.toString(transform), opacity: isDragging ? 0.4 : 1, position: 'relative' }
    : { position: 'relative' }

  function submitAI() {
    onRegenerate?.(directive.trim())
    setAskOpen(false)
    setDirective('')
  }

  return (
    <div
      ref={setNodeRef}
      data-el-id={id}
      onClick={(e) => { e.stopPropagation(); onSelect(id) }}
      className={`group/el relative my-1 rounded ${selected ? 'ring-2 ring-salvaje-deep ring-offset-1' : 'hover:ring-1 hover:ring-salvaje-pale'} ${busy ? 'animate-pulse' : ''}`}
      style={style}
    >
      <div className={`pointer-events-none absolute -left-2 top-1 z-10 flex flex-col gap-1 transition-opacity ${selected ? 'opacity-100' : 'opacity-0 group-hover/el:opacity-100'}`}>
        <button type="button" {...attributes} {...listeners} onClick={(e) => e.stopPropagation()}
          className="pointer-events-auto flex h-7 w-7 cursor-grab items-center justify-center rounded-md bg-white text-[12px] font-bold text-neutral-700 shadow ring-1 ring-neutral-200 hover:bg-neutral-50 active:cursor-grabbing" title="Mover">⠿</button>
        <button type="button" onClick={(e) => { e.stopPropagation(); onDuplicate() }} className="pointer-events-auto flex h-7 w-7 items-center justify-center rounded-md bg-white text-[12px] font-bold text-neutral-700 shadow ring-1 ring-neutral-200 hover:bg-neutral-50" title="Duplicar">⧉</button>
        <button type="button" onClick={(e) => { e.stopPropagation(); onDelete() }} className="pointer-events-auto flex h-7 w-7 items-center justify-center rounded-md bg-status-red text-[12px] font-bold text-white shadow ring-1 ring-status-red/30 hover:bg-status-red/80" title="Borrar">🗑</button>
      </div>
      {onRegenerate && (
        <div className={`pointer-events-none absolute -right-2 top-1 z-10 flex flex-col items-end gap-1 transition-opacity ${selected || askOpen ? 'opacity-100' : 'opacity-0 group-hover/el:opacity-100'}`}>
          <button type="button" disabled={busy}
            onClick={(e) => { e.stopPropagation(); setAskOpen((v) => !v) }}
            className="pointer-events-auto flex items-center gap-1 rounded-md bg-salvaje-deep px-2.5 py-1 text-[11px] font-bold text-cream shadow ring-1 ring-salvaje-deep/20 hover:bg-salvaje-mid disabled:opacity-50"
            title="Regenerar con IA"><span>✦</span><span>{busy ? '…' : 'IA'}</span></button>
          {askOpen && (
            <div className="pointer-events-auto w-[280px] rounded-lg border bg-white p-3 shadow-xl" style={{ borderColor: '#D9CFBF' }} onClick={(e) => e.stopPropagation()}>
              <div className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-salvaje-mid">Pídele a la IA</div>
              <textarea autoFocus rows={2} value={directive} onChange={(e) => setDirective(e.target.value)}
                placeholder="Más urgencia · más corto · más cálido…"
                className="w-full resize-none rounded-md border border-neutral-200 bg-off-white px-2.5 py-2 text-[12px] text-neutral-900 focus:border-salvaje-deep focus:outline-none focus:ring-1 focus:ring-salvaje-deep"
                onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); submitAI() } }}
              />
              <div className="mt-2 flex items-center justify-end gap-1.5">
                <button type="button" onClick={submitAI} className="rounded-md bg-salvaje-deep px-3 py-1.5 text-[11px] font-bold text-cream hover:bg-salvaje-mid">✦ Aplicar</button>
              </div>
            </div>
          )}
        </div>
      )}
      {children}

      {/* Drag handles para padding (visibles cuando elemento seleccionado) */}
      {onPaddingChange && (
        <SpacingHandles padding={paddingValue} onChange={onPaddingChange} visible={selected} />
      )}
    </div>
  )
}

// ─── Drop zones ─────────────────────────────────────────────────────────────

function DropStrip({ id }: { id: string }) {
  const { setNodeRef, isOver } = useDroppable({ id })
  return (
    <div
      ref={setNodeRef}
      className={`flex items-center justify-center transition-all ${isOver ? 'h-12 bg-blue-100 text-[10px] font-bold uppercase tracking-[0.12em] text-blue-600' : 'h-3 text-transparent hover:h-6 hover:bg-blue-50'}`}
    >
      {isOver ? '↓ Soltar aquí ↓' : ''}
    </div>
  )
}

function DropStripInline({ id, hidden }: { id: string; hidden?: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id })
  if (hidden) return null
  return (
    <div
      ref={setNodeRef}
      className={`my-1 flex items-center justify-center rounded transition-all ${isOver ? 'h-10 bg-blue-100 text-[10px] font-bold text-blue-600' : 'h-2 text-transparent hover:h-5 hover:bg-blue-50'}`}
    >
      {isOver ? '↓ Soltar fila aquí' : ''}
    </div>
  )
}

function ElementDropStrip({ id }: { id: string }) {
  const { setNodeRef, isOver } = useDroppable({ id })
  return (
    <div
      ref={setNodeRef}
      className={`flex items-center justify-center transition-all ${isOver ? 'h-8 rounded bg-salvaje-faint text-[10px] font-bold text-salvaje-deep' : 'h-1.5 text-transparent hover:h-3 hover:bg-salvaje-faint/40'}`}
    >
      {isOver ? '↓ Soltar elemento aquí' : ''}
    </div>
  )
}

function ColumnEmptyDrop({ colId }: { colId: string }) {
  const { setNodeRef, isOver } = useDroppable({ id: `drop:col-elements:end::in:${colId}` })
  return (
    <div
      ref={setNodeRef}
      className={`flex min-h-[80px] items-center justify-center rounded-lg border-2 border-dashed text-[11px] transition-colors ${isOver ? 'border-salvaje-deep bg-salvaje-faint text-salvaje-deep' : 'border-blue-200 text-blue-400'}`}
    >
      {isOver ? '↓ Soltar elemento aquí' : 'Arrastra un elemento aquí'}
    </div>
  )
}

function EmptyDropZone() {
  const { setNodeRef, isOver } = useDroppable({ id: 'drop:page:end' })
  return (
    <div
      ref={setNodeRef}
      className={`flex min-h-[400px] items-center justify-center border-4 border-dashed transition-colors ${isOver ? 'border-blue-400 bg-blue-50' : 'border-neutral-200'}`}
    >
      <div className="text-center">
        <div className="text-[32px]">✦</div>
        <div className="mt-2 text-[14px] font-bold text-neutral-500">Arrastra un elemento o bloque aquí para empezar</div>
      </div>
    </div>
  )
}
