import { getResultados, resumir, type ResultadoLanzamiento } from '@/features/resultados/services/resultadosService'

const eur = (n: number | null) =>
  n === null || n === undefined
    ? '—'
    : new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 }).format(n) + ' €'

const num = (n: number | null) =>
  n === null || n === undefined ? '—' : new Intl.NumberFormat('es-ES').format(n)

const pct = (n: number | null) =>
  n === null || n === undefined ? '—' : n.toLocaleString('es-ES', { maximumFractionDigits: 1 }) + ' %'

const veces = (n: number | null) =>
  n === null || n === undefined ? '—' : n.toLocaleString('es-ES', { maximumFractionDigits: 2 }) + 'x'

const mes = (f: string | null) => {
  if (!f) return '—'
  return new Date(f).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })
}

function Cifra({
  etiqueta,
  valor,
  apoyo,
  metal,
}: {
  etiqueta: string
  valor: string
  apoyo?: string
  /** El verde metalizado, para la cifra que manda. */
  metal?: boolean
}) {
  return (
    <div className="rounded-xl border border-neutral-200 bg-cream p-4">
      <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
        {etiqueta}
      </div>
      <div
        className={`mt-1.5 text-[26px] font-bold leading-none ${
          metal
            ? 'bg-verde-tinta bg-clip-text text-transparent'
            : 'text-neutral-900'
        }`}
      >
        {valor}
      </div>
      {apoyo && <div className="mt-1.5 text-[11.5px] text-neutral-500">{apoyo}</div>}
    </div>
  )
}

