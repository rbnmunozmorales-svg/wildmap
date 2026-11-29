'use client'

import { useState, useTransition } from 'react'
import { guardarParte } from '../acciones'
import {
  CAMPOS,
  calcular,
  euros,
  hoyISO,
  leer,
  num,
  totales,
  type Parte as Fila,
} from '../calculos'

/**
 * LOS TRES NÚMEROS.
 *
 * Una pantalla, tres casillas, dos minutos. Y debajo, una sola frase
 * con lo que hay que hacer hoy, que casi siempre es no hacer nada.
 *
 * Lo que NO hay aquí, y no por descuido: quince métricas de Business
 * Manager. Quince campos se rellenan dos días y se abandonan al
 * tercero; tres se rellenan los veintiún días, y son los tres de los
 * que sale todo lo demás.
 */
export function Parte({
  partes,
  registrosPorDia,
  diasHastaEvento,
}: {
  partes: Fila[]
  registrosPorDia: Record<string, number>
  diasHastaEvento: number | null
}) {
  const hoy = hoyISO()
  const deHoy = partes.find((p) => p.fecha === hoy)

  const [valores, setValores] = useState({
    gasto: deHoy?.gasto != null ? String(deHoy.gasto) : '',
    visitas: deHoy?.visitas != null ? String(deHoy.visitas) : '',
    grupo: deHoy?.grupo != null ? String(deHoy.grupo) : '',
  })
  const [guardado, setGuardado] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pendiente, empezar] = useTransition()

  const aNumero = (v: string) => {
    const limpio = v.replace(/[^\d.,]/g, '').replace(/\./g, '').replace(',', '.')
    if (limpio === '') return null
    const n = Number(limpio)
    return Number.isFinite(n) ? n : null
  }

  const guardar = () => {
    setError(null)
    empezar(async () => {
      const r = await guardarParte(hoy, {
        gasto: aNumero(valores.gasto),
        visitas: aNumero(valores.visitas),
        grupo: aNumero(valores.grupo),
      })
      if (r.ok) setGuardado(true)
      else setError(r.error ?? 'No se pudo guardar')
    })
  }

  const mapa = new Map(Object.entries(registrosPorDia))
  const dias = calcular(partes, mapa)
  const t = totales(dias)
  const lectura = leer(dias, diasHastaEvento)
  const registrosHoy = registrosPorDia[hoy] ?? 0

  const colores = {
    calma: 'border-neutral-200 bg-cream',
    ojo: 'border-status-orange/40 bg-status-orange/5',
    bien: 'border-status-green/35 bg-status-green/5',
  }[lectura.tono]

  return (
    <div className="mx-auto max-w-[900px] px-5 py-6 sm:px-10 sm:py-10">
      <header className="mb-7">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          Bloque 7 · Captación
        </p>
        <h1 className="mt-2.5 text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-neutral-900">
          Los tres números
        </h1>
        <p className="mt-3 max-w-xl text-[13.5px] leading-[1.7] text-neutral-500">
          Cada día de campaña, a la misma hora, escribes tres números. Tardas dos
          minutos. Es el único momento del día en el que sabes si vas a llenar la
          sala o no, y mientras todavía se puede corregir.
        </p>
      </header>

      {/* LAS TRES CASILLAS */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[15px] font-bold text-neutral-900">Hoy</h2>
          <span className="text-[12px] text-neutral-400">
            {new Date().toLocaleDateString('es-ES', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}
          </span>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          {CAMPOS.map((c) => (
            <label key={c.id} className="block">
              <span className="block text-[11px] font-bold uppercase tracking-[0.12em] text-neutral-400">
                {c.etiqueta}
              </span>
              <span className="mt-1.5 flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-off-white px-3 py-2.5 focus-within:border-salvaje focus-within:bg-white">
                <input
                  inputMode="decimal"
                  value={valores[c.id]}
                  onChange={(e) => {
                    setValores({ ...valores, [c.id]: e.target.value.replace(/[^\d.,]/g, '') })
                    setGuardado(false)
                  }}
                  placeholder="0"
                  className="w-full bg-transparent text-right text-[19px] font-bold tabular-nums text-neutral-900 focus:outline-none"
                />
                {c.sufijo && <span className="text-[15px] text-neutral-400">{c.sufijo}</span>}
              </span>
              <span className="mt-1.5 block text-[11.5px] leading-[1.5] text-neutral-500">
                {c.donde}
              </span>
            </label>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-neutral-100 pt-4">
          <button
            type="button"
            onClick={guardar}
            disabled={pendiente || guardado}
            className="btn-primary btn-sm disabled:opacity-50"
          >
            {pendiente ? 'Guardando…' : guardado ? 'Guardado' : 'Guardar el parte'}
          </button>
          {/* Los registros no se escriben: ya están contados. */}
          <span className="text-[12.5px] text-neutral-500">
            Hoy se han registrado <strong className="text-neutral-900">{registrosHoy}</strong>{' '}
            {registrosHoy === 1 ? 'persona' : 'personas'}. Eso lo cuenta WildMap solo,
            no lo escribes tú.
          </span>
        </div>

        {error && <p className="mt-2 text-[12px] text-status-red">{error}</p>}
      </section>

      {/* LO QUE DICEN */}
      <section className={`mt-4 rounded-2xl border p-6 ${colores}`}>
        <p className="text-[10.5px] font-bold uppercase tracking-[0.2em] text-neutral-400">
          Lo que dicen hoy
        </p>
        <h2 className="mt-2 text-[19px] font-bold tracking-[-0.015em] text-neutral-900">
          {lectura.titulo}
        </h2>
        <p className="mt-2 max-w-2xl text-[13.5px] leading-[1.75] text-neutral-700">
          {lectura.cuerpo}
        </p>
      </section>

      {/* EL ACUMULADO */}
      {dias.length > 0 && (
        <section className="mt-4 grid gap-px overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-200 sm:grid-cols-4">
          <Dato etiqueta="Registrados" valor={num(t.registros)} />
          <Dato etiqueta="Invertido" valor={t.gasto > 0 ? euros(t.gasto, 2) : '—'} />
          <Dato
            etiqueta="Cada registro"
            valor={t.coste != null ? euros(t.coste, 2) : '—'}
          />
          <Dato
            etiqueta="En el grupo"
            valor={
              t.grupo != null
                ? `${num(t.grupo)}${t.enElGrupo != null ? ` · ${num(t.enElGrupo)} %` : ''}`
                : '—'
            }
          />
        </section>
      )}

      {/* EL DIARIO */}
      {dias.length > 0 && (
        <section className="mt-4 overflow-hidden rounded-2xl border border-neutral-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-[13px]">
              <thead>
                <tr className="border-b border-neutral-200 text-left text-[10.5px] uppercase tracking-[0.1em] text-neutral-400">
                  <th className="px-5 py-3 font-bold">Día</th>
                  <th className="px-3 py-3 text-right font-bold">Gasto</th>
                  <th className="px-3 py-3 text-right font-bold">Visitas</th>
                  <th className="px-3 py-3 text-right font-bold">Registros</th>
                  <th className="px-3 py-3 text-right font-bold">Por registro</th>
                  <th className="px-5 py-3 text-right font-bold">Se registran</th>
                </tr>
              </thead>
              <tbody>
                {[...dias].reverse().map((d) => (
                  <tr key={d.fecha} className="border-b border-neutral-100 last:border-0">
                    <td className="px-5 py-2.5 text-neutral-700">
                      {new Date(`${d.fecha}T12:00:00`).toLocaleDateString('es-ES', {
                        day: 'numeric',
                        month: 'short',
                      })}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-neutral-700">
                      {d.gasto != null ? euros(d.gasto, 2) : '—'}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-neutral-700">
                      {d.visitas != null ? num(d.visitas) : '—'}
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-neutral-900">
                      {num(d.registros)}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-neutral-700">
                      {d.coste != null ? euros(d.coste, 2) : '—'}
                    </td>
                    <td className="px-5 py-2.5 text-right tabular-nums text-neutral-700">
                      {d.conversion != null ? `${num(d.conversion, 1)} %` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <p className="mt-5 max-w-2xl text-[12.5px] leading-[1.7] text-neutral-500">
        Mirar todos los días no es tocar todos los días. Los tres primeros no se
        toca nada, pase lo que pase: la campaña está aprendiendo y cada cambio la
        devuelve a la casilla de salida. A partir del cuarto, tu referencia son
        tus propios tres primeros días, no los de nadie más.
      </p>
    </div>
  )
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div className="bg-white px-5 py-4">
      <span className="block text-[10.5px] font-bold uppercase tracking-[0.12em] text-neutral-400">
        {etiqueta}
      </span>
      <span className="mt-1 block text-[20px] font-bold tabular-nums tracking-[-0.02em] text-neutral-900">
        {valor}
      </span>
    </div>
  )
}
