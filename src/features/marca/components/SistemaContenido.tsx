'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { guardarSistemaContenido } from '../acciones'
import {
  DIAS,
  DIAS_CORTO,
  REPARTO_IG,
  REPARTO_YT,
  loQueImplica,
  type SistemaContenido as Sistema,
} from '../contenido'

/**
 * Los colores de cada casa, los suyos de verdad.
 *
 * El violeta es el del degradado del logo de Instagram y el rojo es el
 * de YouTube. Se reconocen sin leer la leyenda, que es justo lo que
 * tiene que pasar en una semana de siete columnas y catorce puntos.
 */
const INSTAGRAM = '#833AB4'
const YOUTUBE = '#FF0000'

/**
 * TU FRECUENCIA, Y LA SEMANA QUE SALE DE ELLA.
 *
 * Se elige cuántas piezas a la semana y la semana se dibuja sola, con
 * los días repartidos para que quede el máximo aire entre uno y otro.
 * Después se puede mover: tocas un día y la pieza va o viene.
 *
 * Debajo, lo que esa frecuencia CUESTA. Elegir siete sin ver que son
 * dos tardes de grabación a la semana es elegir la frecuencia que se
 * abandona en tres semanas, y abandonarla desanima más que no haberla
 * elegido nunca.
 */