export default async function ResultadosPage() {
  const resultados = await getResultados()
  const total = resumir(resultados)
  const enCurso = resultados.filter((r) => r.estado === 'en_curso')
  const cerrados = resultados.filter((r) => r.estado === 'cerrado')

  if (resultados.length === 0) {
    return (
      <div className="mx-auto max-w-2xl rounded-xl border border-neutral-200 bg-cream p-8 text-center">
        <h1 className="text-xl font-bold text-neutral-900">Todavía no hay resultados</h1>
        <p className="mx-auto mt-3 max-w-md text-[14px] leading-relaxed text-neutral-600">
          Aquí verás los números de cada lanzamiento que hagas. Mientras tanto,
          lo que manda es el objetivo que declares, no una predicción.
        </p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl space-y-7">
      {/* ---- Lo acumulado ---- */}
      <section>
        <h2 className="mb-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-500">
          Lo que llevas · {total.lanzamientos} lanzamientos cerrados
        </h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
          <Cifra etiqueta="Facturado" valor={eur(total.facturado)} apoyo={`${total.ventas} ventas`} />
          <Cifra
            etiqueta="Invertido"
            valor={eur(total.invertido)}
            apoyo={
              total.costeCliente
                ? `${eur(total.costeCliente)} por cliente`
                : 'en publicidad'
            }
          />
          <Cifra
            etiqueta="Retorno"
            valor={veces(total.roas)}
            apoyo="por cada euro invertido"
          />
          <Cifra etiqueta="Personas captadas" valor={num(total.leads)} apoyo="registros a eventos" />
          <Cifra
            etiqueta="Beneficio"
            valor={eur(total.beneficio)}
            apoyo="facturado menos publicidad"
            metal
          />
        </div>
      </section>

      {/* ---- En marcha ---- */}
      {enCurso.map((r) => (
        <section
          key={r.id}
          className="rounded-xl border border-salvaje/25 bg-salvaje-faint p-5"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <span className="rounded-full bg-salvaje px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-white">
                En marcha
              </span>
              <h3 className="mt-2 text-[17px] font-bold text-neutral-900">{r.nombre}</h3>
            </div>
            <div className="text-right">
              <div className="text-[11px] uppercase tracking-wider text-neutral-500">Tu objetivo</div>
              <div className="text-[22px] font-bold leading-tight text-salvaje">
                {eur(r.objetivo_facturacion)}
              </div>
              <div className="text-[11.5px] text-neutral-500">{num(r.objetivo_ventas)} ventas</div>
            </div>
          </div>
          <p className="mt-3 border-t border-salvaje/15 pt-3 text-[12.5px] leading-relaxed text-neutral-600">
            Los números se rellenan al cerrar la ventana de llamadas el {mes(r.fecha_cierre)}.
          </p>
        </section>
      ))}

      {/* ---- Historial ---- */}
      <section>
        <h2 className="mb-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-500">
          Lanzamiento a lanzamiento
        </h2>
        <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-cream">
          <table className="w-full min-w-[760px] text-[13px]">
            <thead>
              <tr className="border-b border-neutral-200 text-[10px] uppercase tracking-wider text-neutral-500">
                <th className="px-4 py-3 text-left font-semibold">Lanzamiento</th>
                <th className="px-3 py-3 text-right font-semibold">Inversión</th>
                <th className="px-3 py-3 text-right font-semibold">Leads</th>
                <th className="px-3 py-3 text-right font-semibold">Llamadas</th>
                <th className="px-3 py-3 text-right font-semibold">Ventas</th>
                <th className="px-3 py-3 text-right font-semibold">Facturado</th>
                <th className="px-3 py-3 text-right font-semibold">CPL</th>
                <th className="px-3 py-3 text-right font-semibold">CPC</th>
                <th className="px-3 py-3 text-right font-semibold">ROI</th>
                <th className="px-4 py-3 text-right font-semibold">Beneficio</th>
              </tr>
            </thead>
            <tbody>
              {cerrados.map((r: ResultadoLanzamiento) => (
                <tr key={r.id} className="border-b border-neutral-200/60 last:border-0">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-neutral-900">
                      {r.nombre.replace('El Método · ', '')}
                    </div>
                    <div className="text-[11px] text-neutral-500">{mes(r.fecha_evento)}</div>
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums text-neutral-700">{eur(r.inversion_ads)}</td>
                  <td className="px-3 py-3 text-right tabular-nums text-neutral-700">{num(r.leads)}</td>
                  <td className="px-3 py-3 text-right tabular-nums text-neutral-700">{num(r.llamadas)}</td>
                  <td className="px-3 py-3 text-right font-semibold tabular-nums text-neutral-900">{num(r.ventas)}</td>
                  <td className="px-3 py-3 text-right font-semibold tabular-nums text-neutral-900">{eur(r.facturacion)}</td>
                  <td className="px-3 py-3 text-right tabular-nums text-neutral-700">{eur(r.cpl)}</td>
                  <td className="px-3 py-3 text-right font-semibold tabular-nums text-neutral-900">
                    {eur(r.coste_por_venta)}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums text-salvaje">{veces(r.roas)}</td>
                  <td className="bg-verde-tinta bg-clip-text px-4 py-3 text-right font-bold tabular-nums text-transparent">
                    {r.facturacion !== null && r.inversion_ads !== null
                      ? eur(r.facturacion - r.inversion_ads)
                      : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ---- El embudo, donde se pierde la gente ---- */}
      <section>
        <h2 className="mb-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-500">
          Dónde se cae la gente
        </h2>
        <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-cream">
          <table className="w-full min-w-[440px] text-[13px]">
            <thead>
              <tr className="border-b border-neutral-200 text-[10px] uppercase tracking-wider text-neutral-500">
                <th className="px-4 py-3 text-left font-semibold">Lanzamiento</th>
                <th className="px-3 py-3 text-right font-semibold">De registro a llamada</th>
                <th className="px-3 py-3 text-right font-semibold">De llamada a venta</th>
              </tr>
            </thead>
            <tbody>
              {cerrados.map((r) => (
                <tr key={r.id} className="border-b border-neutral-200/60 last:border-0">
                  <td className="px-4 py-3 font-semibold text-neutral-900">
                    {r.nombre.replace('El Método · ', '')}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums text-neutral-700">
                    {pct(r.ratio_lead_llamada)}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums text-neutral-700">
                    {pct(r.ratio_llamada_venta)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
