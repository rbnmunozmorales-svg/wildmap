'use client'

import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LogoCompleto } from './Logo'
import { PuntoCarga } from '@/shared/components/ui/PuntoCarga'
import { LaunchSelector } from '@/features/launch/components/LaunchSelector'
import { numeroModuloDe } from '@/features/formacion/modulos'
import type { Launch } from '@/types/database'

type Nivel = 'marca' | 'monetiza' | 'sistematiza'

interface NavItemConfig {
  href: string
  label: string
  icon: string
  badge?: { value: string; color?: 'salvaje' | 'green' }
  /** El icono en oro. Lo llevan las entradas de formación. */
  oro?: boolean
  /** Sin construir todavia. Se ve, no se pulsa. */
  proximamente?: boolean
}

interface NavSectionConfig {
  label: string
  nivel: Nivel
  items: NavItemConfig[]
  /** Solo la ve Rubén. Para lo que todavía no se vende a nadie. */
  soloAdmin?: boolean
}

/**
 * LA ESCALERA
 *
 * Un color por escalon de producto. El usuario ve SIEMPRE el menu
 * entero: lo que no ha comprado sale apagado y con candado, porque
 * esas secciones son la mejor pagina de ventas del escalon siguiente.
 *
 *   marca        Aura Dorada  ·  oro          ·  crea tu marca
 *   monetiza     11.10K       ·  verde marca  ·  monetiza tu marca
 *   sistematiza  11.100K      ·  negro metal  ·  sistematiza tu negocio
 *
 * El orden NO es cronologico, es de construccion: el sistema se monta
 * de atras hacia delante. No puedes sembrar en el calentamiento lo que
 * aun no sabes que diras en el evento, ni prometer en la captacion un
 * bonus que no has decidido.
 *
 * Y por eso Marca va antes que Evento desde el 12 sep 2026: las
 * diapositivas se visten con su historia, su marca interna y su
 * branding. Montado al reves, el evento hay que volver a pintarlo
 * entero cuando por fin sabe de que color es su marca.
 */
const NIVEL_META: Record<
  Nivel,
  { producto: string; promesa: string; etiqueta: string; punto: string; titulo: string; barra: string }
> = {
  marca: {
    producto: 'Aura Dorada',
    promesa: 'crea tu marca',
    // Oro metalizado de verdad: degradado recortado sobre el texto.
    etiqueta: 'bg-oro-texto bg-clip-text text-transparent',
    punto: 'bg-nivel-marca-light',
    titulo: 'text-nivel-marca-light',
    barra: 'bg-nivel-marca-light/55',
  },
  monetiza: {
    producto: '11.10K',
    promesa: 'monetiza tu marca',
    etiqueta: 'bg-oro-texto bg-clip-text text-transparent',
    punto: 'bg-nivel-marca-light',
    titulo: 'text-white/80',
    barra: 'bg-white/25',
  },
  sistematiza: {
    producto: '11.100K',
    promesa: 'sistematiza tu negocio',
    etiqueta: 'bg-oro-texto bg-clip-text text-transparent',
    punto: 'bg-nivel-marca-light',
    titulo: 'text-white/55',
    barra: 'bg-white/20',
  },
}

/** Orden de las fases en pantalla.
 *
 *  Aura Dorada ('marca') esta FUERA a proposito, hasta que decidamos
 *  como se integra. Su ficha sigue viva en NIVEL_META, asi que
 *  devolverla es anadir 'marca' aqui delante y nada mas. */
const ORDEN_FASES: Nivel[] = ['monetiza', 'sistematiza']

