'use client'

import { useEffect, useState, useTransition } from 'react'
import Link from 'next/link'
import { guardarEntradas } from '../acciones'
import { guardarTextos, guardarWhatsapp } from '@/features/captacion-web/servicio'
import { generarPresentacion } from '../generar'
import type { Entradas } from '../tipos'

/** Un campo, para no repetir el mismo bloque siete veces. */
function Campo({
  etiqueta,
  ayuda,
  valor,
  alCambiar,
  alSalir,
  largo,
  filas = 2,
}: {
  etiqueta: string
  ayuda: string
  valor: string
  alCambiar: (v: string) => void
  alSalir: (v: string) => void
  largo?: boolean
  filas?: number
}) {
  const clases =
    'mt-2 w-full rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[14px] text-neutral-900 outline-none transition-colors focus:border-salvaje focus:bg-cream'
  return (
    <label className="block">
      <span className="text-[12.5px] font-bold text-neutral-900">{etiqueta}</span>
      <span className="ml-2 text-[11.5px] text-neutral-400">{ayuda}</span>
      {largo ? (
        <textarea
          rows={filas}
          value={valor}
          onChange={(ev) => alCambiar(ev.target.value)}
          onBlur={(ev) => alSalir(ev.target.value)}
          className={`${clases} resize-y leading-[1.6]`}
        />
      ) : (
        <input
          value={valor}
          onChange={(ev) => alCambiar(ev.target.value)}
          onBlur={(ev) => alSalir(ev.target.value)}
          className={clases}
        />
      )}
    </label>
  )
}


/**
 * LAS CINCO RESPUESTAS.
 *
 * Viven aquí, en Evento, y no en la pantalla de la presentación: aquí
 * es donde se decide QUÉ es el evento, y allí solo se retoca lo que ya
 * está escrito. Dos sitios donde cambiar el nombre del evento son dos
 * nombres distintos a la semana siguiente.
 */
