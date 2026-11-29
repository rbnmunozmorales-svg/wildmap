'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Panel } from '@/shared/components/ui/Panel'
import { SelectorRango } from './SelectorRango'
import type { Rango } from '../rango'
import type { Cifras } from '../services/panelService'

const EUR = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
  useGrouping: true,
})
const NUM = new Intl.NumberFormat('es-ES', { useGrouping: true })
const DIA = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' })

function Instagram() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden fill="currentColor">
      <path d="M12 2.16c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.23.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.42.36 1.06.41 2.23.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.23-.22.56-.48.96-.9 1.38-.42.42-.82.68-1.38.9-.42.16-1.06.36-2.23.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.23-.41-.56-.22-.96-.48-1.38-.9-.42-.42-.68-.82-.9-1.38-.16-.42-.36-1.06-.41-2.23C2.17 15.58 2.16 15.2 2.16 12s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.23.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.16 1.06-.36 2.23-.41C8.42 2.17 8.8 2.16 12 2.16Zm0 1.98c-3.15 0-3.5.01-4.74.07-1.14.05-1.76.24-2.18.4-.55.21-.94.47-1.35.88-.41.41-.67.8-.88 1.35-.16.42-.35 1.04-.4 2.18-.06 1.24-.07 1.59-.07 4.74s.01 3.5.07 4.74c.05 1.14.24 1.76.4 2.18.21.55.47.94.88 1.35.41.41.8.67 1.35.88.42.16 1.04.35 2.18.4 1.24.06 1.59.07 4.74.07s3.5-.01 4.74-.07c1.14-.05 1.76-.24 2.18-.4.55-.21.94-.47 1.35-.88.41-.41.67-.8.88-1.35.16-.42.35-1.04.4-2.18.06-1.24.07-1.59.07-4.74s-.01-3.5-.07-4.74c-.05-1.14-.24-1.76-.4-2.18a3.64 3.64 0 0 0-.88-1.35 3.64 3.64 0 0 0-1.35-.88c-.42-.16-1.04-.35-2.18-.4-1.24-.06-1.59-.07-4.74-.07Zm0 3.37a4.49 4.49 0 1 1 0 8.98 4.49 4.49 0 0 1 0-8.98Zm0 7.4a2.91 2.91 0 1 0 0-5.82 2.91 2.91 0 0 0 0 5.82Zm5.72-7.58a1.05 1.05 0 1 1-2.1 0 1.05 1.05 0 0 1 2.1 0Z" />
    </svg>
  )
}

function YouTube() {
  return (
    <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden fill="currentColor">
      <path d="M21.58 7.19a2.5 2.5 0 0 0-1.76-1.77C18.25 5 12 5 12 5s-6.25 0-7.82.42a2.5 2.5 0 0 0-1.76 1.77C2 8.77 2 12 2 12s0 3.23.42 4.81a2.5 2.5 0 0 0 1.76 1.77C5.75 19 12 19 12 19s6.25 0 7.82-.42a2.5 2.5 0 0 0 1.76-1.77C22 15.23 22 12 22 12s0-3.23-.42-4.81ZM10 15.02V8.98L15.2 12 10 15.02Z" />
    </svg>
  )
}

/**
 * El cambio del periodo, en metal.
 *
 * Verde si sube, rojo si baja O si se queda igual: un mes entero
 * quieto no es un empate, es una señal. Sin dato anterior no se pinta
 * nada, porque un cero diría "no ha crecido" y la verdad es que
 * todavía no lo sabemos.
 */
function Cambio({ n }: { n: number | null }) {
  if (n == null) return null
  const sube = n > 0
  return (
    <span
      className={`bg-clip-text text-[11px] font-bold text-transparent ${
        sube ? 'bg-verde-tinta' : 'bg-rojo-tinta'
      }`}
    >
      {sube ? '+' : ''}
      {NUM.format(n)}
    </span>
  )
}

