'use client'

import { useState, useTransition } from 'react'
import { apuntarNumeros } from '../actions'
import type { Metrica } from '../tipos'

const DIA = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' })
const CIFRA = new Intl.NumberFormat('es-ES', { useGrouping: true })

/** Cada quince días. Es el ritmo que quiere Rubén: suficiente para
 *  ver movimiento, poco para que canse. */
const CADA = 15

interface Serie {
  nombre: string
  color: string
  puntos: { x: number; y: number; fecha: string; valor: number }[]
}

/**
 * LA CURVA.
 *
 * Dibujada a mano en SVG y sin librería. Son dos líneas de datos
 * propios sobre un fondo liso: cualquier librería de gráficas pesa
 * más que la pantalla entera y trae su propia estética, que no es la
 * de la marca.
 *
 * UNA GRÁFICA POR RED, no las dos superpuestas. Cada línea necesita
 * su propia escala, porque con una escala compartida unos miles de
 * suscriptores aplastan contra el suelo una cuenta de cien seguidores
 * y la persona no ve su avance. Pero con escalas propias y el mismo
 * marco, las dos líneas salían casi calcadas una encima de otra y se
 * leían como una sola. Separadas, cada una dice lo suyo.
 */
function Grafica({ serie: s }: { serie: Serie }) {
  const ANCHO = 300
  const ALTO = 110

  return (
    <svg
      viewBox={`0 0 ${ANCHO} ${ALTO}`}
      className="h-[110px] w-full"
      preserveAspectRatio="none"
      role="img"
      aria-label={`Tu crecimiento en ${s.nombre}`}
    >
      <polyline
        points={s.puntos.map((p) => `${p.x * ANCHO},${ALTO - p.y * ALTO}`).join(' ')}
        fill="none"
        stroke={s.color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      {s.puntos.map((p) => (
        <circle
          key={p.fecha}
          cx={p.x * ANCHO}
          cy={ALTO - p.y * ALTO}
          r={3}
          fill={s.color}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  )
}

/**
 * Convierte una columna de datos en una línea dibujable.
 *
 * Devuelve null si no hay al menos dos puntos: una línea de un solo
 * punto no es una línea, y pintarla haría creer que hay tendencia
 * donde solo hay una medición.
 */
function serie(
  metricas: Metrica[],
  campo: 'seguidores_ig' | 'suscriptores_yt',
  nombre: string,
  color: string,
): Serie | null {
  const conDato = metricas
    .map((m) => ({ fecha: m.fecha, valor: m[campo] }))
    .filter((m): m is { fecha: string; valor: number } => m.valor != null)

  if (conDato.length < 2) return null

  const valores = conDato.map((m) => m.valor)
  const min = Math.min(...valores)
  const max = Math.max(...valores)
  // Si nunca ha cambiado, la línea va por el medio en vez de dividir
  // entre cero.
  const rango = max - min || 1

  return {
    nombre,
    color,
    puntos: conDato.map((m, i) => ({
      x: conDato.length === 1 ? 0.5 : i / (conDato.length - 1),
      // Un 6 % de aire arriba y abajo para que el punto más alto no
      // se corte contra el borde del dibujo.
      y: max === min ? 0.5 : 0.06 + 0.88 * ((m.valor - min) / rango),
      fecha: m.fecha,
      valor: m.valor,
    })),
  }
}

export function MisNumeros({ metricas }: { metricas: Metrica[] }) {
  const ultima = metricas[metricas.length - 1]
  const [ig, setIg] = useState(
    ultima?.seguidores_ig != null ? String(ultima.seguidores_ig) : '',
  )
  const [yt, setYt] = useState(
    ultima?.suscriptores_yt != null ? String(ultima.suscriptores_yt) : '',
  )
  const [pendiente, empezar] = useTransition()
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null)

  const lineas = [
    serie(metricas, 'seguidores_ig', 'Instagram', '#A67A2C'),
    serie(metricas, 'suscriptores_yt', 'YouTube', '#244B4B'),
  ].filter((s): s is Serie => s !== null)

  // Cuántos días desde la última anotación, comparando MEDIANOCHES.
  const dias = ultima
    ? Math.round(
        (new Date().setHours(0, 0, 0, 0) -
          new Date(ultima.fecha).setHours(0, 0, 0, 0)) /
          86_400_000,
      )
    : null

  const toca =
    dias === null
      ? 'Apunta tus números de hoy y empieza tu curva.'
      : dias === 0
        ? 'Apuntados hoy. Vuelve dentro de quince días.'
        : dias >= CADA
          ? `Hace ${dias} días que no los apuntas. Toca.`
          : `Los apuntaste hace ${dias} ${dias === 1 ? 'día' : 'días'}. Vuelve en ${CADA - dias}.`

  const guardar = () =>
    empezar(async () => {
      const r = await apuntarNumeros(ig, yt)
      setAviso(
        r.ok
          ? { ok: true, texto: 'Apuntado.' }
          : { ok: false, texto: r.error ?? 'No se ha podido guardar' },
      )
    })

  const campo = (
    etiqueta: string,
    valor: string,
    cambiar: (v: string) => void,
  ) => (
    <label className="block">
      <span className="text-[12.5px] font-semibold text-neutral-900">{etiqueta}</span>
      <input
        type="text"
        inputMode="numeric"
        value={valor}
        onChange={(e) => {
          cambiar(e.target.value)
          setAviso(null)
        }}
        placeholder="0"
        className="mt-2 w-full rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[14px] text-neutral-900 outline-none transition-colors placeholder:text-neutral-400 focus:border-salvaje focus:bg-cream"
      />
    </label>
  )

  return (
    <section className="rounded-2xl border border-neutral-200 bg-cream px-8 py-7">
      <h2 className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
        Tus números
      </h2>
      <p className="mt-2 max-w-2xl text-[12.5px] leading-[1.6] text-neutral-500">
        Cada quince días apuntas dónde estás. No es para presumir, es para que
        veas la línea: un número suelto no dice nada, la curva sí.
      </p>

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        {campo('Seguidores en Instagram', ig, setIg)}
        {campo('Suscriptores en YouTube', yt, setYt)}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={guardar}
          disabled={pendiente}
          className="rounded-lg border border-neutral-200 bg-off-white px-5 py-2.5 text-[12.5px] font-bold text-neutral-900 transition-colors hover:border-salvaje disabled:opacity-50"
        >
          {pendiente ? 'Apuntando…' : 'Apuntar los de hoy'}
        </button>
        <span
          className={`text-[11.5px] ${
            aviso ? (aviso.ok ? 'text-salvaje' : 'text-status-red') : 'text-neutral-500'
          }`}
        >
          {aviso ? aviso.texto : toca}
        </span>
      </div>

      {lineas.length > 0 ? (
        <div className="mt-8 grid gap-x-10 gap-y-8 border-t border-neutral-200 pt-7 sm:grid-cols-2">
          {lineas.map((s) => {
            const primero = s.puntos[0].valor
            const ultimo = s.puntos[s.puntos.length - 1].valor
            const sube = ultimo - primero
            return (
              <div key={s.nombre}>
                <div className="flex items-baseline justify-between gap-4">
                  <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-neutral-400">
                    <span
                      className="h-[3px] w-4 rounded-full"
                      style={{ background: s.color }}
                    />
                    {s.nombre}
                  </span>
                  <span className="text-[11.5px]">
                    <span className="text-[17px] font-bold text-neutral-900">
                      {CIFRA.format(ultimo)}
                    </span>
                    {sube !== 0 && (
                      <span
                        className={`ml-2 font-semibold ${
                          sube > 0 ? 'text-salvaje' : 'text-neutral-400'
                        }`}
                      >
                        {sube > 0 ? '+' : ''}
                        {CIFRA.format(sube)}
                      </span>
                    )}
                  </span>
                </div>
                <div className="mt-3">
                  <Grafica serie={s} />
                </div>
                <p className="mt-2 text-[10.5px] text-neutral-400">
                  {DIA.format(new Date(s.puntos[0].fecha))} al{' '}
                  {DIA.format(new Date(s.puntos[s.puntos.length - 1].fecha))}
                </p>
              </div>
            )
          })}
        </div>
      ) : (
        <p className="mt-7 border-t border-neutral-200 pt-6 text-[11.5px] text-neutral-400">
          La gráfica aparece con la segunda anotación. Con un solo punto no hay
          línea que enseñar.
        </p>
      )}
    </section>
  )
}