const sections: NavSectionConfig[] = [
  {
    // Los dos primeros modulos tienen bloque propio, como los demas.
    // Agrupados bajo un "Empieza aqui" se perdian: el menu tiene que
    // enseñar los ONCE pasos, no nueve y un cajon.
    label: 'Brújula',
    nivel: 'monetiza',
    items: [
      { href: '/formacion/brujula', label: 'Formación', icon: '▶', oro: true },
      { href: '/mision', label: 'Mi misión', icon: '✦' },
    ],
  },
  {
    label: 'Mindset',
    nivel: 'monetiza',
    items: [
      { href: '/formacion/mindset', label: 'Formación', icon: '▶', oro: true },
    ],
  },
  {
    label: 'Fundamentos',
    nivel: 'monetiza',
    items: [
      { href: '/formacion/fundamentos', label: 'Formación', icon: '▶', oro: true },
      { href: '/mi-lanzamiento/avatar', label: 'Avatar', icon: '◉' },
      { href: '/mi-lanzamiento/oferta', label: 'Oferta', icon: '◇' },
    ],
  },
  {
    // Marca es el BLOQUE 5 de 11.10K, no una seccion de Aura Dorada.
    // Que ademas se refuerce cada semana en Aura Dorada no la convierte
    // en de otro producto.
    label: 'Marca',
    nivel: 'monetiza',
    // Las cuatro piezas de Marca, en el orden en que se trabajan:
    // primero quién eres (tu historia), después desde dónde hablas
    // (marca interna), después cómo se te ve (branding) y por último
    // qué publicas con todo eso (sistema de contenido).
    //
    // Tu dominio fuera del menú por ahora, 8 sep 2026. La pantalla y el
    // dato guardado siguen en /marca/dominio: se vuelve a enseñar
    // cambiando esta línea.
    items: [
      { href: '/formacion/marca', label: 'Formación', icon: '▶', oro: true },
      { href: '/marca/historia', label: 'Tu historia', icon: '✦' },
      { href: '/marca/interna', label: 'Marca interna', icon: '◈' },
      { href: '/marca/branding', label: 'Marca externa', icon: '◐' },
      { href: '/marca/contenido', label: 'Sistema de contenido', icon: '⬚' },
    ],
  },
  {
    label: 'Evento',
    nivel: 'monetiza',
    items: [
      { href: '/formacion/evento', label: 'Formación', icon: '▶', oro: true },
      { href: '/mi-lanzamiento/evento', label: 'Tu evento', icon: '◈' },
      /* La página donde se apuntan. Va aquí porque se escribe sola con
         lo de arriba, y porque sin ella un evento no se puede llenar. */
      { href: '/landing/captacion', label: 'Tu página de captación', icon: '⌗' },
      /* TU PRESENTACIÓN, fuera del menú el 15 oct 2026.
         Generaba las diapositivas solas y Rubén dice que todavía no
         salen del todo bien, así que nadie debe usarla hasta que lo
         estén. La pantalla sigue viva en su dirección para quien ya
         tenga una hecha, pero no se entra desde aquí.
         Lo importante: las cinco respuestas y las TRES CLAVES no
         estaban ahí, están en "Tu evento". Esas claves las usan la
         página de captación y dos mensajes del calentamiento, así que
         no se podían perder. */
      { href: '/mi-lanzamiento/checklist', label: 'Plan de acción', icon: '☑' },
    ],
  },
  {
    // No es "Ventas" a secas: lo que se entrena aquí es cómo se
    // comunica, y la venta es la consecuencia. El nombre del menú y el
    // del módulo tienen que decir lo mismo.
    label: 'Comunicación y ventas',
    nivel: 'monetiza',
    items: [
      { href: '/formacion/ventas', label: 'Formación', icon: '▶', oro: true },
      { href: '/ventas/ofrenda', label: 'Guion OFRENDA', icon: '☎' },
    ],
  },
  {
    label: 'Captación',
    nivel: 'monetiza',
    items: [
      { href: '/formacion/captacion', label: 'Formación', icon: '▶', oro: true },
      // CONTENIDO ORGÁNICO, FUERA DEL MENÚ DE MOMENTO. 15 sep 2026.
      //
      // Las quince piezas atadas a la fecha del evento viven en
      // /mi-lanzamiento/contenido y la pantalla sigue entera y
      // funcionando: solo se ha quitado la entrada del menú hasta
      // decidir cómo se estructura. Para devolverla, se descomenta
      // esta línea y ya está.
      // { href: '/mi-lanzamiento/contenido', label: 'Contenido orgánico', icon: '⬚' },
      /* LA PÁGINA DE CAPTACIÓN SE MUDÓ AL MÓDULO DE EVENTO, 21 oct 2026.
         Vivía aquí, en el bloque 7, y eso la dejaba fuera de alcance
         justo cuando hace falta: una página hay que publicarla semanas
         ANTES del evento, y aquí quedaba detrás de Comunicación y
         ventas, que es algo que se usa DESPUÉS.
         Y además se alimenta entera del bloque 5: el nombre del
         evento, la promesa y las tres claves se escriben en Tu evento.
         Su sitio es al lado de esos datos. Aquí se queda lo de LLENAR
         la página, que es otra cosa. */
      // El parte diario de la campaña. Va aquí y no en Post
      // lanzamiento porque se hace MIENTRAS corre y todavía se puede
      // corregir; lo de Post lanzamiento es el recuento de después.
      { href: '/mi-lanzamiento/parte', label: 'Los tres números', icon: '⊙' },
      { href: '/crm', label: 'Personas', icon: '◉' },
    ],
  },
  {
    label: 'Calentamiento',
    nivel: 'monetiza',
    items: [
      { href: '/formacion/calentamiento', label: 'Formación', icon: '▶', oro: true },
      // Correos fuera por ahora: el calentamiento se hace en el grupo,
      // y una pantalla de correos vacía al lado solo es una tarea más
      // que nadie ha pedido. La pantalla sigue existiendo en /email.
      //
      // Y la conexión por QR también fuera, 10 sep 2026: enviaba los
      // mensajes sola a cambio de arriesgar el número de la persona.
      { href: '/mi-lanzamiento/calentamiento', label: 'Qué escribir y cuándo', icon: '◍' },
    ],
  },
  {
    // La entrega basica vive en 11.10K para que el alumno no se quede
    // colgado justo despues de vender. La version avanzada (academia
    // propia, automatizaciones) es 11.100K, y desde aqui se ofrecera
    // el salto cuando la quiera.
    label: 'Entrega',
    nivel: 'monetiza',
    items: [
      { href: '/formacion/entrega', label: 'Formación', icon: '▶', oro: true },
    ],
  },
  {
    // Bloque 10. Aqui el alumno mete los numeros de su lanzamiento, y
    // de aqui salen el Panel y Resultados. Antes esos datos solo se
    // podian meter a mano en la base de datos, asi que el panel de un
    // cliente nuevo estaba condenado a quedarse vacio.
    label: 'Post lanzamiento',
    nivel: 'monetiza',
    items: [
      { href: '/formacion/post-evento', label: 'Formación', icon: '▶', oro: true },
      { href: '/post-lanzamiento', label: 'Datos del lanzamiento', icon: '⊞' },
    ],
  },
  {
    // Bloque 11, el ultimo. El segundo lanzamiento, ya con dinero
    // cobrado: publicidad de verdad y pagina de venta propia.
    label: 'Lanzamiento Pro',
    nivel: 'monetiza',
    items: [
      { href: '/formacion/lanzamiento', label: 'Formación', icon: '▶', oro: true },
      /* "Captación avanzada" fuera el 16 oct 2026. Llevaba a la misma
         pantalla que Captación del bloque 7, así que prometía algo
         avanzado y entregaba lo de siempre. Vuelve cuando haya detrás
         lo que el nombre dice. */
    ],
  },
  {
    // LA PRIMERA PIEZA DE 11.100K, 7 sep 2026.
    //
    // No es un panel de Rubén: es la lista de clientes que tendrá
    // cualquier salvaje de 11.100K, y Rubén la estrena con sus
    // alumnos de 11.10K dentro. Todo cuelga de su dueño, así que el
    // día que se abra el escalón funciona sin tocar nada.
    label: 'Tu negocio',
    nivel: 'sistematiza',
    // Es de 11.100K y todavía no se vende. Hasta que se abra el
    // escalón, en el menú de un cliente de 11.10K solo es una puerta a
    // una habitación que no ha comprado.
    soloAdmin: true,
    items: [
      { href: '/clientes', label: 'Tus clientes', icon: '◉' },
    ],
  },
]

