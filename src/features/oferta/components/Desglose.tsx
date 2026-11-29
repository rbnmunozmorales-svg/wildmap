import { anclaje, euros, type Partida } from '../precios'
import { PrecioReal } from './PrecioReal'

/**
 * EL DESGLOSE Y LOS TRES PRECIOS (paso 7).
 *
 * Aquí no se escribe casi nada: se mira. Los entregables y los bonus
 * vienen de los pasos 5 y 6 con su precio, se suman solos, y lo único
 * que se rellena es lo que cuesta de verdad.
 *
 * Los tres precios hacen tres trabajos distintos. El total dice cuánto
 * vale todo lo que entrega. El mismo total sin los bonus, tachado
 * detrás, dice que los bonus entran igual. Y el tercero, el de verdad,
 * cae después de los dos anteriores, que es lo que lo hace parecer
 * pequeño.
 *
 * Es un componente de servidor a propósito: así, en cuanto se guarda un
 * precio arriba, esta tabla ya sale con la cuenta nueva.
 */
export function Desglose({
  launchId,
  ancla,
  numero,
  entregables,
  bonus,
  precio,
}: {
  launchId: string
  /** El ancla a la que salta el aviso del final de la página. */
  ancla: string
  numero: number
  entregables: Partida[]
  bonus: Partida[]
  precio: number | null
}) {
  const a = anclaje(entregables, bonus, precio)
  const hayAlgo = entregables.length > 0 || bonus.length > 0

  return (
    <article id={ancla} className="block-card scroll-mt-24">
      <header className="block-head">
        <div className="flex items-start gap-2.5">
          <span className="block-num">{numero}</span>
          <div className="min-w-0">
            <span className="block-name">Desglose de entregables con precios</span>
            <p className="mt-1 text-[12px] font-normal normal-case leading-[1.5] tracking-normal text-nivel-marca-light">
              Se suma solo con lo que has puesto arriba. Tú solo escribes lo que
              cuesta de verdad.
            </p>
          </div>
        </div>
      </header>

      <div className="block-body">
        {!hayAlgo ? (
          <p className="text-[13px] italic text-neutral-400">
            Rellena antes los entregables y los bonus, con su precio cada uno.
          </p>
        ) : (
          <>
            <ul className="space-y-0">
              {entregables.map((p, i) => (
                <Linea key={`e${i}`} p={p} />
              ))}
              {bonus.map((p, i) => (
                <Linea key={`b${i}`} p={p} bonus />
              ))}
            </ul>

            <div className="mt-3 space-y-2 border-t-2 border-neutral-900 pt-3">
              <Cuenta
                etiqueta="Valor total, con los bonus"
                nota="El precio de anclaje. Es el primero que se tacha."
                valor={euros(a.total)}
                fuerte
              />
              <Cuenta
                etiqueta="Solo los entregables, sin los bonus"
                nota="El segundo precio. Al tacharlo, los bonus se quedan dentro igual."
                valor={euros(a.intermedio)}
              />
            </div>

            <div className="mt-4 rounded-xl border border-nivel-marca-light/50 bg-nivel-marca-faint p-4">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-nivel-marca-deep">
                Lo que cuesta de verdad
              </h3>
              <p className="mb-3 mt-1 text-[12.5px] leading-[1.55] text-neutral-600">
                El tercer precio, el que se queda en pantalla. Se dice después de
                los otros dos, nunca antes.
              </p>
              <PrecioReal launchId={launchId} inicial={precio} />
            </div>

            {a.completo ? (
              <p className="mt-3 text-[12px] text-status-green">
                Listo. Con esto se montan las dos diapositivas del anclaje:{' '}
                {euros(a.total)} → {euros(a.intermedio)} → {euros(a.real!)}.
              </p>
            ) : (
              <p className="mt-3 text-[12px] text-status-orange">
                Mientras falte algún precio, esas dos diapositivas no se crean.
                Preferimos no ponerlas antes que poner una cifra a medias
                delante de la sala.
              </p>
            )}
          </>
        )}
      </div>
    </article>
  )
}

function Linea({ p, bonus }: { p: Partida; bonus?: boolean }) {
  return (
    <li className="flex items-baseline gap-3 border-b border-dotted border-neutral-200 py-2">
      <span className="text-[13.5px] text-neutral-800">
        {bonus && (
          <span className="mr-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-nivel-marca-deep">
            Bonus
          </span>
        )}
        {p.titulo}
      </span>
      <span className="flex-1" />
      <span
        className={`shrink-0 text-[13.5px] tabular-nums ${
          p.precio == null ? 'text-status-orange' : 'font-semibold text-neutral-900'
        }`}
      >
        {p.precio == null ? 'sin precio' : euros(p.precio)}
      </span>
    </li>
  )
}

function Cuenta({
  etiqueta,
  nota,
  valor,
  fuerte,
}: {
  etiqueta: string
  nota: string
  valor: string
  fuerte?: boolean
}) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <div className="min-w-0 flex-1">
        <span
          className={`block ${fuerte ? 'text-[14px] font-bold' : 'text-[13.5px] font-semibold'} text-neutral-900`}
        >
          {etiqueta}
        </span>
        <span className="block text-[12px] leading-[1.5] text-neutral-500">{nota}</span>
      </div>
      <span
        className={`shrink-0 tabular-nums line-through decoration-[1.5px] ${
          fuerte ? 'text-[20px] font-bold' : 'text-[17px] font-semibold'
        } text-neutral-400`}
      >
        {valor}
      </span>
    </div>
  )
}
