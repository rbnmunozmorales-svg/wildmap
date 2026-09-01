'use client'

import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Logo } from './Logo'
import { PuntoCarga } from '@/shared/components/ui/PuntoCarga'
import { LaunchSelector } from '@/features/launch/components/LaunchSelector'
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
    // Marca es el BLOQUE 4 de 11.10K, no una seccion de Aura Dorada.
    // Que ademas se refuerce cada semana en Aura Dorada no la convierte
    // en de otro producto.
    label: 'Marca',
    nivel: 'monetiza',
    // Tres decisiones, no seis apartados. Los pilares, la paleta y la
    // bio son consecuencia de estas tres, no estan a su nivel.
    items: [
      { href: '/formacion/marca', label: 'Formación', icon: '▶', oro: true },
      { href: '/marca/quien', label: 'Quién eres', icon: '❦' },
      { href: '/marca/defiendes', label: 'Qué defiendes', icon: '◈' },
      { href: '/marca/brandbook', label: 'Tu brand book', icon: '✦' },
    ],
  },
  {
    label: 'Ventas',
    nivel: 'monetiza',
    items: [
      { href: '/formacion/ventas', label: 'Formación', icon: '▶', oro: true },
      { href: '/ventas/ofrenda', label: 'Guion OFRENDA', icon: '☎' },
      { href: '/landing/venta', label: 'Página de venta', icon: '⬚', proximamente: true },
      { href: '/ventas', label: 'Cobros', icon: '$' },
    ],
  },
  {
    label: 'Evento',
    nivel: 'monetiza',
    items: [
      { href: '/formacion/evento', label: 'Formación', icon: '▶', oro: true },
      { href: '/mi-lanzamiento/evento', label: 'Tu evento', icon: '◈' },
      { href: '/mi-lanzamiento/checklist', label: 'Checklist', icon: '☑' },
      { href: '/slides', label: 'Diapositivas', icon: '▭' },
    ],
  },
  {
    label: 'Calentamiento',
    nivel: 'monetiza',
    items: [
      { href: '/formacion/calentamiento', label: 'Formación', icon: '▶', oro: true },
      { href: '/mi-lanzamiento/calentamiento', label: 'Plan', icon: '◍' },
      { href: '/email', label: 'Correos', icon: '✉' },
      { href: '/whatsapp', label: 'WhatsApp', icon: '◍' },
    ],
  },
  {
    label: 'Captación',
    nivel: 'monetiza',
    items: [
      { href: '/formacion/captacion', label: 'Formación', icon: '▶', oro: true },
      { href: '/mi-lanzamiento/captacion', label: 'Contenido y anuncios', icon: '⬚' },
      { href: '/landing/captacion', label: 'Página de registro', icon: '⌗' },
      { href: '/crm', label: 'Personas', icon: '◉' },
    ],
  },
  {
    // Bloque 9. Aqui el alumno mete los numeros de su lanzamiento, y
    // de aqui salen el Panel y Resultados. Antes esos datos solo se
    // podian meter a mano en la base de datos, asi que el panel de un
    // cliente nuevo estaba condenado a quedarse vacio.
    label: 'Post lanzamiento',
    nivel: 'monetiza',
    items: [
      { href: '/formacion/post-evento', label: 'Formación', icon: '▶', oro: true },
      { href: '/post-lanzamiento', label: 'Datos del lanzamiento', icon: '⊞' },
      { href: '/resultados', label: 'Tus resultados', icon: '◫' },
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
      { href: '/entrega', label: 'Entrega tu formación', icon: '◨', proximamente: true },
    ],
  },
  {
    // Bloque 11, el ultimo. El segundo lanzamiento, ya con dinero
    // cobrado: publicidad de verdad y pagina de venta propia.
    label: 'Lanzamiento Pro',
    nivel: 'monetiza',
    items: [
      { href: '/formacion/lanzamiento', label: 'Formación', icon: '▶', oro: true },
      { href: '/mi-lanzamiento/captacion', label: 'Captación avanzada', icon: '⌁' },
      { href: '/landing/venta', label: 'Página de venta', icon: '⬚', proximamente: true },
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
  activo,
  children,
}: {
  href: string
  icono: string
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
        className={`w-[16px] text-center text-[13px] ${
          activo ? 'text-nivel-marca-light' : 'opacity-85'
        }`}
      >
        {icono}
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

  // Se abre sola la seccion de la pantalla en la que estas. Si no
  // coincide ninguna, arranca por Fundamentos, que es donde empieza
  // todo el mundo.
  const seccionDeLaRuta = () =>
    sections.find((sec) =>
      sec.items.some(
        (it) => pathname === it.href || (it.href !== '/dashboard' && pathname.startsWith(it.href)),
      ),
    )?.label ?? 'Fundamentos'

  const [seccionAbierta, setSeccionAbierta] = useState<string | null>(seccionDeLaRuta)

  useEffect(() => {
    const encontrada = sections.find((sec) =>
      sec.items.some(
        (it) => pathname === it.href || (it.href !== '/dashboard' && pathname.startsWith(it.href)),
      ),
    )?.label
    if (encontrada) setSeccionAbierta(encontrada)
  }, [pathname])

  return (
    <nav className="relative flex h-screen w-sidebar flex-shrink-0 flex-col overflow-y-auto text-white"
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
        href="/dashboard"
        prefetch
        className="relative z-10 flex items-center gap-2.5 border-b border-white/10 px-4 pb-4 pt-5 transition-colors hover:bg-white/[0.04]"
      >
        <Logo size={36} className="flex-shrink-0 rounded" />
        <div>
          <div className="text-base font-bold leading-none text-white">Tu negocio</div>
          <div className="mt-[3px] text-[9.5px] uppercase tracking-wider text-white/45">
            Emprendimiento Salvaje
          </div>
        </div>
      </Link>

      {/* Por encima del resto del menu.
          El selector y los enlaces estaban todos en z-10, asi que su
          desplegable, aunque es blanco y va en z-50, quedaba DEBAJO de
          los enlaces: se veian "Tu camino" y "Resultados" escritos
          encima del panel. Un z-index solo compite dentro de su capa,
          y aqui la capa la marca este contenedor, no el hijo. */}
      <div className="relative z-30">
        <LaunchSelector
        launches={launches}
        activeLaunchId={activeLaunchId}
        canCreate={canCreate}
        planLabel={planLabel}
        used={used}
        max={max}
        />
      </div>

      {/* Tres pantallas fijas, fuera de los desplegables.
          El camino es a donde se ENTRA (que toca ahora), el panel es a
          donde se VUELVE (como voy), resultados es de donde se VIENE.
          Ninguna de las tres se construye, por eso no son una fase. */}
      <div className="relative z-10 px-2 pt-2">
        <EnlaceFijo href="/camino" icono="◈" activo={pathname.startsWith('/camino')}>
          Tu camino
        </EnlaceFijo>
        <EnlaceFijo href="/dashboard" icono="⌂" activo={pathname === '/dashboard'}>
          Panel principal
        </EnlaceFijo>
        <EnlaceFijo href="/resultados" icono="◫" activo={pathname.startsWith('/resultados')}>
          Resultados
        </EnlaceFijo>
      </div>

      <div className="relative z-10 flex flex-1 flex-col px-2 pt-1">
        {ORDEN_FASES.map((nivel) => {
          const meta = NIVEL_META[nivel]
          const deLaFase = sections.filter((sec) => sec.nivel === nivel)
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

              {deLaFase.map((section) => {
                const abierta = seccionAbierta === section.label
                return (
                  <div key={section.label} className="mb-[5px]">
                    <button
                      type="button"
                      onClick={() => setSeccionAbierta(abierta ? null : section.label)}
                      aria-expanded={abierta}
                      className={`group relative flex w-full items-center gap-2 overflow-hidden rounded-md border pl-3 pr-2.5 py-[9px] text-left transition-all ${
                        abierta
                          ? 'border-nivel-marca-light/35 bg-white/[0.09] shadow-[inset_0_1px_0_rgba(255,255,255,0.07)]'
                          : 'border-white/[0.07] bg-white/[0.025] hover:border-white/20 hover:bg-white/[0.06]'
                      }`}
                    >
                      {/* Barra de color de la fase, el ancla visual del minibanner */}
                      <span
                        aria-hidden
                        className={`absolute inset-y-0 left-0 w-[3px] transition-all ${
                          abierta ? 'bg-metal-oro' : meta.barra
                        }`}
                      />

                      <span
                        className={`flex-1 text-[10.5px] uppercase tracking-[0.14em] transition-colors ${
                          abierta
                            ? 'bg-oro-texto bg-clip-text font-bold text-transparent'
                            : `font-semibold ${meta.titulo}`
                        }`}
                      >
                        {section.label}
                      </span>

                      <span
                        className={`text-[8px] leading-none transition-colors ${
                          abierta ? 'text-nivel-marca-light' : 'text-white/25'
                        }`}
                        aria-hidden
                      >
                        {abierta ? '▼' : '▶'}
                      </span>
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
                            (item.href !== '/dashboard' && pathname.startsWith(item.href))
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

      <div className="relative z-10 mt-auto border-t border-white/10 p-2">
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
