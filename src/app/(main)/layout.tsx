import type { ReactNode } from 'react'
import { AppShell } from '@/shared/components/layout/AppShell'
import { RedDeSeguridad } from '@/shared/components/guardado/RedDeSeguridad'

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
 */
export default function MainLayout({ children }: { children: ReactNode }) {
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
