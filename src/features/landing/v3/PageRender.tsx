'use client'

import { useEffect, useState } from 'react'
import type { Page, PageNode, Section, Element } from './schema'
import {
  resolveTheme,
  type BrandColors,
  type ResolvedTheme,
  type SectionTheme,
} from '../components/landingTheme'
import { BlockRender } from '../v2/BlockRender'
import { BLOCK_DEFAULT_THEME } from '../v2/themes'
import { ElementRender } from './ElementRender'
import { resolvePadding, resolveMargin, resolveBorder, resolveShadow, resolveRowSpacing, resolveColumnPadding, resolveSectionPadding, isHidden, type Device } from './styleHelpers'

/** Hook para detectar si el viewport actual es móvil. */
function useDeviceFromViewport(): Device {
  const [device, setDevice] = useState<Device>('desktop')
  useEffect(() => {
    const mql = window.matchMedia('(max-width: 640px)')
    const update = () => setDevice(mql.matches ? 'mobile' : 'desktop')
    update()
    mql.addEventListener('change', update)
    return () => mql.removeEventListener('change', update)
  }, [])
  return device
}

export interface PageRenderProps {
  page: Page
  brand: BrandColors
  variant: 'editor' | 'public'
  selectedId?: string | null
  onSelect?: (id: string | null) => void
  onChangeElement?: (sectionId: string, rowId: string, columnId: string, element: Element) => void
  slug?: string
  /** Override del device (si no se pasa y variant='public', se detecta del viewport). */
  device?: Device
}

export function PageRender({ page, brand, variant, selectedId, onSelect, onChangeElement, slug, device: deviceProp }: PageRenderProps) {
  const detected = useDeviceFromViewport()
  const device = deviceProp ?? (variant === 'public' ? detected : 'desktop')
  return (
    <div className="flex flex-col">
      {page.map((node) => (
        <PageNodeRender
          key={node.id}
          node={node}
          brand={brand}
          variant={variant}
          device={device}
          selectedId={selectedId}
          onSelect={onSelect}
          onChangeElement={onChangeElement}
          slug={slug}
        />
      ))}
    </div>
  )
}

function PageNodeRender({ node, brand, variant, device, selectedId, onSelect, onChangeElement, slug }: { node: PageNode; device: Device } & Omit<PageRenderProps, 'page' | 'device'>) {
  if (isHidden(node.type === 'section' ? node.style : undefined, device)) return null
  if (node.type === 'method_block') {
    const theme = resolveTheme(BLOCK_DEFAULT_THEME[node.block.type], brand)
    const isSelected = selectedId === node.id
    return (
      <SelectableWrap variant={variant} id={node.id} isSelected={isSelected} onSelect={onSelect} bg={theme.bg}>
        <BlockRender block={node.block} theme={theme} variant={variant} slug={slug} />
      </SelectableWrap>
    )
  }
  // section
  return (
    <SectionRender
      section={node}
      brand={brand}
      variant={variant}
      device={device}
      selectedId={selectedId}
      onSelect={onSelect}
      onChangeElement={onChangeElement}
      slug={slug}
    />
  )
}

function SectionRender({ section, brand, variant, device, selectedId, onSelect, onChangeElement, slug }: { section: Section; device: Device } & Omit<PageRenderProps, 'page' | 'device'>) {
  const style = section.style ?? {}
  const themeKey: SectionTheme = (style.theme as SectionTheme) ?? 'cream'
  const baseTheme = resolveTheme(themeKey, brand)

  const sectionBg =
    style.bg_kind === 'color' && style.bg_color ? style.bg_color :
    style.bg_kind === 'gradient' && style.bg_gradient_a && style.bg_gradient_b ? `linear-gradient(165deg, ${style.bg_gradient_a} 0%, ${style.bg_gradient_b} 100%)` :
    style.bg_kind === 'image' && style.bg_image_url ? `url(${style.bg_image_url}) center/cover` :
    baseTheme.bg

  const minHeight =
    style.min_height === 'full' ? '100vh' :
    style.min_height === 'half' ? '50vh' :
    'auto'

  const sectionInner: React.CSSProperties = {
    ...resolveSectionPadding(style, device),
    ...resolveMargin(style, device),
    ...resolveBorder(style),
    ...resolveShadow(style),
    minHeight,
  }

  const isSelected = selectedId === section.id

  return (
    <SelectableWrap variant={variant} id={section.id} isSelected={isSelected} onSelect={onSelect} bg={sectionBg}>
      <div style={sectionInner}>
        <div className={style.full_width ? 'w-full' : 'mx-auto max-w-6xl'}>
          {section.rows.map((row) => (
            <RowRender
              key={row.id}
              row={row}
              sectionId={section.id}
              theme={baseTheme}
              variant={variant}
              device={device}
              selectedId={selectedId}
              onSelect={onSelect}
              onChangeElement={onChangeElement}
              slug={slug}
            />
          ))}
        </div>
      </div>
    </SelectableWrap>
  )
}

