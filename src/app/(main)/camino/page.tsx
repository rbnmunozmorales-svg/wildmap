import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { getCamino, type BloqueConEstado } from '@/features/camino/services/caminoService'
import { ACTOS, type Acto } from '@/features/camino/bloques'
import { MarcarBloque } from '@/features/camino/components/MarcarBloque'

/**
 * TU CAMINO · la primera pantalla al entrar.
 *
 * Un salvaje entra a hacer, no a mirar números. Por eso aquí solo hay
 * dos cosas: dónde está y qué toca ahora. Los números viven en el
 * Panel.
 *
 * El mapa da avance. La cuenta atrás da urgencia. La tarjeta da una
 * sola acción, para que nunca haya que decidir por dónde seguir.
 */
export default async function CaminoPage() {
  const launch = await getActiveLaunchServer()
  if (!launch) redirect('/onboarding')

  const { bloques, actual } = await getCamino(launch.id)
  const superados = bloques.filter((b) => b.estado === 'superado').length

  // Días completos que faltan.
  //
  // Se comparan MEDIANOCHES, no instantes: si el evento es mañana a las
  // 9:00 y ahora son las 20:00, la resta cruda da 13 horas y diría "0
  // días", que es mentira. Y `event_date` trae hora y zona
  // ("2026-08-28T09:00:00+00:00"), así que no se puede tratar como una
  // fecha suelta.
  const dias = launch.event_date
    ? Math.round(
        (new Date(launch.event_date).setHours(0, 0, 0, 0) -
          new Date().setHours(0, 0, 0, 0)) /
          86_400_000,
      )
    : null

  // Un evento de 3 días sigue vivo el día 2 y el 3. Sin esto, el
  // segundo día del taller diría "ya pasó" en mitad del taller.
  const duracion = launch.event_duration_days ?? 1
  const enMarcha = dias !== null && dias <= 0 && dias > -duracion

  const cuentaAtras =
    dias === null
      ? 'Aún sin fecha'
      : dias > 1
        ? `Faltan ${dias} días`
        : dias === 1
          ? 'Falta 1 día'
          : dias === 0
            ? 'Tu evento empieza hoy'
            : enMarcha
              ? `Día ${1 - dias} de ${duracion}`
              : 'Tu evento ya pasó'

  const bajoElTitular =
    dias === null
      ? 'Elige el día de tu evento y empieza la cuenta atrás'
      : enMarcha && dias < 0
        ? 'tu evento está en marcha'
        : dias < 0
          ? 'toca cerrar el ciclo'
          : 'para tu evento'

  return (
    <div className="mx-auto max-w-4xl px-2 py-4 sm:px-6 sm:py-8">
      {/* ═══════════════ EL MAPA ═══════════════ */}
      <section className="rounded-2xl border border-neutral-200 bg-cream px-9 py-8 shadow-[0_1px_2px_rgba(42,26,30,0.03),0_16px_44px_-20px_rgba(36,75,75,0.14)]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1 className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
            Tu expedición
          </h1>
          <div className="text-right">
            <p className="text-[19px] font-bold leading-none tracking-[-0.01em] text-neutral-900">
              {cuentaAtras}
            </p>
            <p className="mt-1.5 text-[11px] text-neutral-500">
              {bajoElTitular}
            </p>
          </div>
        </div>

        {/* Los dos tramos comparten la anchura de columna del más
            largo. Si cada uno repartiera sus puntos por todo el ancho,
            los dos del segundo acto quedarían separadísimos y el mapa
            perdería el ritmo: la distancia entre puntos dejaría de
            significar nada. */}
        <div className="mt-9 space-y-10">
          {(() => {
            const porActo = (['primero', 'segundo'] as Acto[]).map((acto) => ({
              acto,
              suyos: bloques.filter((b) => b.acto === acto),
            }))
            const columnas = Math.max(...porActo.map((t) => t.suyos.length))
            return porActo.map(({ acto, suyos }) => (
              <Tramo key={acto} acto={acto} bloques={suyos} columnas={columnas} />
            ))
          })()}
        </div>

        <p className="mt-9 border-t border-neutral-200 pt-5 text-[11.5px] leading-relaxed text-neutral-500">
          {superados} de {bloques.length} bloques superados. Un bloque se cierra
          cuando entregas su activo, no cuando ves el vídeo.
        </p>
      </section>

      {/* ═══════════════ LA ÚNICA ACCIÓN ═══════════════ */}
      {actual ? (
        <section className="mt-7 rounded-2xl bg-salvaje-deep px-10 py-9">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-nivel-marca-light">
            Bloque {actual.numero} · {actual.nombre}
          </p>

          <h2 className="mt-5 text-[27px] font-bold leading-[1.2] tracking-[-0.02em] text-white">
            {actual.accion}
          </h2>

          <p className="mt-4 max-w-lg text-[14.5px] leading-[1.7] text-white/70">
            Sales de aquí con {minuscula(actual.entregable)}.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            {actual.ruta && (
              <Link
                href={actual.ruta}
                prefetch
                className="inline-flex items-center gap-2 rounded-lg bg-cream px-6 py-3 text-[13.5px] font-bold text-salvaje-deep transition-colors hover:bg-white"
              >
                Hacerlo ahora
                <span aria-hidden className="text-[11px] opacity-60">
                  →
                </span>
              </Link>
            )}
            {/* Un bloque con señal se cierra por su activo real. Dejar
                marcarlo a mano permitiría saltárselo, así que no. */}
            {!actual.señal && (
              <MarcarBloque launchId={launch.id} bloque={actual.numero} />
            )}
          </div>

          {actual.cierre && (
            <p className="mt-6 text-[11.5px] text-white/45">{actual.cierre}</p>
          )}
        </section>
      ) : (
        <section className="mt-7 rounded-2xl bg-salvaje-deep px-10 py-12 text-center">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-nivel-marca-light">
            Camino completo
          </p>
          <h2 className="mt-5 text-[27px] font-bold tracking-[-0.02em] text-white">
            Has superado los once bloques
          </h2>
          <p className="mx-auto mt-4 max-w-md text-[14.5px] leading-[1.7] text-white/70">
            Ahora toca repetir el ciclo. Cada vuelta cuesta menos y vale más.
          </p>
        </section>
      )}
    </div>
  )
}

