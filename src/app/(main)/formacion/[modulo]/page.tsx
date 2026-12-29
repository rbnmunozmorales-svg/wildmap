import Link from 'next/link'
import { notFound } from 'next/navigation'
import { MODULOS, buscarModulo } from '@/features/formacion/modulos'
import { Aula } from '@/features/formacion/components/Aula'
import { BLOQUES } from '@/features/camino/bloques'
import { Sello } from '@/features/formacion/components/Sello'
import { LaMeta } from '@/features/camino/components/LaMeta'
import { getCifras } from '@/features/camino/services/panelService'
import {
  CierreModulo,
  type Cierre,
  type DudaContestada,
} from '@/features/camino/components/CierreModulo'
import { Panel } from '@/shared/components/ui/Panel'
import { getCamino } from '@/features/camino/services/caminoService'
import { soyAdmin } from '@/lib/supabase/admin'
import { tieneAccesoCompleto } from '@/features/camino/accesoCompleto'
import { idModuloDe } from '@/features/formacion/modulos'
import { getActiveLaunchServer } from '@/features/launch/services/launchService'
import { createClient } from '@/lib/supabase/server'

export function generateStaticParams() {
  return MODULOS.map((m) => ({ modulo: m.id }))
}

/**
 * LA FORMACIÓN DE UN MÓDULO.
 *
 * Un reproductor arriba, las clases debajo, y al final el ENTREGABLE.
 *
 * Lo último no es decoración. Sin ello esto es Netflix: ves seis
 * clases seguidas, te sientes productivo y no has entregado nada. Con
 * ello, la formación desemboca donde tiene que desembocar, en la
 * pantalla donde se trabaja.
 */
