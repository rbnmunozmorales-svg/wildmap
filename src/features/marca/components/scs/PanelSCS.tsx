'use client'

/**
 * PanelSCS · el hub del Sistema de Contenido Salvaje.
 *
 * Todo el estado del cliente en un solo componente. Cuatro cajas
 * arriba (acciones), un grid abajo (brain a la izquierda, historial a
 * la derecha) y un modal que abre la semana seleccionada o el
 * formulario de nueva experiencia.
 *
 * MVP a proposito. Cuando el uso pida separar, se separa.
 */

import { useEffect, useRef, useState, useTransition } from 'react'
import {
  anadirExperiencia,
  generarSemana,
  getSemanaCompleta,
  limpiarPobladoInicial,
  marcarPublicado,
  poblarBrainInicial,
  registrarFeedback,
} from '@/features/marca/scs/acciones'
import type {
  SCSBrainResumen,
  SCSSemana,
  SCSSemanaCompleta,
} from '@/features/marca/scs/tipos'
import { CATEGORIAS } from '@/features/marca/scs/tipos'

interface Props {
  brainInicial: SCSBrainResumen[]
  semanasIniciales: SCSSemana[]
}

type Vista = 'inicio' | 'experiencia' | 'semana' | 'brain'

export function PanelSCS({ brainInicial, semanasIniciales }: Props) {
  const [vista, setVista] = useState<Vista>('inicio')
  const [brain, setBrain] = useState(brainInicial)
  const [semanas, setSemanas] = useState(semanasIniciales)
  const [semanaAbierta, setSemanaAbierta] = useState<SCSSemanaCompleta | null>(null)
  const [experiencia, setExperiencia] = useState('')
  const [feedback, setFeedback] = useState<string | null>(null)
  // `pendiente` es de toda la pantalla. `tarea` dice cual de ellas,
  // para poner la barra en el sitio correcto y no en los dos.
  const [tarea, setTarea] = useState<'semana' | 'experiencia' | null>(null)
  const [pendiente, empezar] = useTransition()

  const totalBrain = brain.reduce((s, r) => s + r.total, 0)

  const generar = () =>
    empezar(async () => {
      setFeedback(null)
      setTarea('semana')
      const r = await generarSemana()
      setTarea(null)
      if (!r.ok) {
        setFeedback('No se pudo, ' + r.error)
        return
      }
      const s = await getSemanaCompleta(r.semana_id)
      if (s) {
        setSemanaAbierta(s)
        setVista('semana')
        setSemanas(prev => {
          if (prev.some(x => x.id === s.id)) return prev
          return [s, ...prev].slice(0, 12)
        })
      }
    })

  const enviarExperiencia = () =>
    empezar(async () => {
      setFeedback(null)
      setTarea('experiencia')
      const r = await anadirExperiencia(experiencia)
      setTarea(null)
      if (!r.ok) {
        setFeedback('No se pudo, ' + r.error)
        return
      }
      setExperiencia('')
      setFeedback(r.ideas_ids.length > 0
        ? `Guardado. ${r.ideas_ids.length} ${r.ideas_ids.length === 1 ? 'idea' : 'ideas'} al banco.`
        : 'Guardado.')
      setVista('inicio')
    })

  const abrirSemana = (semana: SCSSemana) =>
    empezar(async () => {
      const s = await getSemanaCompleta(semana.id)
      if (s) {
        setSemanaAbierta(s)
        setVista('semana')
      }
    })

  const poblar = () =>
    empezar(async () => {
      const r = await poblarBrainInicial()
      if (!r.ok) {
        setFeedback('No se pudo, ' + r.error)
        return
      }
      setFeedback(r.ya_existian
        ? 'El brain ya tenia piezas iniciales. Nada que hacer.'
        : `Poblado con ${r.insertadas} piezas verificadas desde tu memoria.`)
    })

  const resetPoblado = () =>
    empezar(async () => {
      const r = await limpiarPobladoInicial()
      if (r.ok) setFeedback('Piezas iniciales borradas. Las tuyas siguen intactas.')
    })

  // ── RENDER ───────────────────────────────────────────────────────────────

  if (vista === 'semana' && semanaAbierta) {
    return (
      <VistaSemana
        semana={semanaAbierta}
        onVolver={() => setVista('inicio')}
        onRefresh={async () => {
          const s = await getSemanaCompleta(semanaAbierta.id)
          if (s) setSemanaAbierta(s)
        }}
      />
    )
  }

  if (vista === 'experiencia') {
    return (
      <div className="mx-auto max-w-[860px] px-5 py-6 sm:px-10 sm:py-10">
        <BotonVolver onClick={() => { setVista('inicio'); setExperiencia('') }} />
        <header className="mt-4 mb-6">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
            + Añadir experiencia
          </p>
          <h1 className="mt-2.5 text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-neutral-900">
            Cuentaselo como se lo contarias a un amigo
          </h1>
          <p className="mt-2.5 text-[14px] leading-[1.7] text-neutral-500">
            La IA lo organiza. Tu solo escribes. Cliente que te dijo algo, momento que has pensado, idea que se te acaba de ocurrir.
          </p>
        </header>
        <textarea
          value={experiencia}
          onChange={e => setExperiencia(e.target.value)}
          rows={10}
          className="w-full rounded-2xl border border-neutral-200 bg-white px-5 py-4 text-[15px] leading-[1.7] text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900"
          placeholder="Hoy un cliente me ha dicho..."
          autoFocus
        />
        <div className="mt-4 flex items-center gap-3">
          <button
            onClick={enviarExperiencia}
            disabled={pendiente || !experiencia.trim()}
            className="rounded-full bg-neutral-900 px-6 py-3 text-[13px] font-bold uppercase tracking-[0.14em] text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            {tarea === 'experiencia' ? 'Guardando' : 'Guardar en el brain'}
          </button>
          {feedback && <span className="text-[13px] text-neutral-600">{feedback}</span>}
        </div>
        {tarea === 'experiencia' && (
          <div className="mt-5 max-w-[420px] text-neutral-900">
            <BarraEspera segundos={8} fases={FASES_EXPERIENCIA} />
          </div>
        )}
      </div>
    )
  }

  if (vista === 'brain') {
    return (
      <div className="mx-auto max-w-[860px] px-5 py-6 sm:px-10 sm:py-10">
        <BotonVolver onClick={() => setVista('inicio')} />
        <header className="mt-4 mb-6">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
            Brand Brain
          </p>
          <h1 className="mt-2.5 text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-neutral-900">
            Todo lo que te hace unico
          </h1>
        </header>
        <div className="grid gap-3">
          {CATEGORIAS.map(cat => {
            const r = brain.find(b => b.categoria === cat.key)
            return (
              <div key={cat.key} className="flex items-center justify-between rounded-xl border border-neutral-200 bg-white px-5 py-4">
                <div>
                  <p className="text-[14px] font-bold text-neutral-900">{cat.nombre}</p>
                  <p className="text-[12.5px] text-neutral-500">{cat.que}</p>
                </div>
                <p className="text-[22px] font-bold tabular-nums text-neutral-900">{r?.total ?? 0}</p>
              </div>
            )
          })}
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          {totalBrain === 0 ? (
            <button
              onClick={poblar}
              disabled={pendiente}
              className="rounded-full bg-neutral-900 px-6 py-3 text-[13px] font-bold uppercase tracking-[0.14em] text-white disabled:opacity-40"
            >
              {pendiente ? 'Poblando...' : 'Poblar desde memoria'}
            </button>
          ) : (
            <button
              onClick={resetPoblado}
              disabled={pendiente}
              className="rounded-full border border-neutral-300 bg-white px-6 py-3 text-[13px] font-bold uppercase tracking-[0.14em] text-neutral-900 hover:bg-neutral-50 disabled:opacity-40"
            >
              Borrar poblado inicial (tus experiencias siguen)
            </button>
          )}
          {feedback && <span className="self-center text-[13px] text-neutral-600">{feedback}</span>}
        </div>
      </div>
    )
  }

  // Vista principal
  return (
    <div className="mx-auto max-w-[860px] px-5 py-6 sm:px-10 sm:py-10">
      <header className="mb-7">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          Bloque 4 · Marca · Sistema de Contenido
        </p>
        <h1 className="mt-2.5 text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-neutral-900">
          SCS · Sistema de Contenido Salvaje
        </h1>
        <p className="mt-2.5 text-[14px] leading-[1.7] text-neutral-500">
          Un cerebro que aprende de tu marca. Cada domingo, siete cosas que quieres decir. Nada mas.
        </p>
      </header>

      {/* ── 2 acciones grandes ── */}
      <section className="grid gap-3 sm:grid-cols-2">
        <button
          onClick={generar}
          disabled={pendiente || totalBrain === 0}
          className={`group rounded-2xl bg-neutral-900 px-6 py-8 text-left text-white transition ${
            totalBrain === 0 ? 'cursor-not-allowed opacity-40' : ''
          }`}
        >
          <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-white/60">
            Domingo
          </p>
          <p className="mt-2 text-[22px] font-bold leading-tight">
            {tarea === 'semana' ? 'Generando tu semana' : 'Generar semana'}
          </p>
          {tarea === 'semana' ? (
            <BarraEspera segundos={36} fases={FASES_SEMANA} />
          ) : (
            <p className="mt-2 text-[13px] leading-[1.6] text-white/70">
              {totalBrain === 0
                ? 'Puebla el brain primero'
                : 'Siete piezas listas para grabar'}
            </p>
          )}
        </button>

        <button
          onClick={() => setVista('experiencia')}
          className="group rounded-2xl border border-neutral-200 bg-white px-6 py-8 text-left transition hover:border-neutral-900"
        >
          <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
            Cuando quieras
          </p>
          <p className="mt-2 text-[22px] font-bold leading-tight text-neutral-900">
            + Añadir experiencia
          </p>
          <p className="mt-2 text-[13px] leading-[1.6] text-neutral-500">
            Cuentaselo como a un amigo. La IA lo organiza.
          </p>
        </button>
      </section>

      {feedback && (
        <p className="mt-4 rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-3 text-[13px] text-neutral-700">
          {feedback}
        </p>
      )}

      {/* ── grid brand brain + historial ── */}
      <section className="mt-8 grid gap-3 sm:grid-cols-2">
        <button
          onClick={() => setVista('brain')}
          className="rounded-2xl border border-neutral-200 bg-white px-6 py-5 text-left transition hover:border-neutral-900"
        >
          <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
            Brand Brain
          </p>
          <p className="mt-2 text-[36px] font-bold leading-none tabular-nums text-neutral-900">
            {totalBrain}
          </p>
          <p className="mt-2 text-[13px] text-neutral-500">
            piezas en tu cerebro de marca
          </p>
        </button>

        <div className="rounded-2xl border border-neutral-200 bg-white px-6 py-5">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
            Historial
          </p>
          {semanas.length === 0 ? (
            <p className="mt-4 text-[13px] text-neutral-500">
              Todavia no has generado ninguna semana.
            </p>
          ) : (
            <ul className="mt-3 space-y-1.5">
              {semanas.slice(0, 5).map(s => (
                <li key={s.id}>
                  <button
                    onClick={() => abrirSemana(s)}
                    className="w-full text-left text-[13.5px] text-neutral-700 hover:text-neutral-900"
                  >
                    Semana {s.semana} de {s.anio}
                    <span className="ml-2 text-neutral-400">
                      {new Date(s.generada_at).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  )
}

// ──────────────────────────────────────────────────────────────────────────
// VISTA SEMANA · las 7 piezas
// ──────────────────────────────────────────────────────────────────────────

function VistaSemana({
  semana,
  onVolver,
  onRefresh,
}: {
  semana: SCSSemanaCompleta
  onVolver: () => void
  onRefresh: () => Promise<void>
}) {
  const [pendiente, empezar] = useTransition()
  // El voto no vuelve en los datos de la pieza, asi que se recuerda
  // aqui para que el boton responda al instante.
  const [votos, setVotos] = useState<Record<string, 'me_gusta' | 'no_soy_yo'>>({})

  const togglePublicado = (id: string, actual: string) =>
    empezar(async () => {
      await marcarPublicado(id, actual !== 'publicado')
      await onRefresh()
    })

  const feedback = (id: string, tipo: 'me_gusta' | 'no_soy_yo') =>
    empezar(async () => {
      setVotos((v) => ({ ...v, [id]: tipo }))
      await registrarFeedback(id, tipo)
      await onRefresh()
    })

  return (
    <div className="mx-auto max-w-[860px] px-5 py-6 sm:px-10 sm:py-10">
      <BotonVolver onClick={onVolver} />
      <header className="mt-4 mb-7">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          Semana {semana.semana} de {semana.anio}
        </p>
        <h1 className="mt-2.5 text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-neutral-900">
          Tus siete cosas
        </h1>
        <p className="mt-2.5 text-[14px] leading-[1.7] text-neutral-500">
          Di si cada pieza suena a ti. Lo que marcas como tuyo vuelve mas, lo
          que no, se aparta. Asi la semana que viene se parece mas a ti.
        </p>
      </header>

      <div className="space-y-6">
        {semana.piezas.map(p => {
          const publicada = p.estado === 'publicado'
          return (
            <article
              key={p.id}
              className={`rounded-2xl border px-7 py-7 transition ${publicada ? 'border-emerald-200 bg-emerald-50/30' : 'border-neutral-200 bg-white'}`}
            >
              {/* Cabecera minima. Solo el dia, discreto. */}
              <div className="flex items-baseline justify-between">
                <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-400">
                  Día {p.dia}
                </p>
                {publicada && (
                  <span className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-emerald-600">
                    Publicada
                  </span>
                )}
              </div>

              {/* IDEA, lo primero y mas grande. Frase que resume la pieza. */}
              <p className="mt-3 text-[19px] font-bold leading-tight tracking-[-0.01em] text-neutral-900">
                {p.idea}
              </p>

              {/* HOOK, cursiva con comillas. Lo que dice al empezar. */}
              <p className="mt-5 text-[16px] leading-[1.4] text-neutral-800 italic">
                &ldquo;{p.hook}&rdquo;
              </p>

              {/* GUION, lista limpia. 3 o 4 puntos como mucho. */}
              <ul className="mt-5 space-y-1.5">
                {p.guion.map((g, i) => (
                  <li
                    key={i}
                    className="flex gap-3 text-[15px] leading-[1.55] text-neutral-800"
                  >
                    <span className="mt-[9px] h-[3px] w-[3px] shrink-0 rounded-full bg-neutral-400" />
                    <span>{g}</span>
                  </li>
                ))}
              </ul>

              {/* CIERRE solo si aporta. Si es null, no aparece nada. */}
              {p.cierre && (
                <p className="mt-5 text-[16px] leading-[1.4] text-neutral-800 italic">
                  &ldquo;{p.cierre}&rdquo;
                </p>
              )}

              {/* Acciones abajo, sin etiquetas verbosas. */}
              <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-neutral-100 pt-4">
                <button
                  onClick={() => togglePublicado(p.id, p.estado)}
                  disabled={pendiente}
                  className={`rounded-full px-4 py-2 text-[12px] font-bold uppercase tracking-[0.14em] transition ${
                    publicada
                      ? 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                      : 'bg-neutral-900 text-white hover:bg-black'
                  }`}
                >
                  {publicada ? '✓ Publicada' : 'Marcar publicada'}
                </button>
                <button
                  onClick={() => feedback(p.id, 'me_gusta')}
                  disabled={pendiente}
                  title="Sube el peso de lo que se uso para escribirla"
                  className={`rounded-full border px-4 py-2 text-[12px] font-bold uppercase tracking-[0.14em] transition ${
                    votos[p.id] === 'me_gusta'
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                      : 'border-neutral-200 bg-white text-neutral-500 hover:border-emerald-400 hover:text-emerald-700'
                  }`}
                >
                  Esto soy yo
                </button>
                <button
                  onClick={() => feedback(p.id, 'no_soy_yo')}
                  disabled={pendiente}
                  title="Baja el peso y evita repetir ese angulo"
                  className={`rounded-full border px-4 py-2 text-[12px] font-bold uppercase tracking-[0.14em] transition ${
                    votos[p.id] === 'no_soy_yo'
                      ? 'border-red-200 bg-red-50 text-red-700'
                      : 'border-neutral-200 bg-white text-neutral-500 hover:border-red-400 hover:text-red-700'
                  }`}
                >
                  Esto no soy yo
                </button>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}

/**
 * BARRA DE ESPERA.
 *
 * La IA no puede decir por donde va, asi que la barra avanza sobre el
 * tiempo medido de verdad: 36 s la semana entera, 8 s una experiencia.
 * Se frena al 92 % y espera ahi. Nunca finge que ha terminado antes de
 * tiempo, que es la unica forma de que una barra mienta.
 */
function BarraEspera({
  segundos,
  fases,
}: {
  segundos: number
  fases: string[]
}) {
  const [pasados, setPasados] = useState(0)
  const inicio = useRef(Date.now())

  useEffect(() => {
    inicio.current = Date.now()
    const t = setInterval(() => setPasados((Date.now() - inicio.current) / 1000), 200)
    return () => clearInterval(t)
  }, [])

  const avance = Math.min(92, (pasados / segundos) * 92)
  const fase = fases[Math.min(fases.length - 1, Math.floor((pasados / segundos) * fases.length))]
  const quedan = Math.max(0, Math.round(segundos - pasados))

  return (
    <div className="mt-4">
      <div
        role="progressbar"
        aria-valuenow={Math.round(avance)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={fase}
        className="h-[3px] w-full overflow-hidden rounded-full bg-current/15"
      >
        <div
          className="h-full rounded-full bg-current transition-[width] duration-200 ease-linear"
          style={{ width: `${avance}%` }}
        />
      </div>
      <div className="mt-2.5 flex items-baseline justify-between gap-4">
        <p className="text-[12.5px] leading-[1.5] opacity-70">{fase}</p>
        <p className="shrink-0 text-[12.5px] tabular-nums opacity-45">
          {quedan > 0 ? `${quedan} s` : 'casi'}
        </p>
      </div>
    </div>
  )
}

const FASES_SEMANA = [
  'Leyendo tu Brand Brain',
  'Eligiendo que decir esta semana',
  'Escribiendo los siete guiones',
  'Afinando los ganchos',
]

const FASES_EXPERIENCIA = [
  'Leyendo lo que has escrito',
  'Colocandolo en tu cerebro de marca',
  'Sacando ideas para el banco',
]

function BotonVolver({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="text-[13px] text-neutral-500 hover:text-neutral-900"
    >
      ← Volver
    </button>
  )
}
