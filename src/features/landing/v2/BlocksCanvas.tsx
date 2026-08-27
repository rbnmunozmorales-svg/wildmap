'use client'

import { forwardRef, useState } from 'react'
import type { Block } from './schema'
import { BLOCK_REGISTRY } from './blockRegistry'
import { BLOCK_DEFAULT_THEME } from './themes'
import {
  resolveTheme,
  type BrandColors,
  type ResolvedTheme,
} from '../components/landingTheme'
import { BlockRender } from './BlockRender'

interface Props {
  blocks: Block[]
  brand: BrandColors
  activeId: string | null
  busyId: string | null
  onSelectBlock: (id: string) => void
  onEditBlock: (id: string) => void
  onRegenerateBlock: (id: string, directive?: string) => void
}

export const BlocksCanvas = forwardRef<HTMLDivElement, Props>(function BlocksCanvas(
  { blocks, brand, activeId, busyId, onSelectBlock, onEditBlock, onRegenerateBlock },
  ref
) {
  const fontFamily = `'${brand.font}', Lato, sans-serif`

  return (
    <div ref={ref} className="overflow-hidden rounded-[14px] border border-neutral-200 shadow-[0_1px_3px_rgba(36, 75, 75,0.04)]" style={{ fontFamily, background: '#0D1514' }}>
      {blocks.map((b) => {
        if (b.hidden) return null
        const theme = resolveTheme(BLOCK_DEFAULT_THEME[b.type], brand)
        return (
          <Frame
            key={b.id}
            block={b}
            theme={theme}
            isActive={activeId === b.id}
            isBusy={busyId === b.id}
            onSelect={onSelectBlock}
            onEdit={onEditBlock}
            onRegenerate={onRegenerateBlock}
          >
            <BlockRender block={b} theme={theme} variant="editor" />
          </Frame>
        )
      })}
      <div className="px-6 py-5 text-center text-[10px] uppercase tracking-[0.18em]" style={{ background: '#0D1514', color: 'rgba(253,250,247,0.40)' }}>
        Powered by Emprendimiento Salvaje
      </div>
    </div>
  )
})

function Frame({
  block,
  theme,
  isActive,
  isBusy,
  onSelect,
  onEdit,
  onRegenerate,
  children,
}: {
  block: Block
  theme: ResolvedTheme
  isActive: boolean
  isBusy: boolean
  onSelect: (id: string) => void
  onEdit: (id: string) => void
  onRegenerate: (id: string, directive?: string) => void
  children: React.ReactNode
}) {
  const meta = BLOCK_REGISTRY[block.type]
  const [askOpen, setAskOpen] = useState(false)
  const [directive, setDirective] = useState('')

  function submit() {
    onRegenerate(block.id, directive.trim() || undefined)
    setAskOpen(false)
    setDirective('')
  }

  // Padding mínimo: bloques estructurales pequeños no necesitan ocupar pantalla.
  const isCompact = block.type === 'spacer' || block.type === 'divider' || block.type === 'heading' || block.type === 'paragraph' || block.type === 'button' || block.type === 'image' || block.type === 'video' || block.type === 'quote' || block.type === 'bullets' || block.type === 'countdown'

  return (
    <div
      id={`block-${block.id}`}
      className={`group relative flex scroll-mt-4 flex-col justify-center overflow-hidden transition-shadow ${isActive ? 'ring-2 ring-inset' : ''}`}
      style={{
        background: theme.bg,
        minHeight: isCompact ? 'auto' : 'clamp(440px, 70vh, 760px)',
        ...(isActive && {
          ['--tw-ring-color' as string]: theme.isDark ? 'rgba(253,250,247,0.55)' : 'rgba(36, 75, 75,0.55)',
        }),
      }}
      onMouseEnter={() => onSelect(block.id)}
    >
      <div className={`pointer-events-none absolute right-3 top-3 z-10 flex flex-col items-end gap-1.5 transition-opacity ${isActive || askOpen ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-md border bg-cream px-2 py-1.5 shadow-md" style={{ borderColor: '#D9CFBF' }}>
          <span className="flex h-5 w-5 items-center justify-center rounded text-[11px] font-black" style={{ background: '#244B4B', color: '#FDFAF7' }}>
            {meta.icon}
          </span>
          <span className="mr-1 text-[10px] font-bold uppercase tracking-[0.08em] text-neutral-700">{meta.label}</span>
          <button type="button" onClick={(e) => { e.stopPropagation(); onEdit(block.id) }} className="rounded border border-neutral-200 bg-cream px-2 py-0.5 text-[10px] font-bold text-neutral-700 hover:border-salvaje-deep hover:bg-salvaje-faint hover:text-salvaje-deep">
            Editar
          </button>
          {meta.aiRegenerable && (
            <button type="button" onClick={(e) => { e.stopPropagation(); setAskOpen((v) => !v) }} disabled={isBusy} className="rounded border bg-salvaje-faint px-2 py-0.5 text-[10px] font-bold text-salvaje-deep hover:bg-salvaje-pale disabled:opacity-50" style={{ borderColor: '#C5DCDC' }}>
              {isBusy ? '…' : askOpen ? 'Cerrar' : '✦ IA'}
            </button>
          )}
        </div>

        {askOpen && !isBusy && meta.aiRegenerable && (
          <div className="pointer-events-auto w-[280px] rounded-md border bg-cream p-2.5 shadow-lg" style={{ borderColor: '#D9CFBF' }}>
            <textarea
              autoFocus
              value={directive}
              onChange={(e) => setDirective(e.target.value)}
              placeholder="Pídele a la IA: más urgencia · más cercano · acortar copy…"
              rows={2}
              className="w-full resize-none rounded border border-neutral-200 bg-off-white px-2 py-1.5 text-[12px] text-neutral-900 focus:border-salvaje-deep focus:outline-none focus:ring-1 focus:ring-salvaje-deep"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault()
                  submit()
                }
              }}
            />
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <span className="text-[9.5px] text-neutral-400">⌘+↵</span>
              <div className="flex gap-1.5">
                <button type="button" onClick={() => onRegenerate(block.id)} className="rounded border border-neutral-200 bg-cream px-2 py-0.5 text-[10px] font-bold text-neutral-700 hover:border-salvaje-deep hover:bg-salvaje-faint hover:text-salvaje-deep">
                  Solo regenerar
                </button>
                <button type="button" onClick={submit} className="rounded border bg-salvaje-deep px-2 py-0.5 text-[10px] font-bold text-cream hover:bg-salvaje-mid" style={{ borderColor: '#244B4B' }}>
                  ✦ Aplicar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className={isCompact ? 'px-6 py-8 sm:px-10 sm:py-10' : 'px-6 py-12 sm:px-10 sm:py-16'}>
        {children}
      </div>
    </div>
  )
}
