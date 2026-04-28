import type { EmailNode } from '../types'

interface Props {
  node: EmailNode
}

/**
 * Nodo disparador (top del canvas, estilo Systeme.io).
 * Color neutro, icono de rayo, descripción del trigger.
 */
export function TriggerNode({ node }: Props) {
  const label =
    node.trigger_kind === 'tag_assigned'
      ? `Etiqueta asignada${node.trigger_tag ? `: ${node.trigger_tag}` : ''}`
      : 'Lead registrado en landing'

  return (
    <div className="mx-auto w-full max-w-md rounded-[14px] border-2 border-dashed border-neutral-300 bg-cream px-5 py-4 text-center">
      <div className="mb-1 text-[10px] font-bold uppercase tracking-[0.12em] text-neutral-500">
        Disparador
      </div>
      <div className="flex items-center justify-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-sand text-[14px]">
          ⚡
        </span>
        <span className="text-[13px] font-bold text-neutral-900">{label}</span>
      </div>
    </div>
  )
}