function RowRender({ row, sectionId, theme, variant, device, selectedId, onSelect, onChangeElement, slug }: {
  row: import('./schema').Row
  sectionId: string
  theme: ResolvedTheme
  variant: 'editor' | 'public'
  device: Device
  selectedId?: string | null
  onSelect?: (id: string | null) => void
  onChangeElement?: PageRenderProps['onChangeElement']
  slug?: string
}) {
  const style = row.style ?? {}
  if (isHidden(style, device)) return null
  const gap = style.gap ?? '24'
  const valign = style.vertical_align === 'center' ? 'items-center' : style.vertical_align === 'end' ? 'items-end' : 'items-start'
  const isSelected = selectedId === row.id
  const rowSpacing = resolveRowSpacing(style, device)

  return (
    <div
      data-row-id={row.id}
      onClick={(e) => {
        if (variant !== 'editor') return
        e.stopPropagation()
        onSelect?.(row.id)
      }}
      className={`grid grid-cols-12 ${valign} ${variant === 'editor' && isSelected ? 'outline outline-2 outline-blue-400 outline-offset-2 rounded' : variant === 'editor' ? 'hover:outline hover:outline-1 hover:outline-blue-200 hover:outline-offset-2 rounded' : ''}`}
      style={{ gap: `${gap}px`, ...rowSpacing }}
    >
      {row.columns.map((col) => {
        const desktopW = col.style?.width ?? Math.floor(12 / row.columns.length)
        const mobileW = col.style?.mobile_width ?? 12
        const colW = device === 'mobile' ? mobileW : desktopW
        const colSelected = selectedId === col.id
        return (
          <div
            key={col.id}
            data-col-id={col.id}
            onClick={(e) => {
              if (variant !== 'editor') return
              e.stopPropagation()
              onSelect?.(col.id)
            }}
            className={`flex flex-col ${variant === 'editor' && colSelected ? 'outline outline-2 outline-purple-400 outline-offset-2 rounded' : ''}`}
            style={{
              gridColumn: `span ${Math.max(1, Math.min(12, colW))} / span ${Math.max(1, Math.min(12, colW))}`,
              ...resolveColumnPadding(col.style),
            }}
          >
            {col.elements.length === 0 && variant === 'editor' && (
              <div className="rounded-lg border-2 border-dashed border-blue-200 py-6 text-center text-[11px] text-blue-400">
                Arrastra un elemento aquí
              </div>
            )}
            {col.elements.map((el) => {
              if (isHidden(el.style, device)) return null
              const elSelected = selectedId === el.id
              return (
                <div
                  key={el.id}
                  data-el-id={el.id}
                  onClick={(e) => {
                    if (variant !== 'editor') return
                    e.stopPropagation()
                    onSelect?.(el.id)
                  }}
                  className={variant === 'editor' ? `relative ${elSelected ? 'ring-2 ring-salvaje-deep ring-offset-2 rounded' : 'hover:ring-1 hover:ring-salvaje-pale rounded'}` : ''}
                >
                  <ElementRender
                    element={el}
                    theme={theme}
                    variant={variant}
                    device={device}
                    selected={elSelected}
                    onChange={(next) => onChangeElement?.(sectionId, row.id, col.id, next)}
                    slug={slug}
                  />
                </div>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}

function SelectableWrap({ variant, id, isSelected, onSelect, bg, children }: {
  variant: 'editor' | 'public'
  id: string
  isSelected: boolean
  onSelect?: (id: string | null) => void
  bg: string
  children: React.ReactNode
}) {
  if (variant !== 'editor') {
    return <section style={{ background: bg }}>{children}</section>
  }
  return (
    <section
      data-node-id={id}
      onClick={(e) => {
        e.stopPropagation()
        onSelect?.(id)
      }}
      className={`group relative cursor-pointer ${isSelected ? 'ring-2 ring-inset ring-salvaje-deep' : 'hover:ring-1 hover:ring-inset hover:ring-salvaje-pale'}`}
      style={{ background: bg }}
    >
      {children}
    </section>
  )
}