export function CincoRespuestas({
  inicial,
  pagina,
  whatsapp,
}: {
  inicial: Entradas
  /** El enlace de su grupo. Es a donde lleva el botón de la página de gracias. */
  whatsapp: string
  /**
   * Lo que va en su página de captación y no en la presentación.
   *
   * Vivía en el editor de la página, y allí no lo encontraba nadie:
   * rellenas tu evento, das por hecho que la página está lista, y
   * resulta que el subtítulo estaba en otra pantalla.
   */
  pagina: { objecion: string; historia: string }
}) {
  const [e, setE] = useState<Entradas>(inicial)
  const [pag, setPag] = useState(pagina)
  const [wa, setWa] = useState(whatsapp)
  const [estado, setEstado] = useState<'quieto' | 'guardando' | 'guardado' | 'error'>('quieto')
  const [error, setError] = useState<string | null>(null)
  const [generando, empezar] = useTransition()
  const [segundos, setSegundos] = useState(0)

  const listo =
    e.nombre_evento.trim() &&
    e.promesa.trim() &&
    e.clave_1.trim() &&
    e.clave_2.trim() &&
    e.clave_3.trim()

  const guardarPagina = (campo: 'objecion' | 'historia', valor: string) => {
    setEstado('guardando')
    guardarTextos({ [campo]: valor }).then((r) =>
      setEstado(r.ok ? 'guardado' : 'error'),
    )
  }

  const guardar = async (_v?: string) => {
    setEstado('guardando')
    const r = await guardarEntradas(e)
    setEstado(r.ok ? 'guardado' : 'error')
    if (!r.ok) setError(r.error ?? null)
  }

  const generar = () =>
    empezar(async () => {
      setError(null)
      const g = await guardarEntradas(e)
      if (!g.ok) return setError(g.error ?? 'No se pudo guardar')
      const r = await generarPresentacion(e)
      if (!r.ok) setError(r.error ?? 'No se pudo generar')
      else window.location.href = '/presentacion'
    })

  // El reloj de la espera. Escribir el evento entero son trece
  // llamadas a la vez y unos treinta segundos: sin nada en pantalla,
  // treinta segundos mirando un botón apagado se sienten como un error.
  useEffect(() => {
    if (!generando) return setSegundos(0)
    setSegundos(0)
    const id = setInterval(() => setSegundos((s) => s + 1), 1000)
    return () => clearInterval(id)
  }, [generando])

  return (
    <section className="mb-8 rounded-2xl border border-neutral-200 bg-cream p-7">
      <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-400">
        Tu evento
      </p>
      <p className="mt-2 max-w-xl text-[13px] leading-[1.7] text-neutral-500">
        De aquí sale tu presentación entera y también tu página de captación.
        Las tres claves se entregan en la fase de vuelo, una detrás de otra.
      </p>

      {/* ── LO QUE ES TU EVENTO ──
          Solo tres cosas: cómo se llama, qué promete y la frase que
          tumba la objeción. Es exactamente lo que se ve en la mitad
          de arriba de su página, y en el mismo orden. */}
      <div className="mt-6 grid gap-5">
        <Campo
          etiqueta="Nombre del evento"
          ayuda="Con el que lo vas a anunciar"
          valor={e.nombre_evento}
          alCambiar={(v) => setE({ ...e, nombre_evento: v })}
          alSalir={guardar}
        />
        <Campo
          largo
          etiqueta="Título"
          ayuda="Tu promesa. Qué se lleva quien asiste, medible si puede ser"
          valor={e.promesa}
          alCambiar={(v) => setE({ ...e, promesa: v })}
          alSalir={guardar}
        />
        <Campo
          largo
          etiqueta="Subtítulo"
          ayuda="La frase que va debajo del título y tumba su objeción"
          valor={pag.objecion}
          alCambiar={(v) => setPag({ ...pag, objecion: v })}
          alSalir={(v) => guardarPagina('objecion', v)}
        />
      </div>

      {/* ── LO QUE SE LLEVAN ──
          Las tres claves. Antes había además un bloque de "takeaways"
          debajo, que era lo mismo dicho dos veces: lo que se llevan
          del evento SON las tres claves. */}
      <div className="mt-8">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-400">
          Lo que se llevan del evento
        </p>
        <p className="mt-2 max-w-xl text-[13px] leading-[1.7] text-neutral-500">
          Tus tres claves. Se entregan una detrás de otra durante el evento, y
          son las que salen en tu página como lo que aprenderán.
        </p>

        <div className="mt-5 grid gap-5">
          <Campo
            largo
            etiqueta="Clave 1 · la nueva oportunidad"
            ayuda="Qué creencia le cambias sobre lo que cree que tiene que hacer"
            valor={e.clave_1}
            alCambiar={(v) => setE({ ...e, clave_1: v })}
            alSalir={guardar}
          />
          <Campo
            largo
            etiqueta="Clave 2 · tu metodología"
            ayuda="La parte de tu método que le enseñas hoy"
            valor={e.clave_2}
            alCambiar={(v) => setE({ ...e, clave_2: v })}
            alSalir={guardar}
          />
          <Campo
            largo
            etiqueta="Clave 3 · dudas y objeciones"
            ayuda="Qué freno le quitas para que se atreva"
            valor={e.clave_3}
            alCambiar={(v) => setE({ ...e, clave_3: v })}
            alSalir={guardar}
          />
        </div>
      </div>

      {/* ── DÓNDE ATERRIZAN ──
          Lo último que necesita su embudo: el botón de la página de
          gracias no lleva a ningún sitio sin esto, y quien se registra
          se queda en un callejón sin salida. */}
      <div className="mt-8">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-400">
          Dónde aterrizan
        </p>
        <div className="mt-5">
          <Campo
            etiqueta="El enlace de tu grupo de WhatsApp"
            ayuda="Es a donde lleva el botón de tu página de gracias"
            valor={wa}
            alCambiar={setWa}
            alSalir={(v) => {
              setEstado('guardando')
              guardarWhatsapp(v).then((r) => {
                setEstado(r.ok ? 'guardado' : 'error')
                if (!r.ok) setError(r.error ?? null)
              })
            }}
          />
        </div>
      </div>

      {/* ── Y QUIÉN ERES TÚ ── */}
      <div className="mt-8">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-400">
          Quién imparte el evento
        </p>
        <div className="mt-5">
          <Campo
            largo
            filas={3}
            etiqueta="Tu historia"
            ayuda="La que te da autoridad. Va al final de tu página, con tu foto"
            valor={pag.historia}
            alCambiar={(v) => setPag({ ...pag, historia: v })}
            alSalir={(v) => guardarPagina('historia', v)}
          />
        </div>
      </div>

      {/* ── LA ESPERA ──
          Treinta segundos mirando un botón apagado se sienten como una
          pantalla rota. Con el reloj corriendo y el paso en el que va,
          se sienten como lo que son: algo trabajando. */}
      {generando && <Espera segundos={segundos} />}

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={generar}
          disabled={!listo || generando}
          className="bg-salvaje-deep rounded-lg px-6 py-3 text-[13px] font-bold text-white disabled:opacity-45"
        >
          {generando ? 'Escribiendo tu evento…' : 'Crear mi presentación'}
        </button>
        <Link
          href="/presentacion"
          prefetch
          className="text-[12.5px] font-semibold text-salvaje hover:text-salvaje-deep"
        >
          Ver mi presentación →
        </Link>
        <span className="ml-auto text-[11px] text-neutral-400">
          {estado === 'guardando' ? 'Guardando…' : estado === 'guardado' ? 'Guardado' : ''}
        </span>
        {error && <span className="text-[12px] text-status-red">{error}</span>}
      </div>
    </section>
  )
}