/**
 * Uno de los tres enlaces fijos de arriba.
 *
 * Abierto se marca EXACTAMENTE igual que una seccion desplegable del
 * menu: filete de oro a la izquierda y texto en oro metalizado. Antes
 * se distinguia solo por un borde palido y un fondo un poco mas claro,
 * asi que el ojo tenia que buscar cual estaba abierto en vez de verlo.
 */
function EnlaceFijo({
  href,
  icono,
  punto,
  activo,
  children,
}: {
  href: string
  /** Un glifo. Se ignora si viene `punto`. */
  icono?: string
  /** Un circulo relleno, para los Directos. Es el rojo de grabando. */
  punto?: string
  activo: boolean
  children: ReactNode
}) {
  return (
    <Link
      href={href}
      prefetch
      aria-current={activo ? 'page' : undefined}
      className={`relative mb-[5px] flex items-center gap-2.5 overflow-hidden rounded-md border py-[10px] pl-3 pr-2.5 text-[13px] transition-all ${
        activo
          ? 'border-nivel-marca-light/35 bg-white/[0.09] shadow-[inset_0_1px_0_rgba(255,255,255,0.07)]'
          : 'border-white/[0.07] bg-white/[0.025] text-white/75 hover:border-white/20 hover:bg-white/[0.06] hover:text-white'
      }`}
    >
      {/* El filete de oro, el mismo ancla visual que en las secciones */}
      <span
        aria-hidden
        className={`absolute inset-y-0 left-0 w-[3px] transition-all ${
          activo ? 'bg-metal-oro' : 'bg-white/[0.06]'
        }`}
      />
      <span
        className={`flex w-[16px] justify-center text-center text-[13px] ${
          activo ? 'text-nivel-marca-light' : 'opacity-85'
        }`}
      >
        {punto ? (
          <span
            aria-hidden
            className={`h-[9px] w-[9px] rounded-full ${punto}`}
            style={{
              boxShadow:
                'inset 0 1px 0 rgba(255,255,255,0.45), 0 0 8px rgba(226,74,74,0.55)',
            }}
          />
        ) : (
          icono
        )}
      </span>
      <span
        className={`flex-1 transition-colors ${
          activo ? 'bg-oro-texto bg-clip-text font-bold text-transparent' : ''
        }`}
      >
        {children}
      </span>
      <PuntoCarga />
    </Link>
  )
}

