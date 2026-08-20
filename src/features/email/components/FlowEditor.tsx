'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { TriggerNode } from './TriggerNode'
import { WaitNode } from './WaitNode'
import { SendNode } from './SendNode'
import { InsertButton } from './InsertButton'
import { EmailEditor } from './EmailEditor'
import {
  deleteNode,
  duplicateNode,
  moveNode,
} from '../services/emailFlow'
import type { EmailFlow, EmailNode } from '../types'

interface Props {
  flow: EmailFlow
  nodes: EmailNode[]
  /** event_date del lanzamiento (ISO) para mostrar fechas reales en WaitNode. */
  eventDate: string | null
}

/**
 * Canvas vertical infinito estilo Systeme.io. Renderiza:
 *   Trigger (top)
 *     ↓
 *   [Wait]
 *     ↓ + (insert)
 *   [Send]   ← click abre EmailEditor
 *     ↓ + (insert)
 *   ...
 *
 * Botón "+" entre nodos inserta wait o send. Cada Send tiene toolbar al
 * hover con duplicar/eliminar/mover.
 */
export function FlowEditor({ flow, nodes, eventDate }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [openNodeId, setOpenNodeId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Particionar trigger vs body
  const triggerNodes = nodes.filter((n) => n.type === 'trigger')
  const bodyNodes = nodes.filter((n) => n.type !== 'trigger').slice().sort(
    (a, b) => a.position - b.position
  )

  const openNode = bodyNodes.find((n) => n.id === openNodeId) ?? null

  function dispatchAction(
    fn: () => Promise<{ success: boolean; error?: string }>
  ) {
    setError(null)
    startTransition(async () => {
      const res = await fn()
      if (!res.success) setError(res.error ?? 'Error')
      router.refresh()
    })
  }

  /** Posición a usar para insertar después de un nodo dado. */
  function nextPositionAfter(node: EmailNode): number {
    return node.position + 1
  }

  /** Posición para insertar al principio (justo después del trigger). */
  const firstInsertPosition = triggerNodes.length > 0 ? 1 : 0

  return (
    <>
      {/* Header con back + nombre + status */}
      <div className="mb-4 flex items-center justify-between gap-3 rounded-[14px] border border-neutral-200 bg-cream px-5 py-3">
        <div className="flex items-center gap-3">
          <Link
            href="/email"
            className="flex h-8 w-8 items-center justify-center rounded-md text-[16px] text-neutral-500 hover:bg-sand hover:text-salvaje-deep"
            title="Volver a flujos"
          >
            ←
          </Link>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-salvaje-mid">
              Editor de flujo
            </p>
            <h2 className="text-[16px] font-black text-salvaje-deep">{flow.name}</h2>
          </div>
        </div>
        <span
          className={`rounded-full border px-3 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.06em] ${
            flow.status === 'active'
              ? 'border-status-green/40 bg-status-green-bg text-status-green'
              : 'border-neutral-200 bg-sand text-neutral-500'
          }`}
        >
          {flow.status === 'active' ? '● Activo' : '⏸ Pausado'}
        </span>
      </div>

      {error && (
        <div className="mb-4 rounded-[10px] border border-status-red/30 bg-status-red-bg px-3.5 py-2 text-[12px] text-status-red">
          {error}
        </div>
      )}

      {/* Canvas vertical */}
      <div className="group/canvas relative mx-auto flex max-w-3xl flex-col items-stretch gap-0 rounded-[14px] border border-neutral-200 bg-off-white px-4 py-8">
        {/* Trigger nodes */}
        {triggerNodes.map((t) => (
          <div key={t.id}>
            <TriggerNode node={t} />
            <Connector />
          </div>
        ))}

        {/* Insert antes del primer nodo body */}
        <InsertButton flowId={flow.id} atPosition={firstInsertPosition} />
        {bodyNodes.length > 0 && <Connector />}

        {/* Body nodes */}
        {bodyNodes.map((n, idx) => {
          const last = idx === bodyNodes.length - 1
          return (
            <div key={n.id}>
              {n.type === 'wait' ? (
                <WaitNode
                  node={n}
                  eventDate={eventDate}
                  onDelete={() => dispatchAction(() => deleteNode(n.id))}
                />
              ) : (
                <SendNode
                  node={n}
                  onClick={() => setOpenNodeId(n.id)}
                  onDuplicate={() => dispatchAction(() => duplicateNode(n.id).then((r) => ({ success: r.success, error: r.error })))}
                  onDelete={() => {
                    if (!confirm('¿Eliminar este email?')) return
                    dispatchAction(() => deleteNode(n.id))
                  }}
                  onMoveUp={() => dispatchAction(() => moveNode(n.id, -1))}
                  onMoveDown={() => dispatchAction(() => moveNode(n.id, 1))}
                />
              )}
              <Connector />
              <InsertButton flowId={flow.id} atPosition={nextPositionAfter(n)} />
              {!last && <Connector />}
            </div>
          )
        })}

        {bodyNodes.length === 0 && (
          <div className="mx-auto mt-4 max-w-md rounded-[12px] border-2 border-dashed border-neutral-200 bg-cream p-6 text-center text-[12.5px] text-neutral-500">
            Aún no hay emails en este flujo.<br />
            Pulsa el <strong>"+"</strong> de arriba para añadir uno, o usa
            <strong> "Generar flujo completo con IA"</strong> en la pantalla principal.
          </div>
        )}
      </div>

      {/* Drawer EmailEditor */}
      <EmailEditor
        open={openNode !== null}
        node={openNode}
        phase={flow.phase}
        onClose={() => setOpenNodeId(null)}
      />

      {isPending && (
        <div className="pointer-events-none fixed bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-cream px-3 py-1 text-[11px] font-bold text-salvaje-deep shadow-md">
          Actualizando…
        </div>
      )}
    </>
  )
}

function Connector() {
  return <div className="mx-auto my-1 h-6 w-px bg-neutral-300" />
}
