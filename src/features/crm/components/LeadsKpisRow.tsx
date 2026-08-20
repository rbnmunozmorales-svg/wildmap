import type { LeadsKpis } from '../types/lead'

interface Props {
  kpis: LeadsKpis
}

/**
 * 4 métricas en horizontal del header (mockup §2.12 Parte 1):
 *   1. Total leads captados
 *   2. Compraron
 *   3. Tasa de conversión
 *   4. Ticket medio
 */
export function LeadsKpisRow({ kpis }: Props) {
  const conversionLabel =
    kpis.total === 0
      ? 'Sin datos aún'
      : kpis.conversionPct >= 5
        ? 'Excelente · sobre la media del mercado'
        : kpis.conversionPct >= 2
          ? 'En la media'
          : 'Por debajo de la media'

  return (
    <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Kpi
        label="Leads captados"
        value={String(kpis.total)}
        sub={kpis.total === 0 ? 'Aún no llega ninguno' : 'Total acumulado'}
      />
      <Kpi
        label="Compraron"
        value={String(kpis.purchased)}
        sub={kpis.purchased > 0 ? '✓ Conversiones confirmadas' : 'Pendiente de carrito'}
      />
      <Kpi
        label="Tasa de conversión"
        value={`${kpis.conversionPct}%`}
        sub={conversionLabel}
        accent
      />
      <Kpi
        label="Ticket medio"
        value={kpis.avgTicket != null ? `${kpis.avgTicket.toLocaleString('es-ES')} €` : '—'}
        sub={
          kpis.avgTicket != null
            ? 'Precio final del producto'
            : 'Disponible al fijar precio'
        }
      />
    </div>
  )
}

function Kpi({
  label,
  value,
  sub,
  accent = false,
}: {
  label: string
  value: string
  sub?: string
  accent?: boolean
}) {
  return (
    <div
      className={`rounded-[14px] border bg-cream p-5 shadow-[0_1px_3px_rgba(36, 75, 75,0.04)] ${
        accent
          ? 'border-neutral-200 border-l-[3px] border-l-salvaje-deep'
          : 'border-neutral-200'
      }`}
    >
      <div className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-300">
        {label}
      </div>
      <div className="text-[30px] font-black leading-none tracking-tight text-salvaje-deep">
        {value}
      </div>
      {sub && (
        <div className="mt-2 text-[11px] font-bold text-neutral-500">{sub}</div>
      )}
    </div>
  )
}