interface SidebarProps {
  /**
   * El módulo en el que está hoy. Todo lo que va DESPUÉS se ve con
   * candado: un módulo se abre cerrando el anterior, no antes.
   *
   * `null` mientras no hay lanzamiento activo. Entonces no se bloquea
   * nada: no hay progreso que leer, y un candado sin motivo se lee
   * como una avería.
   */
  moduloActual: number | null
  /** Solo Rubén crea lanzamientos a mano. */
  esAdmin?: boolean
  launches: Launch[]
  activeLaunchId: string | null
  canCreate: boolean
  planLabel: string
  used: number
  max: number
  userName?: string | null
  userInitial?: string
  userPlanLabel?: string
}

export function Sidebar({
  moduloActual,
  esAdmin = false,
  launches,
  activeLaunchId,
  canCreate,
  planLabel,
  used,
  max,
  userName = 'Usuario',
  userInitial = 'U',
  userPlanLabel = 'Plan Starter',
}: SidebarProps) {
  const pathname = usePathname()

  // Se abre sola la seccion de la pantalla en la que estas, y SOLO esa.
  //
  // Antes, si no coincidia ninguna, se abria Fundamentos por defecto.
  // Eso significaba que al entrar en el panel, en el camino o en la
  // familia, se desplegaba sola una seccion con la que no estabas
  // haciendo nada. El menu tiene que abrirse callado.
  const seccionDeLaRuta = () =>
    sections.find((sec) =>
      sec.items.some(
        (it) => pathname === it.href || pathname.startsWith(it.href),
      ),
    )?.label ?? null

  const [seccionAbierta, setSeccionAbierta] = useState<string | null>(seccionDeLaRuta)

  /**
   * ¿Esta sección todavía está cerrada?
   *
   * Se mira por su enlace de formación, no por el nombre: el rótulo
   * del menú y el del camino no tienen por qué coincidir, y atarlos
   * por texto se rompe el día que alguien cambia una palabra.
   *
   * Las secciones sin formación (las de 11.100K) no se tocan: ese
   * candado es de otro producto y lo lleva el plan, no el progreso.
   */
  const bajoLlave = (sec: NavSectionConfig) => {
    // El administrador entra en todos. Las pantallas ya le dejan pasar;
    // sin esta línea el menú le seguía pintando candados encima de
    // puertas que para él están abiertas.
    if (esAdmin) return false
    if (moduloActual === null) return false
    const formacion = sec.items.find((it) => it.href.startsWith('/formacion/'))
    if (!formacion) return false
    const numero = numeroModuloDe(formacion.href.replace('/formacion/', ''))
    /**
     * ⛔ EL MÓDULO EN EL QUE ESTÁS NUNCA VA BAJO LLAVE.
     *
     * `moduloActual` NO es el módulo en el que estás: es cuántos
     * llevas SUPERADOS. Quien ha cerrado seis está trabajando el
     * séptimo. Aquí se comparaba contra los superados, así que el
     * candado caía exactamente sobre el módulo que tocaba hacer.
     *
     * Y era un callejón sin salida: para cerrar un módulo hay que
     * marcar su formación como vista, la formación vive dentro de esa
     * sección, y la sección no abría. No se podía avanzar ni
     * equivocándose.
     *
     * Por eso se suma uno: se abre hasta el que estás haciendo,
     * incluido. Es la misma regla que ya usa Tu camino, donde el
     * primero no superado se pinta como "aquí" y se puede entrar.
     *
     * Brújula y Mindset están abiertos desde el primer día, así que el
     * candado nunca cae sobre ellos aunque lleve cero superados.
     */
    return numero !== null && numero > Math.max(moduloActual + 1, 2)
  }

  useEffect(() => {
    const encontrada = sections.find((sec) =>
      sec.items.some(
        (it) => pathname === it.href || pathname.startsWith(it.href),
      ),
    )?.label
    if (encontrada) setSeccionAbierta(encontrada)
  }, [pathname])

  return (
    <nav className="relative flex h-[100svh] w-sidebar flex-shrink-0 flex-col overflow-y-auto text-white"
      // Degradado escrito a mano y NO con clases de Tailwind.
      //
      // Las posiciones de parada (`from-78%`, `via-93%`) NO se generan
      // en esta version, comprobado midiendo en el navegador. Al
      // descartarse, el degradado caia en las posiciones por defecto
      // (0%, 50%, 100%) y el negro se comia medio menu.
      //
      // Aqui los porcentajes son exactos y no dependen de que Tailwind
      // los reconozca: teal de marca hasta el 72%, negro al fondo.
      style={{
        background:
          'linear-gradient(to bottom, #244B4B 0%, #244B4B 72%, #12201F 88%, #000000 100%)',
      }}>
      <Link
        href="/camino"
        prefetch
        className="relative z-10 block border-b border-white/10 px-4 pb-4 pt-5 transition-colors hover:bg-white/[0.04]"
      >
        <LogoCompleto width={150} className="mx-auto h-auto" />
      </Link>

      {/* Por encima del resto del menu.
          El selector y los enlaces estaban todos en z-10, asi que su
          desplegable, aunque es blanco y va en z-50, quedaba DEBAJO de
          los enlaces: se veian "Tu camino" y "Resultados" escritos
          encima del panel. Un z-index solo compite dentro de su capa,
          y aqui la capa la marca este contenedor, no el hijo. */}
      <div className="relative z-30">
        <LaunchSelector
        esAdmin={esAdmin}
        launches={launches}
        activeLaunchId={activeLaunchId}
        canCreate={canCreate}
        planLabel={planLabel}
        used={used}
        max={max}
        />
      </div>

      {/* DOS pantallas fijas, no cuatro.
          Antes había también un panel de control y unos resultados.
          Las tres contestaban la misma pregunta, "¿cómo voy?", y tener
          tres puertas al mismo sitio no daba opciones: daba duda sobre
          por dónde entrar. El camino se queda como única entrada, y a
          los resultados se llega desde los números que hay bajo el
          mapa, que es donde nacen. */}
      <div className="relative z-10 px-2 pt-2">
        <EnlaceFijo href="/camino" icono="◈" activo={pathname.startsWith('/camino')}>
          Tu camino
        </EnlaceFijo>
        <EnlaceFijo href="/familia" icono="❖" activo={pathname.startsWith('/familia')}>
          Los Salvajes
        </EnlaceFijo>
      </div>

      <div className="relative z-10 flex flex-1 flex-col px-2 pt-1">
        {ORDEN_FASES.map((nivel) => {
          const meta = NIVEL_META[nivel]
          const deLaFase = sections.filter(
            (sec) => sec.nivel === nivel && (!sec.soloAdmin || esAdmin),
          )
          // Una fase sin secciones NO desaparece: sigue mostrando su
          // cabecera y su promesa. Ver lo que todavia no tienes es
          // parte de lo que compras.

          return (
            <div
              key={nivel}
              className={
                nivel === 'sistematiza'
                  ? // 11.100K es el escalon de arriba de la escalera y su
                    // color es el negro metalizado. El degradado arranca
                    // justo donde empieza la fase, sangrando a los bordes
                    // del menu, para que se lea como otro territorio.
                    'mt-6 flex flex-1 flex-col'
                  : 'mb-3.5'
              }
            >
              {/* Cabecera de fase. Dice de que producto es este tramo. */}
              <div className="mb-2 border-t border-nivel-marca-light/25 px-2 pb-1 pt-3.5">
                <div className="flex items-center gap-1.5">
                  <span className={`h-1 w-1 flex-shrink-0 rounded-full ${meta.punto}`} />
                  <span
                    className={`text-[9.5px] font-bold uppercase tracking-[0.24em] ${meta.etiqueta}`}
                  >
                    {meta.producto}
                  </span>
                </div>
                <div className="mt-0.5 pl-[10px] text-[9px] uppercase tracking-[0.1em] text-white/25">
                  {meta.promesa}
                </div>
              </div>

              {/* Los directos van AQUÍ, pegados a Brújula y no arriba
                  con el panel. Son parte de la formación, no una
                  pantalla de consulta, así que su sitio es la cabecera
                  de los módulos. El punto rojo es el de grabando y solo
                  se usa aquí: si apareciera en otro lado dejaría de
                  significar nada. */}
              {nivel === 'monetiza' && (
                <>
                  {/* Aura Dorada arriba, 11.10K debajo. El orden no es
                      alfabético: Aura Dorada es la puerta de abajo de
                      la escalera y la mentoría a la que va más gente. */}
                  <EnlaceFijo
                    href="/directos/aura"
                    punto="bg-metal-rojo"
                    activo={pathname === '/directos/aura'}
                  >
                    Directos Aura Dorada
                  </EnlaceFijo>
                  <EnlaceFijo
                    href="/directos"
                    punto="bg-metal-rojo"
                    activo={pathname === '/directos'}
                  >
                    Directos 11.10K
                  </EnlaceFijo>
                </>
              )}

              {deLaFase.map((section) => {
                const cerrada = bajoLlave(section)
                const abierta = !cerrada && seccionAbierta === section.label
                return (
                  <div key={section.label} className="mb-[5px]">
                    <button
                      type="button"
                      onClick={() =>
                        !cerrada && setSeccionAbierta(abierta ? null : section.label)
                      }
                      aria-expanded={abierta}
                      aria-disabled={cerrada}
                      title={
                        cerrada
                          ? 'Se abre al cerrar el módulo anterior'
                          : undefined
                      }
                      className={`group relative flex w-full items-center gap-2 overflow-hidden rounded-md border pl-3 pr-2.5 py-[9px] text-left transition-all ${
                        cerrada
                          ? 'cursor-default border-white/[0.05] bg-white/[0.012]'
                          : abierta
                            ? 'border-nivel-marca-light/35 bg-white/[0.09] shadow-[inset_0_1px_0_rgba(255,255,255,0.07)]'
                            : 'border-white/[0.07] bg-white/[0.025] hover:border-white/20 hover:bg-white/[0.06]'
                      }`}
                    >
                      {/* Barra de color de la fase, el ancla visual del minibanner */}
                      <span
                        aria-hidden
                        className={`absolute inset-y-0 left-0 w-[3px] transition-all ${
                          cerrada ? 'bg-white/10' : abierta ? 'bg-metal-oro' : meta.barra
                        }`}
                      />

                      <span
                        className={`flex-1 text-[10.5px] uppercase tracking-[0.14em] transition-colors ${
                          cerrada
                            ? 'font-semibold text-white/25'
                            : abierta
                              ? 'bg-oro-texto bg-clip-text font-bold text-transparent'
                              : `font-semibold ${meta.titulo}`
                        }`}
                      >
                        {section.label}
                      </span>

                      {cerrada ? (
                        <Candado />
                      ) : (
                        <span
                          className={`text-[8px] leading-none transition-colors ${
                            abierta ? 'text-nivel-marca-light' : 'text-white/25'
                          }`}
                          aria-hidden
                        >
                          {abierta ? '▼' : '▶'}
                        </span>
                      )}
                    </button>

                    {abierta && (
                      /* Los hijos CUELGAN del padre por un raíl, no por
                         una caja. Antes llevaban el mismo borde y el
                         mismo fondo que la cabecera, asi que padre e
                         hijo pesaban igual y el desplegable se leia
                         como una lista plana. La jerarquia se hace con
                         sangrado, tamaño y aire. */
                      <div className="mb-2 ml-[10px] mt-1.5 flex flex-col border-l border-white/[0.10] pl-3">
                        {section.items.map((item) => {
                          const isActive =
                            pathname === item.href ||
                            pathname.startsWith(item.href)
                          return <NavItem key={item.href} {...item} isActive={isActive} />
                        })}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>

      <Comunidad />

      <div className="relative z-10 border-t border-white/10 p-2">
        <div className="flex items-center gap-2.5 rounded-sm px-2.5 py-1.5 transition-colors hover:bg-white/[0.07]">
          <div className="flex h-[30px] w-[30px] flex-shrink-0 items-center justify-center rounded-full border-[1.5px] border-white/25 bg-white/15 text-xs font-bold text-white">
            {userInitial}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-bold text-white/85">{userName}</div>
            <div className="truncate text-[11px] text-white/40">{userPlanLabel}</div>
          </div>
        </div>
      </div>
    </nav>
  )
}

/**
 * El candado de un módulo que aún no toca.
 *
 * Dibujado, no un emoji: los emojis los pinta el sistema operativo con
 * su propio color y su propio peso, y aquí tiene que ser una línea
 * fina del mismo tono que el resto del menú.
 */
function Candado() {
  return (
    <svg
      width="11"
      height="11"
      viewBox="0 0 24 24"
      fill="none"
      aria-label="Bloqueado"
      className="flex-shrink-0 text-white/30"
    >
      <rect
        x="4.5"
        y="10.5"
        width="15"
        height="10.5"
        rx="2.6"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <path
        d="M8.2 10.5V7.6a3.8 3.8 0 0 1 7.6 0v2.9"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  )
}

/**
 * LO QUE VIVE FUERA DE AQUÍ.
 *
 * Va abajo del todo y separado del camino a propósito: no son pasos
 * suyos, son sitios de al lado. Puesto dentro de Fundamentos o de
 * Marca le estaríamos diciendo que el contenido está ahí.
 *
 * La academia de Aura Dorada vivía aquí como enlace a Systeme.
 * Retirada el 25 nov 2026 por decisión de Rubén. Quedan los dos
 * grupos. Los directos de Aura Dorada NO se tocan, siguen dentro.
 */
const FUERA = [
  {
    href: 'https://chat.whatsapp.com/I7SbhD49IL0KfoVTATl5BN?mode=gi_t',
    label: 'WhatsApp de 11.10K',
    icon: '◍',
  },
  {
    href: 'https://chat.whatsapp.com/CDkSbEYvNBb7R1F5JGEGAT?mode=gi_t',
    label: 'WhatsApp de Aura Dorada',
    icon: '◍',
  },
]

function Comunidad() {
  return (
    <div className="relative z-10 mt-auto border-t border-white/10 px-3 pb-1 pt-3">
      <p className="px-2 pb-1.5 text-[9.5px] font-bold uppercase tracking-[0.2em] text-white/30">
        Comunidad
      </p>
      {FUERA.map((e) => (
        <a
          key={e.href}
          href={e.href}
          target="_blank"
          rel="noopener noreferrer"
          className="group flex items-center gap-2.5 rounded-[5px] py-[7px] pl-2 pr-1.5 text-[12.5px] text-white/50 transition-colors hover:bg-white/[0.05] hover:text-white/90"
        >
          <span className="w-[14px] text-center text-[11px] opacity-50">{e.icon}</span>
          <span className="flex-1">{e.label}</span>
          <span
            aria-hidden
            className="text-[10px] text-white/25 transition-colors group-hover:text-white/50"
          >
            ↗
          </span>
        </a>
      ))}
    </div>
  )
}

function NavItem({
  href,
  label,
  icon,
  badge,
  proximamente,
  oro,
  isActive,
}: NavItemConfig & { isActive: boolean }) {
  if (proximamente) {
    return (
      <div
        className="flex cursor-default items-center gap-2.5 py-[7px] text-[12.5px] text-white/25"
        title="Todavía no está construido"
      >
        <span className="w-[14px] text-center text-[11px] opacity-50">{icon}</span>
        <span className="flex-1">{label}</span>
      </div>
    )
  }

  return (
    <Link
      href={href}
      // Descarga la pantalla antes de que la pulses. Con la base de
      // datos al otro lado del mundo, esto es lo que convierte un
      // clic de 3 segundos en uno instantaneo.
      prefetch
      className={`group relative flex items-center gap-2.5 rounded-[5px] py-[7px] pl-2 pr-1.5 text-[12.5px] transition-colors ${
        isActive
          ? 'font-semibold text-white'
          : 'text-white/55 hover:bg-white/[0.05] hover:text-white/90'
      }`}
    >
      {/* El activo se marca EN el raíl, con un trazo de oro. Un
          recuadro aqui volveria a igualar al hijo con el padre. */}
      {isActive && (
        <span
          aria-hidden
          className="absolute -left-[13px] top-1/2 h-[15px] w-[2px] -translate-y-1/2 rounded-full bg-metal-oro"
        />
      )}
      {/* La formacion lleva su play DENTRO de un circulo de oro fino.
          Suelto se confundia con la flecha que pliega la seccion, que
          es el mismo glifo. El circulo lo convierte en un boton de
          reproducir y deja de competir. */}
      {oro ? (
        <span
          aria-hidden
          className="flex h-[15px] w-[15px] flex-shrink-0 items-center justify-center rounded-full border border-nivel-marca-light/45 pl-[1px] text-[6px] text-nivel-marca-light transition-colors group-hover:border-nivel-marca-light group-hover:bg-nivel-marca-light/10"
        >
          ▶
        </span>
      ) : (
        <span
          className={`w-[14px] text-center text-[11px] ${
            isActive ? 'text-nivel-marca-light' : 'opacity-50'
          }`}
        >
          {icon}
        </span>
      )}
      <span className="flex-1">{label}</span>
      {/* Gira en el instante del clic, sin esperar a la red. */}
      <PuntoCarga />
      {badge && (
        <span
          className={`ml-auto rounded-full px-1.5 py-px text-[10px] font-bold text-white ${
            badge.color === 'green' ? 'bg-status-green' : 'bg-salvaje-light'
          }`}
        >
          {badge.value}
        </span>
      )}
    </Link>
  )
}
