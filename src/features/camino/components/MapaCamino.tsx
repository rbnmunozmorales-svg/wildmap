import { META } from '../bloques'
import { FASES } from '@/features/checklist/plan'
import type { BloqueConEstado } from '../services/caminoService'

const ORO = 'linear-gradient(135deg,#8B6215 0%,#C79B4A 35%,#F4D47F 55%,#A67A2C 100%)'

/**
 * EL MAPA DEL CAMINO SALVAJE.
 *
 * Una vía principal de once módulos que termina en Líder Salvaje, y
 * del módulo 5 desciende la vía de acción, que corre en paralelo por
 * debajo de los módulos 6 al 11.
 *
 * Eso dibuja el modelo entero de un vistazo: hasta el 5 solo se
 * aprende, ahí se pone la fecha, y a partir de ahí se aprende Y se
 * ejecuta a la vez.
 *
 * Va en oscuro con oro metalizado a propósito. Es la única pantalla
 * del SaaS que se sale del blanco, porque es la que el alumno mira en
 * la Brújula para entender dónde se ha metido.
 */
export function MapaCamino({
  bloques,
  hayFecha,
}: {
  bloques: BloqueConEstado[]
  hayFecha: boolean
}) {
  const total = bloques.length + 1 // los once y la meta
  const esLider = bloques.every((b) => b.estado === 'superado')
  const iBisagra = bloques.findIndex((b) => b.bisagra)
  const centro = (i: number) => ((i + 0.5) / total) * 100
  const recorrido = Math.max(0, bloques.findIndex((b) => b.estado === 'aqui'))

  return (
    <section
      className="relative overflow-hidden rounded-2xl px-9 py-10"
      style={{
        background:
          'radial-gradient(ellipse at 50% 30%, #1C1C20 0%, #0E0E10 62%)',
      }}
    >
      <header className="text-center">
        <h1
          className="bg-clip-text text-[12px] font-bold uppercase tracking-[0.34em] text-transparent"
          style={{ backgroundImage: ORO }}
        >
          Tu camino a Líder Salvaje
        </h1>
        <p className="mt-2.5 text-[12.5px] text-white/40">
          De donde estás hoy a tus primeros 10.000 €
        </p>
      </header>

      {/* ── LA VÍA PRINCIPAL ── */}
      <div className="relative mt-12">
        <div
          aria-hidden
          className="absolute top-[17px] h-px bg-white/12"
          style={{ left: `${centro(0)}%`, right: `${100 - centro(total - 1)}%` }}
        />
        {recorrido > 0 && (
          <div
            aria-hidden
            className="absolute top-[17px] h-[2px] rounded-full"
            style={{
              left: `${centro(0)}%`,
              width: `${centro(recorrido) - centro(0)}%`,
              backgroundImage: ORO,
            }}
          />
        )}

        <ol
          className="relative grid"
          style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}
        >
          {bloques.map((b) => (
            <li key={b.numero} className="flex flex-col items-center px-1 text-center">
              <span
                className={`flex h-[34px] w-[34px] items-center justify-center rounded-full text-[12px] font-bold ${
                  b.estado === 'superado'
                    ? 'text-[#0E0E10]'
                    : b.estado === 'aqui'
                      ? 'text-[#0E0E10] ring-2 ring-white/25 ring-offset-4 ring-offset-[#141416]'
                      : 'border border-white/15 text-white/25'
                }`}
                style={
                  b.estado === 'bloqueado' ? undefined : { backgroundImage: ORO }
                }
              >
                {b.estado === 'superado' ? '✓' : b.estado === 'bloqueado' ? '·' : b.numero}
              </span>

              <span
                className={`mt-4 text-[10px] uppercase leading-[1.4] tracking-[0.08em] ${
                  b.estado === 'bloqueado'
                    ? 'text-white/22'
                    : 'font-semibold text-white/85'
                }`}
              >
                {b.corto ?? b.nombre}
              </span>

              {b.estado === 'aqui' && (
                <span
                  className="mt-2 bg-clip-text text-[8.5px] font-bold uppercase tracking-[0.16em] text-transparent"
                  style={{ backgroundImage: ORO }}
                >
                  estás aquí
                </span>
              )}
              {b.bisagra && b.estado !== 'aqui' && (
                <span className="mt-2 text-[8.5px] font-bold uppercase leading-tight tracking-[0.12em] text-white/35">
                  aquí pones
                  <br />
                  la fecha
                </span>
              )}
            </li>
          ))}

          {/* LA META */}
          <li className="flex flex-col items-center px-1 text-center">
            <span
              className={`flex h-[42px] w-[42px] items-center justify-center rounded-full text-[16px] ${
                esLider ? 'text-[#0E0E10]' : 'border border-dashed border-white/20 text-white/30'
              }`}
              style={esLider ? { backgroundImage: ORO } : undefined}
            >
              ★
            </span>
            <span
              className="mt-3 bg-clip-text text-[10px] font-bold uppercase leading-[1.4] tracking-[0.1em] text-transparent"
              style={{ backgroundImage: ORO }}
            >
              {META.nombre}
            </span>
          </li>
        </ol>

        {/* ── LA BIFURCACIÓN Y LA VÍA DE ACCIÓN ── */}
        {iBisagra >= 0 && (
          <div className="relative mt-14">
            {/* Baja del módulo 5 y gira a la derecha. */}
            <div
              aria-hidden
              className="absolute -top-14 w-px"
              style={{
                left: `${centro(iBisagra)}%`,
                height: '56px',
                background: hayFecha
                  ? 'linear-gradient(#C79B4A,#8B6215)'
                  : 'linear-gradient(rgba(255,255,255,0.18),rgba(255,255,255,0.06))',
              }}
            />

            <div
              className="grid gap-1.5"
              style={{
                gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))`,
              }}
            >
              <div
                className="flex gap-1.5"
                style={{
                  gridColumn: `${iBisagra + 1} / ${total + 1}`,
                }}
              >
                {FASES.map((f) => (
                  <div
                    key={f.id}
                    className={`flex-1 rounded-md border px-2 py-2.5 text-center ${
                      hayFecha ? 'border-white/15' : 'border-white/[0.07]'
                    }`}
                    style={{
                      background: hayFecha ? '#1A3838' : 'rgba(255,255,255,0.02)',
                    }}
                  >
                    <span
                      className={`block text-[8.5px] font-bold uppercase leading-[1.35] tracking-[0.08em] ${
                        hayFecha ? 'text-white/70' : 'text-white/25'
                      }`}
                    >
                      {f.nombre}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <p className="mt-3.5 text-center text-[10.5px] text-white/35">
              {hayFecha
                ? 'Tu plan de acción, día a día'
                : 'Tu plan de acción se abre cuando pongas la fecha de tu evento'}
            </p>
          </div>
        )}
      </div>
    </section>
  )
}
