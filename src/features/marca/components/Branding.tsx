'use client'

import { useEffect, useState, useTransition } from 'react'
import { guardarBranding } from '../acciones'
import {
  ESTILOS,
  PAREJAS,
  FUENTES_USADAS,
  colorFinal,
  hexAHsl,
  hslAHex,
  type Elecciones,
  type Hsl,
} from '../branding'

/**
 * TU BRANDING · tres decisiones y ya.
 *
 * Con la vista previa al lado, porque elegir un color mirando un
 * cuadradito no dice nada: lo que importa es cómo queda tu titular
 * encima de tu fondo, con tu letra.
 */
export function Branding({ inicial }: { inicial: Elecciones }) {
  const [e, setE] = useState(inicial)
  const [estado, setEstado] = useState<string | null>(null)
  /**
   * El color en sus tres mandos, mientras se está tocando.
   *
   * Se guarda aquí y no se vuelve a leer del hexadecimal en cada
   * movimiento: convertir de ida y vuelta redondea, y redondear cien
   * veces seguidas movería el color solo, sin que nadie lo tocara.
   */
  const [hsl, setHsl] = useState<Hsl>(() => hexAHsl(inicial.principal))
  const [, empezar] = useTransition()

  const guardar = (nuevo: Elecciones) => {
    setE(nuevo)
    empezar(async () => {
      const r = await guardarBranding(nuevo)
      setEstado(r.ok ? 'Guardado' : (r.error ?? 'No se pudo guardar'))
      setTimeout(() => setEstado(null), 1800)
    })
  }

  const estilo = ESTILOS.find((x) => x.id === e.estilo) ?? ESTILOS[0]
  // Lo que va a ver su audiencia, no lo que marca el selector.
  const color = colorFinal(e)

  return (
    <div className="mx-auto max-w-[860px] px-5 py-6 sm:px-10 sm:py-10">
      <link
        rel="stylesheet"
        href={`https://fonts.googleapis.com/css2?${FUENTES_USADAS.map(
          (f) => `family=${encodeURIComponent(f)}:wght@400;700`,
        ).join('&')}&display=swap`}
      />

      <header className="mb-7">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          Bloque 5 · Marca
        </p>
        <h1 className="mt-2.5 text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-neutral-900">
          Tu marca externa
        </h1>
        <p className="mt-2.5 text-[14px] leading-[1.7] text-neutral-500">
          Tres decisiones. De aquí sale tu página de captación, tu página de
          gracias y tu presentación, todas con la misma cara.
        </p>
      </header>

      {/* ── LA VISTA PREVIA, ARRIBA ── */}
      <div
        className="mb-8 overflow-hidden rounded-2xl border border-neutral-200 px-8 py-12 text-center"
        style={{ background: e.fondo }}
      >
        <p
          className="text-[11px] font-bold uppercase tracking-[0.3em]"
          style={{ color: color, fontFamily: `"${e.fuenteTexto}", sans-serif` }}
        >
          Tu evento
        </p>
        <p
          className="mx-auto mt-4 max-w-[20ch] text-balance text-[30px] font-bold uppercase leading-[1.1]"
          style={{ color: '#14201F', fontFamily: `"${e.fuente}", sans-serif` }}
        >
          Así se verá tu titular
        </p>
        <p
          className="mx-auto mt-3 max-w-[38ch] text-[14px] leading-[1.6] opacity-70"
          style={{ color: '#14201F', fontFamily: `"${e.fuenteTexto}", sans-serif` }}
        >
          Y así el subtítulo que va justo debajo, con tu letra y tu fondo.
        </p>
        <span
          className="mt-7 inline-block rounded-xl px-8 py-3.5 text-[13px] font-bold uppercase tracking-[0.06em] text-white"
          style={{
            fontFamily: `"${e.fuenteTexto}", sans-serif`,
            backgroundImage: `linear-gradient(105deg, ${color} 0%, ${aclarar(color)} 52%, ${color} 100%)`,
          }}
        >
          Quiero acceder gratis
        </span>
      </div>

      {/* ── 1 · EL ESTILO ── */}
      <Seccion numero={1} titulo="Tu estilo" ayuda="Marca el tono de todo lo demás">
        <div className="grid gap-3 sm:grid-cols-2">
          {ESTILOS.map((x) => (
            <button
              key={x.id}
              type="button"
              onClick={() =>
                {
                  setHsl(hexAHsl(x.paletas[0].principal))
                  guardar({
                    ...e,
                    estilo: x.id,
                    ...(PAREJAS.find((par) => par.id === x.pareja) ?? PAREJAS[0]) && {
                      fuente: (PAREJAS.find((par) => par.id === x.pareja) ?? PAREJAS[0]).titulos,
                      fuenteTexto: (PAREJAS.find((par) => par.id === x.pareja) ?? PAREJAS[0]).texto,
                    },
                    intensidad: 1,
                    principal: x.paletas[0].principal,
                    fondo: x.paletas[0].fondo,
                  })
                }
              }
              className={`rounded-xl border p-5 text-left transition-colors ${
                e.estilo === x.id
                  ? 'border-salvaje bg-white'
                  : 'border-neutral-200 bg-white hover:border-neutral-300'
              }`}
            >
              <p
                className="text-[16px] font-bold text-neutral-900"
                style={{ fontFamily: `"${(PAREJAS.find((par) => par.id === x.pareja) ?? PAREJAS[0]).titulos}", serif` }}
              >
                {x.nombre}
              </p>
              <p className="mt-1 text-[12.5px] leading-[1.5] text-neutral-500">
                {x.descripcion}
              </p>
              <div className="mt-3 flex gap-1.5">
                {x.paletas.map((p) => (
                  <span
                    key={p.nombre}
                    className="h-4 w-8 rounded-sm border border-black/5"
                    style={{ background: p.principal }}
                  />
                ))}
              </div>
            </button>
          ))}
        </div>
      </Seccion>

      {/* ── 2 · LOS COLORES ── */}
      <Seccion numero={2} titulo="Tus colores" ayuda="Elige una pareja hecha, o ajústala">
        <div className="flex flex-wrap gap-3">
          {estilo.paletas.map((p) => (
            <button
              key={p.nombre}
              type="button"
              onClick={() => {
                setHsl(hexAHsl(p.principal))
                guardar({ ...e, principal: p.principal, fondo: p.fondo, intensidad: 1 })
              }}
              className={`flex items-center gap-3 rounded-xl border px-4 py-3 transition-colors ${
                e.principal === p.principal
                  ? 'border-salvaje bg-white'
                  : 'border-neutral-200 bg-white hover:border-neutral-300'
              }`}
            >
              <span
                className="h-7 w-7 rounded-full border border-black/5"
                style={{ background: p.principal }}
              />
              <span className="text-[13px] font-semibold text-neutral-800">{p.nombre}</span>
            </button>
          ))}
        </div>

        {/* ── AJUSTAR EL COLOR ──
            Una paleta hecha es un punto de partida, no una jaula: casi
            nadie quiere exactamente el verde de la lista, quiere ESE
            verde un poco más suyo. Tres barras y ya está, sin salirse
            de la familia con la que empezó. */}
        <div className="mt-5 rounded-xl border border-neutral-200 bg-white px-5 py-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <span className="text-[12.5px] font-bold text-neutral-900">
              Ajústalo hasta que sea el tuyo
            </span>
            <span className="flex items-center gap-2">
              {/* La muestra ES el selector. Un clic abre la paleta del
                  sistema, con su cuentagotas para pescar el color de
                  cualquier cosa que tenga en pantalla. */}
              <label
                className="relative h-8 w-8 cursor-pointer overflow-hidden rounded-full border border-black/10"
                style={{ background: e.principal }}
                title="Abre la paleta de colores"
              >
                <input
                  type="color"
                  value={e.principal}
                  onChange={(ev) => {
                    setHsl(hexAHsl(ev.target.value))
                    guardar({ ...e, principal: ev.target.value })
                  }}
                  className="absolute inset-0 cursor-pointer opacity-0"
                />
              </label>
              {/* Y el código se puede escribir a mano, que es como llega
                  casi siempre: en un correo del diseñador. */}
              <CampoHex
                valor={e.principal}
                alCambiar={(v) => {
                  setHsl(hexAHsl(v))
                  guardar({ ...e, principal: v })
                }}
              />
            </span>
          </div>

          <div className="mt-4 grid gap-3.5">
            <Barra
              etiqueta="Tono"
              valor={hsl.t}
              max={360}
              fondo={`linear-gradient(90deg,${[0, 60, 120, 180, 240, 300, 360]
                .map((t) => hslAHex({ ...hsl, t }))
                .join(',')})`}
              alMover={(v) => {
                const nuevo = { ...hsl, t: v }
                setHsl(nuevo)
                setE({ ...e, principal: hslAHex(nuevo) })
              }}
              alSoltar={() => guardar({ ...e, principal: hslAHex(hsl) })}
            />
            <Barra
              etiqueta="Viveza"
              valor={hsl.v}
              max={100}
              fondo={`linear-gradient(90deg,${hslAHex({ ...hsl, v: 0 })},${hslAHex({ ...hsl, v: 100 })})`}
              alMover={(v) => {
                const nuevo = { ...hsl, v }
                setHsl(nuevo)
                setE({ ...e, principal: hslAHex(nuevo) })
              }}
              alSoltar={() => guardar({ ...e, principal: hslAHex(hsl) })}
            />
            <Barra
              etiqueta="Luz"
              valor={hsl.l}
              max={100}
              fondo={`linear-gradient(90deg,#000,${hslAHex({ ...hsl, l: 50 })},#fff)`}
              alMover={(v) => {
                const nuevo = { ...hsl, l: v }
                setHsl(nuevo)
                setE({ ...e, principal: hslAHex(nuevo) })
              }}
              alSoltar={() => guardar({ ...e, principal: hslAHex(hsl) })}
            />
          </div>

          {/* PANTONE.
              Es una anotación, no un color. Pantone es un sistema de
              tintas de pago y no publica tabla de conversión a
              pantalla: convertir el código a hexadecimal sería
              inventárselo. Se guarda para que lo tenga a mano cuando
              imprima, y quien manda en la web sigue siendo el hex. */}
          <div className="mt-5 border-t border-neutral-200 pt-4">
            <label className="flex flex-wrap items-center gap-3">
              <span className="text-[12.5px] font-bold text-neutral-900">
                Tu Pantone
              </span>
              <input
                type="text"
                value={e.pantone ?? ''}
                onChange={(ev) => setE({ ...e, pantone: ev.target.value })}
                onBlur={() => guardar(e)}
                placeholder="PANTONE 3302 C"
                maxLength={40}
                className="w-[190px] rounded-lg border border-neutral-200 bg-white px-3 py-2 text-[12.5px] text-neutral-900 placeholder:text-neutral-300 focus:border-neutral-400 focus:outline-none"
              />
            </label>
            <p className="mt-2 text-[11.5px] leading-[1.55] text-neutral-400">
              Si tu marca ya tiene Pantone, apúntalo aquí para tenerlo a
              mano al imprimir. Pantone no publica su equivalencia a
              pantalla, así que el color de tu web es el de arriba. Si lo
              tuyo viene de un diseñador, pídele el hexadecimal y pégalo.
            </p>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-6 border-t border-neutral-200 pt-4">
            <Color
              etiqueta="El fuerte"
              ayuda="Botones y detalles"
              valor={e.principal}
              alCambiar={(v) => {
                setHsl(hexAHsl(v))
                guardar({ ...e, principal: v })
              }}
            />
            <Color
              etiqueta="El fondo"
              ayuda="Casi blanco, siempre"
              valor={e.fondo}
              alCambiar={(v) => guardar({ ...e, fondo: v })}
            />
          </div>
        </div>

        {/* La fuerza del color. Mueve, ve, suelta y se guarda. */}
        <div className="mt-6 rounded-xl border border-neutral-200 bg-white px-5 py-4">
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-[12.5px] font-bold text-neutral-900">Fuerza del color</span>
            <span className="text-[11.5px] tabular-nums text-neutral-400">
              {Math.round((e.intensidad ?? 1) * 100)} %
            </span>
          </div>
          <div className="mt-3 flex items-center gap-4">
            <span className="text-[11px] text-neutral-400">Suave</span>
            <input
              type="range"
              min={25}
              max={100}
              step={5}
              value={Math.round((e.intensidad ?? 1) * 100)}
              onChange={(ev) => setE({ ...e, intensidad: Number(ev.target.value) / 100 })}
              onPointerUp={() => guardar(e)}
              onKeyUp={() => guardar(e)}
              className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full"
              style={{
                background: `linear-gradient(90deg, ${e.fondo} 0%, ${e.principal} 100%)`,
              }}
            />
            <span className="text-[11px] text-neutral-400">Fuerte</span>
            <span
              className="h-7 w-7 shrink-0 rounded-full border border-black/10"
              style={{ background: color }}
            />
          </div>
          <p className="mt-2.5 text-[11.5px] leading-[1.5] text-neutral-400">
            Bájala si el color te grita. Es el mismo tono, más apagado sobre tu fondo.
          </p>
        </div>
      </Seccion>

      {/* ── 3 · LA PAREJA DE LETRAS ──
          Dos y no una: el titular pesa, el texto se lee, y entre las
          dos hay contraste. Vienen emparejadas porque emparejarlas es
          el trabajo: dos letras parecidas juntas no se leen como una
          pareja, se leen como un error. */}
      <Seccion numero={3} titulo="Tus letras" ayuda="Una para los títulos y otra para el texto">
        <div className="grid gap-3 sm:grid-cols-2">
          {PAREJAS.map((par) => {
            const elegida = e.fuente === par.titulos && e.fuenteTexto === par.texto
            return (
              <button
                key={par.id}
                type="button"
                onClick={() => guardar({ ...e, fuente: par.titulos, fuenteTexto: par.texto })}
                className={`rounded-xl border px-5 py-5 text-left transition-colors ${
                  elegida
                    ? 'border-salvaje bg-white'
                    : 'border-neutral-200 bg-white hover:border-neutral-300'
                }`}
              >
                {/* La muestra ANTES que el nombre: se elige con el ojo,
                    no leyendo cómo se llama la pareja. */}
                <p
                  className="text-[24px] font-bold leading-[1.1] tracking-[-0.015em] text-neutral-900"
                  style={{ fontFamily: `"${par.titulos}", Georgia, serif` }}
                >
                  Tu titular aquí
                </p>
                <p
                  className="mt-1.5 text-[13px] leading-[1.6] text-neutral-500"
                  style={{ fontFamily: `"${par.texto}", sans-serif` }}
                >
                  Y así el texto que va debajo, con la segunda letra de la pareja.
                </p>

                <p className="mt-3.5 border-t border-neutral-100 pt-2.5 text-[11.5px] text-neutral-400">
                  <span className="font-bold text-neutral-600">{par.nombre}</span>
                  {' · '}
                  {par.titulos}
                  {par.titulos !== par.texto ? ` + ${par.texto}` : ''}
                </p>
                <p className="mt-0.5 text-[11.5px] leading-[1.5] text-neutral-400">
                  {par.caracter}
                </p>
              </button>
            )
          })}
        </div>
      </Seccion>

      {/* ── GUARDAR ──
          Cada elección se guarda sola al pulsarla, pero eso el que
          está delante no lo sabe. Un botón que confirma vale más que
          un aviso de dos segundos que se pierde de vista. */}
      <div className="mt-10 flex flex-wrap items-center gap-4 border-t border-neutral-200 pt-7">
        <button
          type="button"
          onClick={() => guardar(e)}
          className="bg-metal-verde rounded-lg px-6 py-3 text-[13px] font-bold text-white"
        >
          Guardar
        </button>
        <span className="text-[12.5px] text-neutral-500">
          {estado ?? 'Cada elección se guarda sola. Esto es por si quieres asegurarte.'}
        </span>
      </div>
    </div>
  )
}