/**
 * EL RELOJ DE LA ESPERA.
 *
 * La cuenta atrás es una estimación, no una barra de progreso de
 * verdad: el servidor no va informando de por dónde va. Se dice que es
 * una estimación en pantalla, porque una barra que miente es peor que
 * no tener barra.
 *
 * Si se pasa de la cuenta no salta ningún error: cambia el mensaje y
 * sigue esperando. Lo que no puede hacer es decir "cero" y quedarse
 * ahí como si se hubiera colgado.
 */
const PASOS = [
  'Leyendo tu avatar y tu oferta',
  'Escribiendo la fase de despegue',
  'Desarrollando tus tres claves',
  'Montando tu oferta, lámina a lámina',
  'Ordenando las setenta láminas',
]
const ESTIMADO = 35

function Espera({ segundos }: { segundos: number }) {
  const restan = Math.max(0, ESTIMADO - segundos)
  const paso = PASOS[Math.min(PASOS.length - 1, Math.floor(segundos / 7))]
  const avance = Math.min(100, (segundos / ESTIMADO) * 100)

  return (
    <div className="mt-6 rounded-xl border border-neutral-200 bg-off-white px-6 py-5">
      <div className="flex flex-wrap items-baseline gap-3">
        <span className="text-[30px] font-bold tabular-nums leading-none text-salvaje-deep">
          {restan > 0 ? `${restan}s` : '…'}
        </span>
        <span className="text-[13px] font-semibold text-neutral-800">
          {restan > 0 ? 'Estamos escribiendo tu evento' : 'Ya casi está, un poco más'}
        </span>
      </div>

      <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-neutral-200">
        <div
          className="bg-metal-verde h-full rounded-full transition-[width] duration-1000 ease-linear"
          style={{ width: `${Math.max(4, avance)}%` }}
        />
      </div>

      <p className="mt-3 text-[12.5px] text-neutral-500">{paso}…</p>
      <p className="mt-1 text-[11.5px] text-neutral-400">
        Es una estimación. No cierres esta pantalla.
      </p>
    </div>
  )
}
