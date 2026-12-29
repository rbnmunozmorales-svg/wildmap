import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { getCamino } from '@/features/camino/services/caminoService'
import { soyAdmin } from '@/lib/supabase/admin'
import { tieneAccesoCompleto } from '@/features/camino/accesoCompleto'
import { getCifras } from '@/features/camino/services/panelService'
import { MapaCamino } from '@/features/camino/components/MapaCamino'
import { PanelCifras } from '@/features/camino/components/PanelCifras'
import {
  PanelVerde,
  Notificaciones,
  type Aviso,
} from '@/features/camino/components/Notificaciones'
import { META } from '@/features/camino/bloques'
import { CierreCiclo } from '@/features/camino/components/CierreCiclo'
import { LeyendaInsignias, nivelDe } from '@/features/familia/components/Insignia'
import { idModuloDe } from '@/features/formacion/modulos'
import { esRango, fechaValida, type Rango } from '@/features/camino/rango'
import { yaHaVistoLaBienvenida } from '@/features/bienvenida/acciones'

/**
 * TU CAMINO · la única entrada.
 *
 * Tres alturas, y en este orden por un motivo:
 *
 *   1. EL MAPA. Dónde estás. Es lo primero porque es la pregunta con
 *      la que se entra por la mañana.
 *   2. LOS NÚMEROS. La consecuencia, no la pregunta. Por eso van
 *      debajo y en una franja, no en una pantalla propia.
 *   3. EL PUNTO ACTUAL Y LOS AVISOS. Qué toca ahora y qué se ha
 *      quedado atrás.
 *
 * Aquí murieron el panel de control y la pestaña de resultados: las
 * tres contestaban lo mismo y tres puertas al mismo sitio solo daban
 * duda sobre por dónde entrar.
 */
