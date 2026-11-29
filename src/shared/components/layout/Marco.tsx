'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { Topbar } from './Topbar'

/**
 * EL MARCO DE LA APLICACIÓN, en ordenador y en el móvil.
 *
 * En ordenador es lo de siempre: el menú a la izquierda, fijo, y el
 * contenido al lado.
 *
 * En el móvil, el menú ocupaba 228 de los 375 píxeles de la pantalla y
 * dejaba al contenido una columna en la que el título se partía por la
 * mitad y los párrafos caían a una palabra por línea. Ahí pasa a ser un
 * cajón: sale al pulsar el botón, se cierra al tocar fuera, al pulsar
 * Escape y al cambiar de pantalla.
 *
 * `100svh` y no `100vh`: en el móvil, `vh` mide la ventana sin la barra
 * del navegador, así que la aplicación se salía por debajo justo lo que
 * mide esa barra.
 */
export function Marco({
  menu,
  titulo,
  frase,
  acciones,
  children,
}: {
  menu: ReactNode
  titulo?: string
  /** La frase del día, calculada en el servidor. */
  frase?: string
  acciones: ReactNode
  children: ReactNode
}) {
  const [abierto, setAbierto] = useState(false)
  const ruta = usePathname()

  // Al navegar se cierra solo. Un cajón que se queda abierto encima de
  // la pantalla a la que acabas de entrar obliga a cerrarlo a mano cada
  // vez, que es la forma más rápida de que nadie use el menú.
  useEffect(() => setAbierto(false), [ruta])

  useEffect(() => {
    if (!abierto) return
    const alTeclear = (e: KeyboardEvent) => e.key === 'Escape' && setAbierto(false)
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  }, [abierto])

  return (
    <div className="flex h-[100svh] overflow-hidden">
      <div
        className={`fixed inset-y-0 left-0 z-50 transition-transform duration-200 ease-out lg:static lg:z-auto lg:translate-x-0 ${
          abierto ? 'translate-x-0 shadow-2xl' : '-translate-x-full lg:shadow-none'
        }`}
      >
        {menu}
      </div>

      {abierto && (
        <button
          type="button"
          aria-label="Cerrar el menú"
          onClick={() => setAbierto(false)}
          className="fixed inset-0 z-40 bg-neutral-900/45 lg:hidden"
        />
      )}

      {/* `min-w-0` es lo que impide que el contenido empuje el marco a lo
          ancho: sin él, una tabla o una palabra larga estiran la columna
          y aparece un desplazamiento horizontal en toda la aplicación. */}
      <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Topbar
          titulo={titulo}
          frase={frase}
          acciones={acciones}
          izquierda={
            <button
              type="button"
              onClick={() => setAbierto(true)}
              aria-label="Abrir el menú"
              className="-ml-1.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg text-salvaje-deep transition-colors hover:bg-neutral-100 lg:hidden"
            >
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path
                  d="M4 7h16M4 12h16M4 17h16"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          }
        />
        <div className="flex-1 overflow-y-auto bg-off-white p-4 sm:p-6">{children}</div>
      </main>
    </div>
  )
}