export default async function FormacionPage({
  params,
}: {
  params: Promise<{ modulo: string }>
}) {
  const { modulo } = await params
  const m = buscarModulo(modulo)
  if (!m) notFound()

  // El módulo de formación y el del camino son el mismo, atados por su
  // número. De ahí sale el entregable, sin duplicarlo.
  const bloque = BLOQUES.find((b) => b.numero === m.numero)

  // El cierre guardado de este módulo. Si nunca se ha tocado, las
  // casillas arrancan vacías.
  const launch = await getActiveLaunchServer()
  let cierre: Cierre = { visto: false, hecho: false, hecho_2: false, sin_dudas: false }
  let contestadas: DudaContestada[] = []
  if (launch) {
    const supabase = await createClient()
    const { data } = await supabase
      .from('cierres_modulo')
      .select('visto, hecho, hecho_2, sin_dudas')
      .eq('launch_id', launch.id)
      .eq('bloque', m.numero)
      .maybeSingle()
    if (data) cierre = data as Cierre

    // Lo que Rubén ya le ha contestado en este módulo. La política de
    // la tabla hace que cada uno vea solo las suyas.
    const { data: respondidas } = await supabase
      .from('dudas')
      .select('id, texto, respuesta, respondida_en')
      .eq('bloque', m.numero)
      .eq('respondida', true)
      .not('respuesta', 'is', null)
      .order('respondida_en', { ascending: false })
      .limit(5)
    contestadas = (respondidas ?? []).map((d) => ({
      id: d.id as string,
      texto: d.texto as string,
      respuesta: d.respuesta as string,
      cuando: (d.respondida_en as string) ?? new Date().toISOString(),
    }))
  }

  // EL CANDADO, DE VERDAD Y NO SOLO EN EL MENÚ.
  //
  // Un módulo se abre cerrando el anterior. Si solo se apagara el
  // enlace, bastaría con escribir la dirección a mano para saltárselo,
  // y un candado que se abre escribiendo no es un candado.
  // El administrador entra en todos, por la misma razón que en el
  // menú: es quien carga el contenido de los módulos.
  const [camino, admin, cifras] = await Promise.all([
    launch ? getCamino(launch.id) : null,
    soyAdmin(),
    // Solo en el último módulo, que es el único que enseña la meta.
    launch && m.numero === 11 ? getCifras(launch.id) : null,
  ])
  // Quien tiene acceso completo pasa igual que el administrador.
  // Sin esto, quitarle los candados del menú no servía de nada: la
  // puerta seguía cerrada un paso más adentro, y además con un cartel
  // que le decía que volviera al módulo 1.
  const sinCandados = admin || tieneAccesoCompleto(launch?.owner_id)
  const cerrado =
    !sinCandados &&
    camino?.bloques.find((b) => b.numero === m.numero)?.estado === 'bloqueado'
  const enCurso = camino?.actual

  // El siguiente módulo, y si ya está abierto. Se mira el estado real
  // del camino, no las tres casillas por separado: así el botón y el
  // candado dicen siempre lo mismo.
  const siguiente = BLOQUES.find((b) => b.numero === m.numero + 1)
  const puedePasar =
    !!siguiente &&
    (sinCandados ||
      camino?.bloques.find((b) => b.numero === siguiente.numero)?.estado !== 'bloqueado')

  if (cerrado && enCurso) {
    return (
      <div className="ac-entra mx-auto max-w-[900px] px-5 py-6 sm:px-10 sm:py-10">
        <Panel borde="negro">
          <Cerrojo />
          <h1 className="mt-5 text-[24px] font-bold leading-[1.2] tracking-[-0.02em] text-neutral-900">
            {m.nombre} todavía no está abierto
          </h1>
          <p className="mt-3 max-w-md text-[13.5px] leading-[1.75] text-neutral-500">
            Cada módulo se abre al cerrar el anterior. Ahora estás en el{' '}
            {enCurso.numero}, {enCurso.nombre}: cierra sus tres casillas y este
            se abre solo.
          </p>
          <Link
            href={`/formacion/${idModuloDe(enCurso.numero)}`}
            prefetch
            className="mt-7 inline-flex items-center gap-2 rounded-lg bg-salvaje-deep px-6 py-3 text-[13.5px] font-bold text-white"
          >
            Ir al módulo {enCurso.numero}
            <span aria-hidden className="text-[11px] opacity-60">
              →
            </span>
          </Link>
        </Panel>
      </div>
    )
  }


  return (
    <div className="ac-entra mx-auto max-w-[900px] px-5 py-6 sm:px-10 sm:py-10">
      <header className="mb-8">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          Módulo {m.numero} · Formación
        </p>
        <h1 className="mt-2.5 text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-neutral-900">
          {m.nombre}
        </h1>
        <p className="mt-2.5 max-w-xl text-[14px] leading-[1.7] text-neutral-500">
          {m.proposito}
        </p>
      </header>

      {m.lecciones.length === 0 ? (
        <section className="rounded-2xl border border-neutral-200 bg-cream px-8 py-9 text-center">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-400">
            Todavía sin clases
          </p>
          <p className="mx-auto mt-4 max-w-md text-[13.5px] leading-[1.7] text-neutral-600">
            Las clases de este módulo aún no están cargadas. En cuanto lo estén,
            aparecen aquí.
          </p>
        </section>
      ) : (
        <Aula moduloId={m.id} lecciones={m.lecciones} />
      )}

      {/* ── LA META ──
          Al final del último módulo y en ningún otro sitio. Aquí es
          donde el camino tiene línea de llegada: o se cuenta cómo fue,
          o se pone fecha al siguiente. */}
      {m.numero === 11 && <LaMeta facturado={cifras?.todo.facturado ?? null} />}

      {/* ── DONDE DESEMBOCA ──
          El módulo no termina al ver el último vídeo, termina al
          entregar. Esa acción vive DENTRO del checklist, como su
          segunda casilla: tenerla además en un panel aparte encima
          decía lo mismo dos veces y dejaba en duda cuál mandaba. */}
      {bloque && launch && (
        <CierreModulo
          launchId={launch.id}
          bloque={bloque.numero}
          inicial={cierre}
          contestadas={contestadas}
          accion={bloque.accion}
          hecho={bloque.hecho}
          hecho2={bloque.hecho2}
          ruta={bloque.ruta}
          siguiente={
            siguiente
              ? { nombre: siguiente.nombre, ruta: `/formacion/${idModuloDe(siguiente.numero)}` }
              : null
          }
          abiertoYa={puedePasar}
        />
      )}

      {/* La salida, para los módulos que todavía no tienen checklist.
          Los que lo tienen la pintan dentro, donde se sabe al instante
          si las tres casillas están puestas. */}
      {!(bloque && launch) && (
        <>
        {/* ── LA SALIDA DEL MÓDULO ──
            Volver al camino, y pasar al siguiente.

            El de pasar sale SIEMPRE, también cuando todavía no se puede,
            y entonces apagado y con el motivo al lado. Un botón que
            desaparece se lee como un fallo; uno apagado que dice por qué
            se lee como lo que es: te falta cerrar esto. */}
        <div className="mt-8 flex flex-wrap items-center gap-4">
          <Link
            href="/camino"
            prefetch
            className="text-[12.5px] font-semibold text-salvaje transition-colors hover:text-salvaje-deep"
          >
            ← Volver a tu camino
          </Link>

          {siguiente && (
            <div className="ml-auto flex flex-wrap items-center gap-3">
              {puedePasar ? (
                <Link
                  href={`/formacion/${idModuloDe(siguiente.numero)}`}
                  prefetch
                  className="bg-salvaje-deep inline-flex items-center gap-2.5 rounded-lg px-6 py-3 text-[13px] font-bold text-white"
                >
                  Pasar a {siguiente.nombre}
                  <span aria-hidden className="text-[11px] opacity-60">
                    →
                  </span>
                </Link>
              ) : (
                <>
                  <span className="text-[12px] text-neutral-400">
                    Cierra las tres casillas y se abre
                  </span>
                  <span className="inline-flex cursor-not-allowed items-center gap-2.5 rounded-lg border border-neutral-200 bg-neutral-50 px-6 py-3 text-[13px] font-bold text-neutral-300">
                    Pasar a {siguiente.nombre}
                    <span aria-hidden className="text-[11px]">
                      →
                    </span>
                  </span>
                </>
              )}
            </div>
          )}
        </div>
        </>
      )}

      <Sello />
    </div>
  )
}

/**
 * El candado de la pantalla cerrada.
 *
 * El mismo dibujo que el del menú, a mayor tamaño y en tinta clara:
 * aquí no es un aviso al margen, es de lo que va la pantalla.
 */
function Cerrojo() {
  return (
    <svg
      width="30"
      height="30"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      className="text-neutral-300"
    >
      <rect
        x="4.5"
        y="10.5"
        width="15"
        height="10.5"
        rx="2.6"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <path
        d="M8.2 10.5V7.6a3.8 3.8 0 0 1 7.6 0v2.9"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  )
}
