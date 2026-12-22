import type { ReactNode } from 'react'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { AppShell } from '@/shared/components/layout/AppShell'
import { RedDeSeguridad } from '@/shared/components/guardado/RedDeSeguridad'
import { createClient } from '@/lib/supabase/server'
import { COOKIE_SELLO, leerSello } from '@/features/acceso/sello'

/**
 * EL MARCO VIVE AQUI, NO EN CADA PANTALLA.
 *
 * Antes las 11 pantallas montaban AppShell por su cuenta. Cada clic
 * obligaba al servidor a reconstruir el menu entero (sesion, perfil,
 * lanzamientos y plan, cuatro viajes a la base de datos) ademas de la
 * pantalla. Y el esqueleto de carga tapaba tambien el menu, asi que
 * cada navegacion parecia una recarga completa.
 *
 * En el layout, Next.js mantiene el menu montado entre pantallas:
 *   · Sus consultas se hacen UNA vez, no en cada clic.
 *   · El menu no parpadea, se queda fijo.
 *   · El esqueleto solo aparece en la zona de contenido.
 *
 * ⛔ SEGUNDO CANDADO DE 11.10K (22 dic 2026). Todo lo que cuelga de aquí
 * es de 11.10K. El proxy ya manda a /intensivo a quien solo tiene el
 * Intensivo, pero con una lista de rutas: una pantalla nueva que nadie
 * apunte en esa lista quedaría abierta. Aquí no hace falta acordarse
 * de nada: si su sello dice «solo Intensivo», no entra.
 */
export default async function MainLayout({ children }: { children: ReactNode }) {
  await soloOnceDiezK()
  return (
    <AppShell>
      {children}
      {/* La red va aquí y no en cada pantalla: así protege también a
          las que se escriban mañana, sin que nadie tenga que acordarse
          de enchufarla. */}
      <RedDeSeguridad />
    </AppShell>
  )
}

async function soloOnceDiezK() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return
  const sello = await leerSello((await cookies()).get(COOKIE_SELLO)?.value, user.id)
  if (sello && sello.p === 'intensivo' && !sello.a) redirect('/intensivo')
}
