import type { ReactNode } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getMyProfile } from '@/lib/supabase/profile'
import {
  getActiveLaunchServer,
  listMyLaunches,
  getLaunchCapacity,
} from '@/features/launch/services/launchService'
import { getCamino } from '@/features/camino/services/caminoService'
import { soyAdmin } from '@/lib/supabase/admin'
import { tieneAccesoCompleto } from '@/features/camino/accesoCompleto'
import { getAvisos } from '@/features/avisos/servicio'
import { Campana } from '@/features/avisos/components/Campana'
import { Buscador } from '@/features/buscador/Buscador'
import { fraseDelDia, hoyEnEspana } from '@/features/frase/frases'
import { Retrato } from './Retrato'
import { Sidebar } from './Sidebar'
import { Marco } from './Marco'
import { signout } from '@/actions/auth'

interface AppShellProps {
  /** Opcional. Si no viene, la barra superior lo deduce de la ruta. */
  title?: string
  children: ReactNode
  /**
   * @deprecated MVP: el botón "Generar con IA" se quita siempre — la
   * generación masiva ocurre durante el onboarding, no se vuelve a
   * invocar manualmente. Mantenemos el prop para compatibilidad de la
   * API pero se ignora.
   */
  showGenerateButton?: boolean
}

export async function AppShell({ title, children }: AppShellProps) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const profile = await getMyProfile()

  const [launches, launch, capacity] = await Promise.all([
    listMyLaunches(),
    getActiveLaunchServer(),
    getLaunchCapacity(),
  ])

  // HASTA DÓNDE PUEDE ENTRAR HOY.
  //
  // Un módulo se abre cerrando el anterior, así que el menú necesita
  // saber en cuál está. Se calcula una vez aquí, en el marco, y no en
  // cada pantalla: `getCamino` está cacheado por petición, de modo que
  // la pantalla del camino reutiliza esta misma lectura.
  //
  // Rubén entra en todos: es quien monta los módulos y cargarlos
  // obligaría a cerrarlos uno a uno como un alumno. `null` significa
  // «sin candados», que es justo lo que necesita.
  const [camino, admin] = await Promise.all([
    launch ? getCamino(launch.id) : null,
    soyAdmin(),
  ])
  /**
   * `null` quiere decir "sin candados", que es como entra Rubén.
   *
   * Quien tiene acceso completo entra igual, pero OJO: esto no le
   * toca el progreso. `camino` sigue contando sus módulos cerrados de
   * verdad, su ficha sigue diciendo cero de once, y en Tu camino
   * sigue viendo por dónde va. Lo único que se le quita es el candado.
   */
  const moduloActual =
    admin || tieneAccesoCompleto(user.id) ? null : (camino?.actual?.numero ?? null)
  const avisos = await getAvisos()

  // La foto es la de su ficha, la que él sube en Los Salvajes.
  const { data: ficha } = await supabase
    .from('fichas_salvajes')
    .select('foto_url')
    .eq('id', user.id)
    .maybeSingle()

  const fullName = profile?.full_name ?? profile?.email ?? 'Usuario'
  const initial = (profile?.full_name ?? profile?.email ?? 'U').charAt(0).toUpperCase()
  // El SaaS NO se vende por suscripcion: es la entrega de 11.10K. Por
  // eso aqui no se habla de precios ni de tiers, solo de lo que puede
  // hacer la cuenta. El limite real vive en planLimits.ts:
  //   starter (por defecto) → 1 lanzamiento
  //   professional / pro    → 3 lanzamientos
  const userPlanLabel =
    capacity.max > 1 ? 'Acceso completo' : 'Tu lanzamiento'

  return (
    <Marco
      titulo={title}
      /* LA FRASE DEL DÍA, CALCULADA AQUÍ Y NO EN EL NAVEGADOR.
         Si la calculara el cliente, el servidor pintaría una barra
         sin frase y el navegador la metería después: un parpadeo en
         cada pantalla. Y si la calculara con la hora del servidor,
         que va en UTC, cambiaría a la una de la madrugada en España.
         Se calcula aquí con el día de España y llega hecha. */
      frase={fraseDelDia(hoyEnEspana())}
      menu={
        <Sidebar
          moduloActual={moduloActual}
          esAdmin={admin}
          launches={launches}
          activeLaunchId={profile?.active_launch_id ?? launch?.id ?? null}
          canCreate={capacity.canCreate}
          planLabel={userPlanLabel}
          used={capacity.used}
          max={capacity.max}
          userName={fullName}
          userInitial={initial}
          userPlanLabel={userPlanLabel}
        />
      }
      acciones={
        <>
          {/* La lupa antes de la campana: buscar es lo que se hace a
              diario, y los avisos solo cuando hay uno. */}
          <Buscador moduloActual={moduloActual} esAdmin={admin} />
          <Campana avisos={avisos} esAdmin={admin} />
          <Retrato
            foto={(ficha?.foto_url as string | null) || null}
            inicial={initial}
            nombre={fullName}
            plan={userPlanLabel}
            alSalir={
              <form action={signout}>
                <button
                  type="submit"
                  className="w-full px-4 py-2.5 text-left text-[13px] text-neutral-700 transition-colors hover:bg-neutral-50 hover:text-neutral-900"
                >
                  Cerrar sesión
                </button>
              </form>
            }
          />
        </>
      }
    >
      {children}
    </Marco>
  )
}