export default async function CaminoPage({
  searchParams,
}: {
  searchParams: Promise<{ rango?: string; desde?: string; hasta?: string }>
}) {
  // EL UMBRAL, POR SI SE CERRÓ LA PESTAÑA.
  //
  // Lo normal es llegar a la bienvenida al elegir la contraseña. Pero
  // quien cierre ahí y vuelva mañana entraría por aquí y no vería el
  // vídeo nunca. Se comprueba también en la puerta de la casa, y para
  // quien ya lo ha visto esto no hace nada.
  if (!(await yaHaVistoLaBienvenida())) redirect('/bienvenida')

  const launch = await getActiveLaunchServer()
  if (!launch) redirect('/onboarding')

  const { rango: crudo, desde: dCrudo, hasta: hCrudo } = await searchParams
  const rango: Rango = esRango(crudo) ? crudo : '30d'
  const desde = fechaValida(dCrudo)
  const hasta = fechaValida(hCrudo)

  const [{ bloques, actual }, cifras, admin] = await Promise.all([
    getCamino(launch.id),
    getCifras(launch.id, desde ?? undefined, hasta ?? undefined),
    soyAdmin(),
  ])
  /**
   * EL ADMINISTRADOR NO TIENE CANDADOS, TAMPOCO EN EL MAPA.
   *
   * Las pantallas ya le dejaban entrar y el menú también, pero el mapa
   * seguía dibujando nueve candados: se calcula desde sus cierres, y
   * Rubén no cierra módulos como un alumno porque es quien los carga.
   *
   * Solo se abre el candado. El "estás aquí" y el recuento siguen
   * saliendo de lo que de verdad tiene cerrado, que es lo correcto.
   */
  // Lo mismo para quien tiene acceso completo: ve el mapa entero sin
  // candados, pero el "estás aquí" y el recuento siguen contando sus
  // cierres de verdad. Se le abre la puerta, no se le regala el paso.
  const bloquesVisibles =
    admin || tieneAccesoCompleto(launch?.owner_id)
      ? bloques.map((b) => (b.estado === 'bloqueado' ? { ...b, estado: 'abierto' as const } : b))
      : bloques

  const superados = bloques.filter((b) => b.estado === 'superado').length

  // Días completos que faltan.
  //
  // Se comparan MEDIANOCHES, no instantes: si el evento es mañana a las
  // 9:00 y ahora son las 20:00, la resta cruda da 13 horas y diría "0
  // días", que es mentira.
  const dias = launch.event_date
    ? Math.round(
        (new Date(launch.event_date).setHours(0, 0, 0, 0) -
          new Date().setHours(0, 0, 0, 0)) /
          86_400_000,
      )
    : null
  const duracion = launch.event_duration_days ?? 1
  const enMarcha = dias !== null && dias <= 0 && dias > -duracion

  // Los avisos se CALCULAN del estado real. No hay tabla que mantener
  // ni nada que marcar como leído: en cuanto resuelves la causa, el
  // aviso desaparece solo.
  const supabase = await createClient()

  // Su insignia sale de su ficha, la misma que se ve en Los Salvajes.
  const {
    data: { user },
  } = await supabase.auth.getUser()
  // SUS RESULTADOS, DIRECTOS DE LA TABLA.
  //
  // Antes esto salía de la vista de la familia, y la vista solo tiene
  // fila si la persona se ha hecho la ficha salvaje. Quien todavía no
  // se la había hecho, que es todo el mundo el primer día, no veía
  // ninguna insignia: ni la suya ni el paso siguiente.
  //
  // Se cuenta aquí, de `launch_results`, que es donde están los
  // números de verdad. Sin lanzamientos, cero y cero, y eso es
  // exactamente "En el camino", que es donde empieza cualquiera.
  const { data: cerrados } = user
    ? await supabase
        .from('launch_results')
        .select('facturacion')
        .eq('owner_id', user.id)
    : { data: [] }
  const miFacturado = (cerrados ?? []).reduce(
    (n, r) => n + Number((r as { facturacion: number | null }).facturacion ?? 0),
    0,
  )
  const miNivel = nivelDe({
    facturado: miFacturado,
    lanzamientos: cerrados?.length ?? 0,
  })

  const hoyISO = (() => {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  })()

  const [{ data: landing }, { data: ultimaMetrica }, { data: dudas }, { data: parteDeHoy }] =
    await Promise.all([
    // De `paginas_captacion`, que es donde vive su página desde que se
    // rehízo. Antes esto miraba la tabla `landings`, la del constructor
    // viejo, que ya no la escribe nadie: el aviso salía siempre, aunque
    // la página estuviera publicada desde hacía semanas.
    supabase
      .from('paginas_captacion')
      .select('publicada')
      .eq('launch_id', launch.id)
      .maybeSingle(),
    supabase
      .from('metricas_salvajes')
      .select('fecha')
      .order('fecha', { ascending: false })
      .limit(1)
      .maybeSingle(),
    // Las dudas sin contestar. La política de la base de datos hace que
    // cada uno vea solo las suyas y Rubén las de todos, así que la
    // misma consulta sirve para los dos casos.
    supabase
      .from('dudas')
      .select('id, texto, bloque, owner_id')
      .eq('respondida', false)
      .order('created_at', { ascending: false })
      .limit(5),
    // El parte de hoy. Si ya está escrito, no se le recuerda nada: un
    // aviso que sigue ahí después de hacer la tarea enseña a ignorar
    // todos los demás.
    supabase
      .from('parte_diario')
      .select('fecha')
      .eq('launch_id', launch.id)
      .eq('fecha', hoyISO)
      .maybeSingle(),
    ])

  /**
   * HASTA DÓNDE HA LLEGADO.
   *
   * Los avisos hablan de cosas que se hacen en un módulo concreto, y
   * ninguno debe aparecer antes de que la persona llegue a ese módulo.
   *
   * Quien entraba el primer día leía que su página de registro no está
   * publicada, que le falta la fecha del evento y que apunte sus
   * números. Tres deberes atrasados en el primer minuto, de cosas que
   * están en los módulos 4 y 7, cuando todavía estaba en el 1. Eso no
   * informa, mete prisa por lo que ni siquiera puede hacer aún.
   */
  const enElModulo = actual?.numero ?? bloques.length
  const yaLlegoAl = (n: number) => enElModulo >= n

  // ¿Existe ya su ficha? Es lo único que le hace existir para el resto
  // de la familia, y es de los primeros días: entrar un miércoles y no
  // aparecer en Los Salvajes es entrar solo.
  const { data: suFicha } = user
    ? await supabase.from('fichas_salvajes').select('id').eq('id', user.id).maybeSingle()
    : { data: null }

  const avisos: Aviso[] = []

  // Las dudas van LAS PRIMERAS. Una persona esperando respuesta pesa
  // más que cualquier tarea pendiente.
  for (const d of dudas ?? []) {
    const mia = d.owner_id === (await supabase.auth.getUser()).data.user?.id
    avisos.push({
      texto: mia
        ? `Mandaste una duda del módulo ${d.bloque}. Rubén te contesta.`
        : `Duda sin contestar del módulo ${d.bloque}: “${d.texto.slice(0, 90)}${d.texto.length > 90 ? '…' : ''}”`,
      urgente: !mia,
    })
  }
  if (dias === null) {
    // La fecha se pone en el módulo 4. Antes, ni mencionarla.
    if (yaLlegoAl(4)) {
      avisos.push({
        texto:
          'Todavía no has puesto la fecha de tu evento. Sin ella no arranca tu plan de acción.',
        ruta: '/mi-lanzamiento/evento',
        urgente: true,
      })
    }
  } else if (enMarcha) {
    avisos.push({ texto: 'Tu evento está en marcha ahora mismo.', urgente: true })
  } else if (dias < 0) {
    avisos.push({
      texto: 'Tu evento ya pasó. Mete los números para cerrar el ciclo.',
      ruta: '/post-lanzamiento',
      urgente: true,
    })
  } else if (dias <= 10) {
    avisos.push({
      texto: `Quedan ${dias} días para tu evento. Es la fase de captación.`,
      ruta: '/mi-lanzamiento/checklist',
    })
  }

  // EL PARTE DE HOY.
  //
  // Solo durante los días de campaña, y solo si hoy no lo ha escrito.
  // Un lanzamiento se salva o se pierde en estos días, y se pierde por
  // enterarse tarde: sin el parte, los números aparecen el día del
  // evento, cuando ya no hay margen para corregir nada.
  if (dias !== null && dias > 0 && dias <= 21 && !parteDeHoy) {
    avisos.push({
      texto: 'No has escrito los tres números de hoy. Dos minutos.',
      ruta: '/mi-lanzamiento/parte',
      urgente: true,
    })
  }

  if (!suFicha) {
    avisos.push({
      texto: 'Todavía no apareces en Los Salvajes. Hazte tu ficha y que te conozcan.',
      ruta: '/familia/mi-ficha',
    })
  }

  // La página de captación es del módulo 7.
  if (yaLlegoAl(7) && !landing?.publicada) {
    avisos.push({
      texto: 'Tu página de registro no está publicada. Sin ella no entra nadie.',
      ruta: '/landing/captacion',
    })
  }

  const diasSinApuntar = ultimaMetrica?.fecha
    ? Math.round(
        (new Date().setHours(0, 0, 0, 0) -
          new Date(ultimaMetrica.fecha).setHours(0, 0, 0, 0)) /
          86_400_000,
      )
    : null
  if (diasSinApuntar == null) {
    // Los números de audiencia empiezan a tener sentido en Marca, que
    // es donde se monta el sistema de contenido.
    if (yaLlegoAl(3)) {
      avisos.push({
        texto:
          'Apunta tus seguidores, suscriptores y leads para empezar a ver tu curva.',
        ruta: '/familia/mi-ficha',
      })
    }
    // CADA DIEZ DÍAS, Y A TODO EL MUNDO.
    //
    // Una curva con un punto cada mes no es una curva, es una anécdota.
    // Diez días es lo bastante seguido para que se vea el movimiento y
    // lo bastante espaciado para no cansar.
  } else if (diasSinApuntar >= 10) {
    avisos.push({
      texto: `Hace ${diasSinApuntar} días que no apuntas tus números. Seguidores, suscriptores y leads.`,
      ruta: '/familia/mi-ficha',
    })
  }

  return (
    <div className="ac-entra mx-auto max-w-[1440px] px-5 py-6 sm:px-10 sm:py-10 lg:px-14">
      <MapaCamino
        bloques={bloquesVisibles}
        nivel={miNivel}
        facturado={miFacturado}
      />

      <p className="mt-3 px-1 text-[11.5px] text-neutral-500">
        {superados} de {bloques.length} módulos superados. Un módulo se abre
        entregando el anterior, no esperando.
      </p>

      <LeyendaInsignias />

      <PanelCifras
        cifras={cifras}
        rango={rango}
        desde={desde}
        hasta={hasta}
        evento={launch.event_date}
      />

      {dias !== null && dias < 0 && <CierreCiclo launchId={launch.id} />}

      <div className="ac-alza mt-5 grid gap-5 lg:grid-cols-2">
        <PanelVerde titulo="Punto actual de tu camino">
          {actual ? (
            <div className="flex h-full flex-col">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-nivel-marca-deep">
                Bloque {actual.numero} · {actual.nombre}
              </p>
              <h2 className="mt-3 text-[21px] font-bold leading-[1.2] tracking-[-0.02em] text-neutral-900">
                {actual.accion}
              </h2>
              {/* La misma puerta que el botón del mapa, debajo de
                  «estás aquí»: los dos llevan al módulo del punto en
                  el que está. Dos botones distintos al mismo sitio
                  confundirían, por eso comparten nombre. */}
              <div className="mt-auto flex flex-wrap items-center gap-3 pt-6">
                <Link
                  href={`/formacion/${idModuloDe(actual.numero)}`}
                  prefetch
                  className="inline-flex items-center gap-2 rounded-lg bg-salvaje-deep px-5 py-2.5 text-[13px] font-bold text-white"
                >
                  {/* En el primer módulo se empieza, no se continúa. La
                      palabra importa: "continuar" el primer día le dice
                      a alguien que llega nuevo que ya va tarde. */}
                  {actual.numero === 1 ? 'Comenzar' : 'Continuar'}
                  <span aria-hidden className="text-[11px] opacity-60">
                    →
                  </span>
                </Link>
                {actual.ruta && (
                  <Link
                    href={actual.ruta}
                    prefetch
                    className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 bg-off-white px-5 py-2.5 text-[13px] font-bold text-neutral-700 transition-colors hover:border-neutral-300"
                  >
                    Hacerlo ahora
                    <span aria-hidden className="text-[11px] opacity-50">
                      →
                    </span>
                  </Link>
                )}
              </div>
              {!actual.ruta && actual.sinPantalla && (
                <p className="mt-4 text-[11.5px] text-neutral-400">
                  {actual.sinPantalla}
                </p>
              )}
            </div>
          ) : (
            <div>
              <p className="bg-oro-tinta bg-clip-text text-[10px] font-bold uppercase tracking-[0.18em] text-transparent">
                {META.nombre}
              </p>
              <h2 className="mt-3 text-[21px] font-bold tracking-[-0.02em] text-neutral-900">
                Has superado los once módulos
              </h2>
              <p className="mt-3 text-[13.5px] leading-[1.7] text-neutral-500">
                Ahora toca repetir el ciclo. Cada vuelta cuesta menos y vale más.
              </p>
            </div>
          )}
        </PanelVerde>

        <PanelVerde titulo="Notificaciones">
          <Notificaciones avisos={avisos} />
        </PanelVerde>
      </div>
    </div>
  )
}
