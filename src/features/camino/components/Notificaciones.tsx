import Link from 'next/link'
import { Panel } from '@/shared/components/ui/Panel'

export interface Aviso {
  texto: string
  ruta?: string
  urgente?: boolean
}

/**
 * Panel verde. Lo comparten el punto actual y las notificaciones para
 * que se lean como un par, que es lo que son.
 */
export function PanelVerde({
  titulo,
  children,
}: {
  titulo: string
  children: React.ReactNode
}) {
  return (
    <Panel borde="verde" interior="px-8 py-7" className="h-full">
      <div className="flex h-full min-h-[230px] flex-col">
        <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-neutral-400">
          {titulo}
        </p>
        <div className="mt-5 flex-1">{children}</div>
      </div>
    </Panel>
  )
}

/**
 * LAS NOTIFICACIONES.
 *
 * No hay tabla de avisos ni nada que marcar como leído. Se calculan a
 * partir de lo que ya sabemos del lanzamiento: sin fecha de evento, sin
 * landing publicada, números sin apuntar, el ciclo por cerrar.
 *
 * Un aviso que se guarda hay que crearlo, marcarlo y limpiarlo, y a la
 * semana el panel enseña avisos de cosas ya resueltas. Calculado, un
 * aviso desaparece solo en cuanto dejas de necesitarlo.
 */
export function Notificaciones({ avisos }: { avisos: Aviso[] }) {
  if (!avisos.length) {
    return (
      <p className="text-[13.5px] leading-[1.7] text-neutral-400">
        Nada pendiente. Sigue por donde ibas.
      </p>
    )
  }

  return (
    <ul className="space-y-3.5">
      {avisos.map((a, i) => {
        const cuerpo = (
          <span className="flex items-start gap-3">
            <span
              aria-hidden
              className={`mt-[6px] h-[6px] w-[6px] flex-shrink-0 rounded-full ${
                a.urgente ? 'bg-metal-rojo' : 'bg-metal-oro'
              }`}
            />
            <span className="text-[13.5px] leading-[1.6] text-neutral-700">
              {a.texto}
            </span>
          </span>
        )
        return (
          <li key={i}>
            {a.ruta ? (
              <Link
                href={a.ruta}
                prefetch
                className="block transition-colors hover:text-salvaje"
              >
                {cuerpo}
              </Link>
            ) : (
              cuerpo
            )}
          </li>
        )
      })}
    </ul>
  )
}
