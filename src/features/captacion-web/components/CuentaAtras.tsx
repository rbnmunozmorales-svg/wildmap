'use client'

import { useEffect, useState } from 'react'
import { momentoEvento } from '../tipos'

/**
 * LA CUENTA ATRÁS.
 *
 * Se calcula en el navegador y no en el servidor: una cuenta atrás
 * dibujada en el servidor nace congelada y miente desde el primer
 * segundo. Por eso arranca vacía y se rellena al montarse.
 */
export function CuentaAtras({
  fecha,
  hora,
  principal,
  acento,
}: {
  fecha: string | null
  hora: string | null
  principal: string
  acento: string
}) {
  const [t, setT] = useState<number | null>(null)

  useEffect(() => {
    const cuando = momentoEvento(fecha, hora)
    if (!cuando) return
    const calcular = () => setT(cuando.getTime() - Date.now())
    calcular()
    const id = setInterval(calcular, 1000)
    return () => clearInterval(id)
  }, [fecha, hora])

  if (t === null) return null
  if (t <= 0) {
    return (
      <p className="text-center text-[15px] font-bold" style={{ color: principal }}>
        El evento está a punto de empezar
      </p>
    )
  }

  const dias = Math.floor(t / 86_400_000)
  const horas = Math.floor((t / 3_600_000) % 24)
  const min = Math.floor((t / 60_000) % 60)
  const seg = Math.floor((t / 1000) % 60)

  const caja = (n: number, etiqueta: string) => (
    <div className="text-center">
      <div
        className="min-w-[74px] rounded-xl px-3 py-3 text-[30px] font-bold leading-none tabular-nums"
        style={{ background: `${principal}0D`, color: principal }}
      >
        {String(n).padStart(2, '0')}
      </div>
      <div
        className="mt-2 text-[10px] font-bold uppercase tracking-[0.16em]"
        style={{ color: acento }}
      >
        {etiqueta}
      </div>
    </div>
  )

  return (
    <div className="flex justify-center gap-3">
      {caja(dias, 'días')}
      {caja(horas, 'horas')}
      {caja(min, 'min')}
      {caja(seg, 'seg')}
    </div>
  )
}