export function SistemaContenido({ inicial }: { inicial: Sistema }) {
  const [s, setS] = useState<Sistema>(inicial)
  const [estado, setEstado] = useState<string | null>(null)
  const [, empezar] = useTransition()

  const guardar = (nuevo: Sistema) => {
    setS(nuevo)
    empezar(async () => {
      const r = await guardarSistemaContenido(nuevo)
      setEstado(r.ok ? 'Guardado' : (r.error ?? 'No se pudo guardar'))
      setTimeout(() => setEstado(null), 1600)
    })
  }

  const tocar = (red: 'instagram' | 'youtube', dia: number) => {
    const dias = s[red]
    guardar({
      ...s,
      [red]: dias.includes(dia) ? dias.filter((d) => d !== dia) : [...dias, dia].sort((a, b) => a - b),
    })
  }

  const coste = loQueImplica(s)

  return (
    <div className="mx-auto max-w-[860px] px-5 py-6 sm:px-10 sm:py-10">
      <header className="mb-7">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          Bloque 4 · Marca
        </p>
        <h1 className="mt-2.5 text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-neutral-900">
          Tu sistema de contenido
        </h1>
        <p className="mt-2.5 text-[14px] leading-[1.7] text-neutral-500">
          Cuántas veces publicas a la semana y qué días. Una sola decisión, y de
          ella sale tu semana. Lo demás te lo explico en el vídeo del módulo.
        </p>
      </header>

      {/* ── 1 · CUÁNTAS ── */}
      <section className="rounded-2xl border border-neutral-200 bg-white px-6 py-6">
        <p className="text-[12.5px] font-bold text-neutral-900">Cuántas a la semana</p>

        <Fila
          nombre="Instagram"
          ayuda="Reels, carruseles o posts"
          opciones={[0, 1, 2, 3, 4, 5, 6, 7]}
          valor={s.instagram.length}
          alElegir={(n) => guardar({ ...s, instagram: REPARTO_IG[n] ?? [] })}
        />
        <Fila
          nombre="YouTube"
          ayuda="Vídeos largos"
          opciones={[0, 1, 2, 3]}
          valor={s.youtube.length}
          alElegir={(n) => guardar({ ...s, youtube: REPARTO_YT[n] ?? [] })}
        />
      </section>

      {/* ── 2 · LA SEMANA ── */}
      <section className="mt-4 rounded-2xl border border-neutral-200 bg-white px-6 py-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <p className="text-[12.5px] font-bold text-neutral-900">Tu semana</p>
          <p className="text-[11.5px] text-neutral-400">
            Toca un día para mover una pieza
          </p>
        </div>

        <div className="mt-4 grid grid-cols-7 gap-1.5 sm:gap-2.5">
          {DIAS.map((dia, i) => {
            const ig = s.instagram.includes(i)
            const yt = s.youtube.includes(i)
            const finde = i >= 5
            return (
              <div
                key={dia}
                title={dia}
                className={`rounded-xl border px-1 py-2.5 text-center sm:px-2 ${
                  ig || yt ? 'border-salvaje-pale bg-cream' : 'border-neutral-200 bg-off-white'
                }`}
              >
                <p
                  className={`text-[11px] font-bold ${
                    finde ? 'text-neutral-300' : 'text-neutral-500'
                  }`}
                >
                  {DIAS_CORTO[i]}
                </p>

                <div className="mt-2.5 grid gap-1.5">
                  <Punto
                    activo={ig}
                    color={INSTAGRAM}
                    titulo={`Instagram el ${dia.toLowerCase()}`}
                    onClick={() => tocar('instagram', i)}
                  />
                  <Punto
                    activo={yt}
                    color={YOUTUBE}
                    titulo={`YouTube el ${dia.toLowerCase()}`}
                    onClick={() => tocar('youtube', i)}
                  />
                </div>
              </div>
            )
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-neutral-100 pt-3.5">
          <Leyenda color={INSTAGRAM} texto={`Instagram · ${s.instagram.length}`} />
          <Leyenda color={YOUTUBE} texto={`YouTube · ${s.youtube.length}`} />
          <span className="ml-auto text-[11.5px] text-neutral-400">
            {estado ?? 'Se guarda solo'}
          </span>
        </div>
      </section>

      {/* ── 3 · LO QUE CUESTA ── */}
      {coste && (
        <section className="mt-4 rounded-2xl border border-neutral-200 bg-cream px-6 py-5">
          <p className="text-[13px] leading-[1.7] text-neutral-700">
            Son <b>{coste.piezas} piezas</b> a la semana, y eso se sostiene con{' '}
            <b>
              {coste.tardes} {coste.tardes === 1 ? 'tarde' : 'tardes'} de grabación
            </b>{' '}
            al mes si grabas en bloque.
          </p>
          <p className="mt-2 text-[12px] leading-[1.6] text-neutral-500">
            Elige la que puedas sostener seis meses, no la que puedas sostener
            dos semanas. Bajar de frecuencia desanima más que no haber empezado
            alto.
          </p>
        </section>
      )}

      <div className="mt-8">
        <Link
          href="/camino"
          prefetch
          className="text-[12.5px] font-semibold text-salvaje transition-colors hover:text-salvaje-deep"
        >
          ← Volver a tu camino
        </Link>
      </div>
    </div>
  )
}

function Fila({
  nombre,
  ayuda,
  opciones,
  valor,
  alElegir,
}: {
  nombre: string
  ayuda: string
  opciones: number[]
  valor: number
  alElegir: (n: number) => void
}) {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2.5">
      <span className="w-[92px] shrink-0">
        <span className="block text-[12.5px] font-semibold text-neutral-800">{nombre}</span>
        <span className="block text-[11px] text-neutral-400">{ayuda}</span>
      </span>
      <div className="flex flex-wrap gap-1.5">
        {opciones.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => alElegir(n)}
            className={`h-9 w-9 rounded-lg border text-[13px] font-bold transition-colors ${
              valor === n
                ? 'border-salvaje bg-nivel-marca-faint text-nivel-marca-deep'
                : 'border-neutral-200 bg-off-white text-neutral-500 hover:border-neutral-300'
            }`}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  )
}

/** Un punto del día. Encendido es publicar; apagado, no. */
function Punto({
  activo,
  color,
  titulo,
  onClick,
}: {
  activo: boolean
  color: string
  titulo: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      title={titulo}
      aria-label={titulo}
      aria-pressed={activo}
      onClick={onClick}
      className="mx-auto block h-[13px] w-[13px] rounded-full border transition-transform hover:scale-125"
      style={{
        background: activo ? color : 'transparent',
        borderColor: activo ? color : 'rgba(20,32,31,0.16)',
      }}
    />
  )
}

function Leyenda({ color, texto }: { color: string; texto: string }) {
  return (
    <span className="flex items-center gap-2 text-[11.5px] text-neutral-500">
      <span className="h-[10px] w-[10px] rounded-full" style={{ background: color }} />
      {texto}
    </span>
  )
}