function Seccion({
  numero,
  titulo,
  ayuda,
  children,
}: {
  numero: number
  titulo: string
  ayuda: string
  children: React.ReactNode
}) {
  return (
    <section className="mb-8">
      <div className="mb-3.5 flex items-baseline gap-3">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-[11.5px] font-bold text-neutral-500">
          {numero}
        </span>
        <h2 className="text-[17px] font-bold tracking-[-0.015em] text-neutral-900">{titulo}</h2>
        <p className="text-[12.5px] text-neutral-400">{ayuda}</p>
      </div>
      {children}
    </section>
  )
}

/**
 * EL CÓDIGO A MANO.
 *
 * Se escribe libre mientras se teclea y solo se guarda cuando el
 * código está entero y es válido. Si sale del campo con algo a
 * medias, vuelve al que tenía: nunca se queda sin color.
 */
function CampoHex({
  valor,
  alCambiar,
}: {
  valor: string
  alCambiar: (v: string) => void
}) {
  const [texto, setTexto] = useState(valor.toUpperCase())

  useEffect(() => setTexto(valor.toUpperCase()), [valor])

  const intentar = (crudo: string) => {
    setTexto(crudo)
    const limpio = crudo.trim().replace(/^#/, '')
    if (/^[0-9a-fA-F]{6}$/.test(limpio)) alCambiar('#' + limpio.toLowerCase())
  }

  return (
    <input
      type="text"
      value={texto}
      onChange={(ev) => intentar(ev.target.value)}
      onBlur={() => setTexto(valor.toUpperCase())}
      spellCheck={false}
      maxLength={7}
      aria-label="Código del color"
      className="w-[92px] rounded-md border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 text-center text-[12px] font-semibold uppercase tabular-nums text-neutral-700 focus:border-neutral-400 focus:bg-white focus:outline-none"
    />
  )
}

function Color({
  etiqueta,
  ayuda,
  valor,
  alCambiar,
}: {
  etiqueta: string
  ayuda: string
  valor: string
  alCambiar: (v: string) => void
}) {
  return (
    <label className="flex items-center gap-3">
      <input
        type="color"
        value={valor}
        onChange={(ev) => alCambiar(ev.target.value)}
        className="h-11 w-11 cursor-pointer rounded-lg border border-neutral-200 bg-white p-1"
      />
      <span>
        <span className="block text-[12.5px] font-bold text-neutral-900">{etiqueta}</span>
        <span className="block text-[11.5px] text-neutral-400">{ayuda}</span>
      </span>
    </label>
  )
}

/** El mismo color, más claro, para la banda de luz del botón. */
function aclarar(hex: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return hex
  const n = parseInt(m[1], 16)
  const sube = (c: number) => Math.round(c + (255 - c) * 0.42)
  const r = sube((n >> 16) & 255)
  const g = sube((n >> 8) & 255)
  const b = sube(n & 255)
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`
}

/**
 * Una barra de color.
 *
 * Se pinta con el degradado de lo que hace, no con un gris: en la de
 * tono se ven los tonos, y en la de luz se ve de negro a blanco. Así
 * se sabe a dónde se va antes de llegar.
 *
 * Mueve y se ve; suelta y se guarda. Guardar en cada píxel serían
 * doscientas escrituras por arrastre.
 */
function Barra({
  etiqueta,
  valor,
  max,
  fondo,
  alMover,
  alSoltar,
}: {
  etiqueta: string
  valor: number
  max: number
  fondo: string
  alMover: (v: number) => void
  alSoltar: () => void
}) {
  return (
    <label className="flex items-center gap-3.5">
      <span className="w-[52px] shrink-0 text-[11.5px] text-neutral-500">{etiqueta}</span>
      <input
        type="range"
        min={0}
        max={max}
        value={valor}
        onChange={(ev) => alMover(Number(ev.target.value))}
        onPointerUp={alSoltar}
        onKeyUp={alSoltar}
        className="h-2 flex-1 cursor-pointer appearance-none rounded-full"
        style={{ background: fondo }}
      />
      <span className="w-[34px] shrink-0 text-right text-[11px] tabular-nums text-neutral-400">
        {valor}
      </span>
    </label>
  )
}
