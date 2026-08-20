'use client'

import { useState } from 'react'
import type { EmailNode } from '../types'

interface Props {
  node: EmailNode
  onClick: () => void
  onDuplicate: () => void
  onDelete: () => void
  onMoveUp: () => void
  onMoveDown: () => void
}

/**
 * Nodo de envío. Fondo color marca, icono ✈️ blanco. Muestra asunto + preview.
 * Al hover, toolbar flotante: ↑ ↓ ⧉ 🗑.
 * Click → abre EmailEditor (gestionado por el padre).
 */
export function SendNode({
  node,
  onClick,
  onDuplicate,
  onDelete,
  onMoveUp,
  onMoveDown,
}: Props) {
  const [hover, setHover] = useState(false)

  const subject = node.subject ?? 'Sin asunto'
  const preview = stripHtml(node.body_html ?? '').slice(0, 90)

  return (
    <div
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onClick={onClick}
      className="group relative mx-auto w-full max-w-md cursor-pointer rounded-[14px] bg-salvaje-deep px-5 py-4 text-cream shadow-[0_4px_16px_rgba(36, 75, 75,0.18)] transition-all hover:-translate-y-0.5 hover:bg-salvaje-mid hover:shadow-[0_8px_24px_rgba(36, 75, 75,0.28)]"
    >
      {/* Toolbar flotante (hover) */}
      {hover && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute -right-2 -top-2 z-10 flex gap-1 rounded-full border border-neutral-200 bg-cream px-1 py-1 shadow-md"
        >
          <ToolbarBtn title="Mover arriba" onClick={onMoveUp}>
            ↑
          </ToolbarBtn>
          <ToolbarBtn title="Mover abajo" onClick={onMoveDown}>
            ↓
          </ToolbarBtn>
          <ToolbarBtn title="Duplicar" onClick={onDuplicate}>
            ⧉
          </ToolbarBtn>
          <ToolbarBtn title="Eliminar" onClick={onDelete} danger>
            🗑
          </ToolbarBtn>
        </div>
      )}

      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-cream/15 text-[16px]">
          ✈
        </span>
        <div className="flex-1 min-w-0">
          <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.1em] text-cream/70">
            Email
          </p>
          <h4 className="truncate text-[14px] font-black leading-tight">
            {subject}
          </h4>
          <p className="mt-1 line-clamp-2 text-[11.5px] text-cream/75">
            {preview || 'Sin contenido aún'}
          </p>
          {node.status === 'sent' && (
            <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.06em] text-cream/60">
              ✓ Enviado
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

function ToolbarBtn({
  children,
  title,
  onClick,
  danger,
}: {
  children: React.ReactNode
  title: string
  onClick: () => void
  danger?: boolean
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      className={`flex h-7 w-7 items-center justify-center rounded-full text-[12px] font-bold transition-colors ${
        danger
          ? 'text-status-red hover:bg-status-red-bg'
          : 'text-neutral-700 hover:bg-sand'
      }`}
    >
      {children}
    </button>
  )
}

function stripHtml(html: string): string {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/g, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
