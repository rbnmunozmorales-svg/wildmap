import { createClient } from '@/lib/supabase/server'
import { limites, RANGOS, type Rango } from '../rango'

export interface Cifras {
  facturado: number | null
  leads: number
  /**
   * Los de los últimos siete días, pase lo que pase con el periodo
   * elegido arriba.
   *
   * Va aparte a propósito: el periodo sirve para mirar atrás, y esto
   * sirve para saber si la captación está viva HOY. Si dependiera del
   * selector, quien tuviera puesto "desde siempre" no vería nunca que
   * lleva una semana sin entrar nadie.
   */
  leadsSemana: number
  ig: number | null
  igCambio: number | null
  yt: number | null
  ytCambio: number | null
}

/**
 * LOS NÚMEROS DEL PANEL, DE TODOS LOS PERIODOS A LA VEZ.
 *
 * Se calculan los cinco en una sola visita, y no uno por clic. Antes
 * cada periodo era un viaje al servidor, y como la pantalla entera
 * depende de ese viaje, Next enseñaba su esqueleto: el panel se
 * apagaba y volvía a encenderse cada vez que se tocaba una fecha.
 * Parecía que se recargaba la página, y es que se recargaba.
 *
 * Sale barato porque lo que se mide es poco: los resultados de los
 * lanzamientos son un puñado de filas que se suman aquí, y los leads,
 * cinco cuentas en paralelo sobre una columna indexada.
 *
 * `null` NO es cero en ninguno de ellos. Un dato que nadie ha metido se
 * enseña con una raya: un cero diría que se intentó y no salió nada, y
 * eso es una conclusión que no nos corresponde sacar.
 */
export async function getCifras(
  launchId: string,
  desde?: string,
  hasta?: string,
): Promise<Record<Rango, Cifras>> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const haceUnaSemana = new Date(Date.now() - 7 * 86_400_000).toISOString()
  const periodos = RANGOS.map((r) => ({ id: r.id, lim: limites(r.id, desde, hasta) }))

  const [fact, semana, metricas, ...cuentas] = await Promise.all([
    // Sin filtro de fechas: son pocas filas y se reparten aquí.
    supabase.from('launch_results').select('facturacion, fecha_evento'),
    supabase
      .from('leads')
      .select('id', { count: 'exact', head: true })
      .eq('launch_id', launchId)
      .gte('created_at', haceUnaSemana),
    user
      ? supabase
          .from('metricas_salvajes')
          .select('fecha, seguidores_ig, suscriptores_yt')
          .eq('salvaje_id', user.id)
          .order('fecha', { ascending: false })
      : Promise.resolve({ data: [] as never[] }),
    ...periodos.map(({ lim }) => {
      let q = supabase
        .from('leads')
        .select('id', { count: 'exact', head: true })
        .eq('launch_id', launchId)
      if (lim) {
        q = q.gte('created_at', lim.desde.toISOString()).lte('created_at', lim.hasta.toISOString())
      }
      return q
    }),
  ])

  const resultados = (fact.data ?? []) as { facturacion: number | null; fecha_evento: string | null }[]
  const filas = (metricas.data ?? []) as {
    fecha: string
    seguidores_ig: number | null
    suscriptores_yt: number | null
  }[]
  const ultima = filas[0]
  const cambio = (a: number | null | undefined, b: number | null | undefined) =>
    a != null && b != null ? a - b : null

  const salida = {} as Record<Rango, Cifras>
  periodos.forEach(({ id, lim }, i) => {
    const dentro = resultados.filter((r) => {
      if (r.facturacion == null) return false
      if (!lim) return true
      if (!r.fecha_evento) return false
      return (
        r.fecha_evento >= lim.desde.toISOString().slice(0, 10) &&
        r.fecha_evento <= lim.hasta.toISOString().slice(0, 10)
      )
    })

    // Los seguidores: la última anotación, y la última anterior al
    // arranque del periodo. Si no hay una anterior no hay comparación
    // posible y el cambio se queda en null.
    const arranque = lim ? lim.desde.toISOString().slice(0, 10) : null
    const antes = arranque ? filas.find((f) => f.fecha <= arranque) : filas[filas.length - 1]

    salida[id] = {
      facturado: dentro.length ? dentro.reduce((n, r) => n + Number(r.facturacion), 0) : null,
      leads: cuentas[i]?.count ?? 0,
      leadsSemana: semana.count ?? 0,
      ig: ultima?.seguidores_ig ?? null,
      igCambio: antes === ultima ? null : cambio(ultima?.seguidores_ig, antes?.seguidores_ig),
      yt: ultima?.suscriptores_yt ?? null,
      ytCambio: antes === ultima ? null : cambio(ultima?.suscriptores_yt, antes?.suscriptores_yt),
    }
  })
  return salida
}