/** "Tu destino y tu fecha" → "tu destino y tu fecha". Respeta siglas. */
function minuscula(t: string) {
  return t.charAt(0).toLowerCase() + t.slice(1)
}

/**
 * Un acto del camino: su raíl continuo y sus puntos.
 *
 * El raíl va de centro a centro del primer y último punto, y la parte
 * recorrida se pinta en teal. Las posiciones se calculan y se escriben
 * en `style`, no con clases: una clase de rejilla construida al vuelo
 * (`grid-cols-${n}`) no la genera Tailwind, porque lee el código como
 * texto y ahí nunca aparecería escrita.
 */
function Tramo({
  acto,
  bloques,
  columnas,
}: {
  acto: Acto
  bloques: BloqueConEstado[]
  columnas: number
}) {
  const n = bloques.length
  if (n === 0) return null

  // Centro del punto i, en % del ancho TOTAL de la rejilla, no del
  // tramo: por eso divide entre `columnas` y no entre `n`.
  const centro = (i: number) => ((i + 0.5) / columnas) * 100
  // Hasta dónde se pinta el raíl recorrido.
  //
  // Hasta donde ESTÁS, no hasta el último bloque con ✓. Se puede tener
  // el 4 hecho y el 2 pendiente, y pintar hasta el 4 diría que has
  // recorrido un tramo que no has recorrido. Los bloques sueltos ya
  // los cuenta su propio ✓.
  const iAqui = bloques.findIndex((b) => b.estado === 'aqui')
  const recorrido =
    iAqui >= 0
      ? iAqui
      : bloques.every((b) => b.estado === 'superado')
        ? n - 1
        : -1

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
        <h2 className="text-[12px] font-bold text-neutral-900">
          {ACTOS[acto].titulo}
        </h2>
        <span className="text-[11px] text-neutral-500">{ACTOS[acto].apoyo}</span>
      </div>

      <div className="relative">
        {/* raíl completo */}
        <div
          aria-hidden
          className="absolute top-4 h-px bg-neutral-200"
          style={{ left: `${centro(0)}%`, right: `${100 - centro(n - 1)}%` }}
        />
        {/* tramo ya recorrido */}
        {recorrido > 0 && (
          <div
            aria-hidden
            className="absolute top-4 h-px bg-salvaje"
            style={{
              left: `${centro(0)}%`,
              width: `${centro(recorrido) - centro(0)}%`,
            }}
          />
        )}

        <ol
          className="relative grid"
          style={{ gridTemplateColumns: `repeat(${columnas}, minmax(0, 1fr))` }}
        >
          {bloques.map((b) => (
            <li key={b.numero} className="flex flex-col items-center px-1 text-center">
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-full text-[11.5px] font-bold ${
                  b.estado === 'superado'
                    ? 'bg-salvaje text-white'
                    : b.estado === 'aqui'
                      ? 'bg-salvaje-deep text-white ring-2 ring-nivel-marca ring-offset-4 ring-offset-cream'
                      : 'border border-neutral-200 bg-cream text-neutral-400'
                }`}
              >
                {b.estado === 'superado' ? '✓' : b.numero}
              </span>

              <span
                className={`mt-3.5 text-[10.5px] leading-[1.35] ${
                  b.estado === 'porDelante'
                    ? 'text-neutral-400'
                    : 'font-semibold text-neutral-900'
                }`}
              >
                {b.corto ?? b.nombre}
              </span>

              {b.estado === 'aqui' && (
                <span className="mt-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-nivel-marca">
                  estás aquí
                </span>
              )}
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
