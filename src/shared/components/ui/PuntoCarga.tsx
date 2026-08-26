'use client'

import { useLinkStatus } from 'next/link'

/**
 * Senal INMEDIATA de que has pulsado.
 *
 * `useLinkStatus` se pone en `pending` en el mismo instante del clic,
 * antes de que salga ninguna peticion. Se pinta en el navegador, con
 * coste cero, asi que responde aunque la red tarde un segundo.
 *
 * Sin esto, entre el clic y la nueva pantalla no pasaba nada visible y
 * parecia que el boton estaba roto.
 *
 * Se usa DENTRO de un <Link>, que es lo que exige el hook.
 */
export function PuntoCarga() {
  const { pending } = useLinkStatus()
  if (!pending) return null

  return (
    <span
      role="status"
      aria-label="Cargando"
      className="ml-auto inline-block h-[11px] w-[11px] flex-shrink-0 animate-spin rounded-full border-[1.5px] border-nivel-marca-light/30 border-t-nivel-marca-light"
    />
  )
}