/**
 * EL PANEL DE CIFRAS · borde de oro metalizado.
 *
 * El borde no se puede pintar con `border-color`, porque un degradado
 * no es un color: va como fondo del envoltorio y el panel se apoya
 * encima dejando un píxel al aire.
 *
 * CAMBIAR DE PERIODO NO VA AL SERVIDOR. Vienen calculados los cinco de
 * una vez, así que tocar una fecha es instantáneo. Antes cada periodo
 * era un enlace de verdad: la pantalla entera se volvía a montar, Next
 * enseñaba su esqueleto y el panel se apagaba y se encendía. Parecía
 * que se recargaba la página, y es que se recargaba.
 *
 * La dirección sigue diciendo qué periodo miras, para poder compartir
 * el enlace, pero se cambia sin navegar.
 */
export function PanelCifras({
  cifras,
  rango,
  desde,
  hasta,
  evento,
}: {
  /** Los cinco periodos, ya calculados. */
  cifras: Record<Rango, Cifras>
  rango: Rango
  desde: string | null
  hasta: string | null
  evento: string | null
}) {
  const [activo, setActivo] = useState<Rango>(rango)
  const cifra = cifras[activo] ?? cifras['30d']
  const dato = (
    rotulo: string,
    valor: string,
    apagado: boolean,
    icono?: React.ReactNode,
    cambio?: number | null,
    pie?: string,
  ) => (
    <div className="min-w-0">
      <p className="flex items-center gap-1.5 text-[9.5px] font-bold uppercase tracking-[0.16em] text-neutral-400">
        {icono}
        {rotulo}
      </p>
      <p className="mt-2 flex items-baseline gap-2">
        <span
          className={`truncate text-[21px] font-bold leading-none tracking-[-0.015em] ${
            apagado ? 'text-neutral-300' : 'text-neutral-900'
          }`}
        >
          {valor}
        </span>
        {cambio !== undefined && <Cambio n={cambio} />}
      </p>
      {pie && <p className="mt-1 text-[10.5px] text-neutral-400">{pie}</p>}
    </div>
  )

  const dias =
    evento != null
      ? Math.round(
          (new Date(evento).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) /
            86_400_000,
        )
      : null

  return (
    <Panel borde="oro" className="mt-5" interior="px-9 py-7">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-neutral-400">
            Tus números
          </p>
          <SelectorRango
            rango={activo}
            desde={desde}
            hasta={hasta}
            alElegir={setActivo}
          />
        </div>

        <div className="mt-6 flex flex-wrap items-start gap-x-12 gap-y-6">
          {dato(
            'Facturado',
            cifra.facturado ? EUR.format(cifra.facturado) : '—',
            !cifra.facturado,
          )}
          {dato(
            'Leads nuevos',
            cifra.leads > 0 ? NUM.format(cifra.leads) : '—',
            cifra.leads === 0,
            undefined,
            undefined,
            `${NUM.format(cifra.leadsSemana)} esta semana`,
          )}
          {dato(
            'Seguidores',
            cifra.ig != null ? NUM.format(cifra.ig) : '—',
            cifra.ig == null,
            <Instagram />,
            cifra.igCambio,
          )}
          {dato(
            'Suscriptores',
            cifra.yt != null ? NUM.format(cifra.yt) : '—',
            cifra.yt == null,
            <YouTube />,
            cifra.ytCambio,
          )}
          {dato(
            'Próximo evento',
            evento
              ? dias != null && dias > 0
                ? `${DIA.format(new Date(evento))}`
                : dias === 0
                  ? 'Hoy'
                  : 'Ya pasó'
              : 'Sin fecha',
            !evento,
          )}

          {/* A los números de TODOS los eventos, no solo los de este
              periodo. El panel enseña cómo va la cosa ahora; el
              historial enseña cómo ha ido cada lanzamiento. */}
          <Link
            href="/resultados"
            prefetch
            className="bg-metal-oro ml-auto self-center rounded-lg px-5 py-2.5 text-[12.5px] font-bold"
          >
            Resultados →
          </Link>
        </div>
      </div>
    </Panel>
  )
}
