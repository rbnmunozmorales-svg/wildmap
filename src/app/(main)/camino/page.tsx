import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { getCamino } from '@/features/camino/services/caminoService'
import { MapaCamino } from '@/features/camino/components/MapaCamino'
import { META } from '@/features/camino/bloques'
import { MarcarBloque } from '@/features/camino/components/MarcarBloque'

/**
 * TU CAMINO · la primera pantalla al entrar.
 *
 * Un salvaje entra a hacer, no a mirar números. Por eso aquí solo hay
 * dos cosas: dónde está y qué toca ahora. Los números viven en el
 * Panel.
 *
 * Los once bloques van en UNA sola línea, de la Brújula a Líder
 * Salvaje. Partirla en dos obligaba a leer el mapa en dos tiempos y la
 * distancia entre puntos dejaba de significar lo mismo arriba que
 * abajo.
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

  // El raíl recorrido llega hasta donde ESTÁS, no hasta el último
  // bloque con ✓. Se puede tener el 4 hecho y el 2 pendiente, y pintar
  // hasta el 4 diría que has recorrido un tramo que no has recorrido.

  return (
    <div className="mx-auto max-w-[1440px] px-5 py-6 sm:px-10 sm:py-10 lg:px-14">
      {/* ═══════════════ EL MAPA ═══════════════ */}
      <MapaCamino bloques={bloques} hayFecha={launch.event_date != null} />

      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-3 px-1">
        <p className="text-[11.5px] text-neutral-500">
          {superados} de {bloques.length} módulos superados. Un módulo se abre
          entregando el anterior, no esperando.
        </p>
        <p className="text-[11.5px] font-semibold text-neutral-700">
          {cuentaAtras}
          <span className="ml-1.5 font-normal text-neutral-500">
            {bajoElTitular}
          </span>
        </p>
      </div>

      {/* ═══════════════ LA ÚNICA ACCIÓN ═══════════════ */}
      {actual ? (
        <section className="mt-7 rounded-2xl bg-salvaje-deep px-10 py-9">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-nivel-marca-light">
            Bloque {actual.numero} · {actual.nombre}
          </p>

          <h2 className="mt-5 text-[27px] font-bold leading-[1.2] tracking-[-0.02em] text-white">
            {actual.accion}
          </h2>

          {/* El nombre del módulo es de marca; esto dice qué se
              trabaja, con las mismas palabras que el menú. */}
          <p className="mt-2 text-[13px] font-semibold text-white/50">
            {actual.contenido}
          </p>

          <p className="mt-4 max-w-lg text-[14.5px] leading-[1.7] text-white/70">
            Sales de aquí con {minuscula(actual.entregable)}.
          </p>

          {/* El puente entre el mapa y el menú. Sin esto, el alumno no
              sabe que "Llenar Tu Evento" se trabaja en DOS secciones y
              cree que el menú está desordenado. */}
          {actual.herramientas && actual.herramientas.length > 0 && (
            <p className="mt-5 text-[12px] text-white/55">
              Lo trabajas en{' '}
              <span className="font-semibold text-white/80">
                {actual.herramientas.join(' y ')}
              </span>
              , en el menú de la izquierda.
            </p>
          )}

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
            {/* Un bloque con señal se cierra por su activo real, y
                marcarlo a mano permitiría saltárselo. Pero eso solo
                vale si hay pantalla donde entregarlo: si no la hay, el
                alumno no podría cerrarlo NUNCA y la tarjeta se
                quedaría sin ninguna salida. */}
            {(!actual.señal || !actual.ruta) && (
              <MarcarBloque launchId={launch.id} bloque={actual.numero} />
            )}
          </div>

          {/* Cuando el bloque todavía no tiene pantalla, se dice dónde
              se hace. Antes esta esquina quedaba muda y el alumno se
              quedaba con un "ya lo he hecho" sin saber el qué. */}
          {actual.cierre && (
            <p className="mt-6 text-[11.5px] text-white/45">{actual.cierre}</p>
          )}
          {!actual.ruta && actual.sinPantalla && (
            <p className="mt-6 text-[11.5px] text-white/45">
              {actual.sinPantalla}
            </p>
          )}
        </section>
      ) : (
        <section className="mt-7 rounded-2xl bg-salvaje-deep px-10 py-12 text-center">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-nivel-marca-light">
            {META.nombre}
          </p>
          <h2 className="mt-5 text-[27px] font-bold tracking-[-0.02em] text-white">
            Has superado los once módulos
          </h2>
          <p className="mx-auto mt-4 max-w-md text-[14.5px] leading-[1.7] text-white/70">
            Ahora toca repetir el ciclo. Cada vuelta cuesta menos y vale más.
          </p>
        </section>
      )}
    </div>
  )
}

/** "Tu destino y tu fecha" → "tu destino y tu fecha". */
function minuscula(t: string) {
  return t.charAt(0).toLowerCase() + t.slice(1)
}
