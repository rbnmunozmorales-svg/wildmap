'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import { fotoOriginal, fotoPequena } from '@/shared/lib/foto-pequena'

/**
 * TU CARA, ARRIBA A LA DERECHA.
 *
 * Es la misma foto de tu ficha, no otra distinta: quien sube su foto
 * en Los Salvajes espera verla aquí.
 *
 * Y de ella cuelga el menú de la cuenta. Cerrar sesión estaba antes
 * como un botón permanente al lado del título, que es darle un sitio
 * fijo en pantalla a algo que se usa una vez al día como mucho.
 *
 * Se abre al pasar por encima y se cierra con un respiro de 180 ms:
 * sin esa espera, el menú desaparece en cuanto el ratón cruza el
 * hueco que hay entre la foto y él.
 */
export function Retrato({
  foto,
  inicial,
  nombre,
  plan,
  alSalir,
}: {
  foto: string | null
  inicial: string
  nombre: string
  plan: string
  /** El formulario de cerrar sesión, que vive en el servidor. */
  alSalir: React.ReactNode
}) {
  const [abierto, setAbierto] = useState(false)
  const cuentaAtras = useRef<ReturnType<typeof setTimeout> | null>(null)

  const abrir = () => {
    if (cuentaAtras.current) clearTimeout(cuentaAtras.current)
    setAbierto(true)
  }
  const cerrar = () => {
    if (cuentaAtras.current) clearTimeout(cuentaAtras.current)
    cuentaAtras.current = setTimeout(() => setAbierto(false), 180)
  }

  return (
    <div className="relative" onMouseEnter={abrir} onMouseLeave={cerrar}>
      <button
        type="button"
        onClick={() => setAbierto(!abierto)}
        aria-haspopup="menu"
        aria-expanded={abierto}
        aria-label={nombre}
        className="flex h-9 w-9 flex-shrink-0 items-center justify-center overflow-hidden rounded-full border border-neutral-200 bg-salvaje-faint text-[12.5px] font-bold text-salvaje transition-colors hover:border-salvaje-pale"
      >
        {foto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={fotoPequena(foto, 36)} onError={fotoOriginal(foto)} alt="" className="h-full w-full object-cover" />
        ) : (
          inicial
        )}
      </button>

      {abierto && (
        <div className="absolute right-0 top-11 z-50 w-[220px] overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-lg">
          <div className="border-b border-neutral-100 px-4 py-3">
            <p className="truncate text-[13px] font-bold text-neutral-900">{nombre}</p>
            <p className="truncate text-[11.5px] text-neutral-500">{plan}</p>
          </div>

          <Link
            href="/familia/mi-ficha"
            prefetch
            onClick={() => setAbierto(false)}
            className="block px-4 py-2.5 text-[13px] text-neutral-700 transition-colors hover:bg-neutral-50 hover:text-neutral-900"
          >
            Mi ficha
          </Link>

          <div className="border-t border-neutral-100">{alSalir}</div>
        </div>
      )}
    </div>
  )
}
