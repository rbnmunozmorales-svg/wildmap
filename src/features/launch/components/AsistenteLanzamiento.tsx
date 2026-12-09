'use client'

import { useEffect, useState, useTransition, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { ImproveWithAI } from '@/features/onboarding/components/ImproveWithAI'
import {
  RATIOS_POR_DEFECTO,
  proyectar,
  type Ratios,
  type ModoProyeccion,
} from '@/features/proyeccion/calculo'
import { bajarPromesaATierra } from '../services/aterrizarPromesaService'
import {
  crearBorrador,
  guardarCuando,
  guardarQue,
  ofertasImportables,
  importarOferta,
  crearOfertaVacia,
  guardarProyeccion,
} from '../services/asistenteLanzamiento'

const PASOS = ['Cuándo', 'Promesa', '3 claves', 'Oferta', 'Inversión'] as const

const eur = (n: number) =>
  new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 }).format(Math.round(n))
const num = (n: number) => Math.round(n).toLocaleString('es-ES')

export function AsistenteLanzamiento() {
  const router = useRouter()
  const [paso, setPaso] = useState(1)
  const [creado, setCreado] = useState(false)
  const [guardando, startGuardar] = useTransition()
  const [error, setError] = useState<string | null>(null)

  // Paso 1
  const [fecha, setFecha] = useState('')
  const [hora, setHora] = useState('')

  // Pasos 2 y 3
  const [que, setQue] = useState({
    nombre_evento: '',
    promesa: '',
    clave_1: '',
    clave_2: '',
    clave_3: '',
  })
  const [ideas, setIdeas] = useState('')
  const [candidatas, setCandidatas] = useState<string[] | null>(null)
  const [pensando, startPensar] = useTransition()

  // Paso 4
  const [importables, setImportables] = useState<{ launchId: string; nombre: string }[]>([])
  const [eleccionOferta, setEleccionOferta] = useState<'importar' | 'nueva' | null>(null)
  const [origenOferta, setOrigenOferta] = useState('')

  // Paso 5
  const [modo, setModo] = useState<ModoProyeccion>('facturacion')
  const [ticket, setTicket] = useState(2500)
  const [objetivo, setObjetivo] = useState(12500)
  const [inversion, setInversion] = useState(1600)
  const [ratios, setRatios] = useState<Ratios>(RATIOS_POR_DEFECTO)
  const setRatio = (key: keyof Ratios, valor: number) =>
    setRatios((prev) => ({ ...prev, [key]: { ...prev[key], valor } }))

  useEffect(() => {
    ofertasImportables().then(setImportables)
  }, [])

  const embudo = proyectar(
    modo,
    { ticket, objetivoFacturacion: objetivo, inversion },
    ratios
  )

  function aterrizar() {
    setError(null)
    startPensar(async () => {
      const r = await bajarPromesaATierra({
        ideas,
        nombreEvento: que.nombre_evento,
        dias: 1,
      })
      if (r.success && r.promesas) setCandidatas(r.promesas)
      else setError(r.error ?? 'No se pudo aterrizar la promesa')
    })
  }

  function avanzar() {
    setError(null)
    startGuardar(async () => {
      if (paso === 1) {
        if (!fecha) return setError('Pon la fecha del evento para seguir.')
        if (!creado) {
          const c = await crearBorrador(`Lanzamiento ${fecha}`)
          if (!c.ok) return setError(c.error ?? 'No se pudo crear el lanzamiento')
          setCreado(true)
        }
        const r = await guardarCuando(fecha, hora || null)
        if (!r.ok) return setError(r.error!)
        setPaso(2)
      } else if (paso === 2) {
        if (!que.nombre_evento.trim() || !que.promesa.trim())
          return setError('Necesito el nombre y la promesa del evento.')
        const r = await guardarQue(que)
        if (!r.ok) return setError(r.error!)
        setPaso(3)
      } else if (paso === 3) {
        const r = await guardarQue(que)
        if (!r.ok) return setError(r.error!)
        setPaso(4)
      } else if (paso === 4) {
        if (eleccionOferta === 'importar') {
          if (!origenOferta) return setError('Elige de qué lanzamiento copiar la oferta.')
          const r = await importarOferta(origenOferta)
          if (!r.ok) return setError(r.error!)
        } else if (eleccionOferta === 'nueva') {
          const r = await crearOfertaVacia()
          if (!r.ok) return setError(r.error!)
        } else {
          return setError('Elige importar una oferta o crear una nueva.')
        }
        setPaso(5)
      } else if (paso === 5) {
        const r = await guardarProyeccion({
          modo,
          ticket,
          objetivo_facturacion: modo === 'facturacion' ? objetivo : null,
          inversion: modo === 'inversion' ? inversion : null,
          cpl: ratios.cpl.valor,
          pct_asistencia: ratios.pctAsistencia.valor,
          pct_retencion: ratios.pctRetencion.valor,
          pct_agendadas: ratios.pctAgendadas.valor,
          pct_asistencia_llamada: ratios.pctAsistenciaLlamada.valor,
          pct_cierre: ratios.pctCierre.valor,
        })
        if (!r.ok) return setError(r.error!)
        setPaso(6)
      }
    })
  }

  // ─────────────────────────────── PANTALLA FINAL
  if (paso === 6) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-16 text-center">
        <div className="text-[13px] font-bold uppercase tracking-[0.22em] text-salvaje">
          Listo
        </div>
        <h1 className="mt-3 text-[30px] font-black text-salvaje-deep">
          Tu lanzamiento está en pie
        </h1>
        <p className="mx-auto mt-3 max-w-md text-[14px] leading-[1.7] text-neutral-500">
          Ya tienes fecha, promesa, las tres claves, la oferta y tu objetivo con
          la inversión. Desde aquí lo afinas en tu panel.
        </p>
        <button
          type="button"
          onClick={() => router.push('/mi-lanzamiento')}
          className="mt-8 rounded-lg bg-salvaje-deep px-7 py-3 text-[13px] font-bold text-white"
        >
          Ir a mi lanzamiento →
        </button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl px-5 py-8">
      {/* Barra de progreso */}
      <div className="mb-8 flex items-center gap-2">
        {PASOS.map((p, i) => {
          const n = i + 1
          const activo = n === paso
          const hecho = n < paso
          return (
            <div key={p} className="flex flex-1 flex-col gap-1.5">
              <div
                className={`h-1 rounded-full transition-colors ${
                  hecho || activo ? 'bg-salvaje' : 'bg-neutral-200'
                }`}
              />
              <span
                className={`text-[10px] font-bold uppercase tracking-wider ${
                  activo ? 'text-salvaje' : 'text-neutral-400'
                }`}
              >
                {n}. {p}
              </span>
            </div>
          )
        })}
      </div>

      {/* ───────────── PASO 1 · CUÁNDO */}
      {paso === 1 && (
        <Bloque
          titulo="¿Cuándo es tu evento?"
          ayuda="De la fecha cuelga todo: el calendario de WhatsApp, la cuenta atrás y el plan. Por eso va primero."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-[12.5px] font-bold text-neutral-900">Fecha del evento</span>
              <input
                type="date"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                className={INPUT}
              />
            </label>
            <label className="block">
              <span className="text-[12.5px] font-bold text-neutral-900">
                Hora <span className="font-normal text-neutral-400">(opcional)</span>
              </span>
              <input
                type="time"
                value={hora}
                onChange={(e) => setHora(e.target.value)}
                className={INPUT}
              />
            </label>
          </div>
        </Bloque>
      )}

      {/* ───────────── PASO 2 · PROMESA */}
      {paso === 2 && (
        <Bloque
          titulo="¿Qué prometes?"
          ayuda="Lo más importante del evento. Si no está claro, nadie se apunta."
        >
          <label className="block">
            <span className="text-[12.5px] font-bold text-neutral-900">Nombre del evento</span>
            <input
              value={que.nombre_evento}
              onChange={(e) => setQue({ ...que, nombre_evento: e.target.value })}
              placeholder="Con el que lo vas a anunciar"
              className={INPUT}
            />
          </label>

          <div className="mt-5 rounded-xl border border-neutral-200 bg-cream p-4">
            <span className="text-[12.5px] font-bold text-neutral-900">
              Vacíalo todo: ¿qué van a aprender o vivir en tu evento?
            </span>
            <p className="mt-1 text-[11.5px] text-neutral-400">
              Sin orden ni miedo. Escribe en bruto. La IA lo baja a tierra.
            </p>
            <textarea
              rows={4}
              value={ideas}
              onChange={(e) => setIdeas(e.target.value)}
              className={`${INPUT} resize-y leading-[1.6]`}
            />
            <button
              type="button"
              onClick={aterrizar}
              disabled={pensando || ideas.trim().length < 10}
              className="mt-3 inline-flex items-center gap-2 rounded-full bg-salvaje px-5 py-2.5 text-[12.5px] font-semibold text-white disabled:opacity-45"
            >
              {pensando ? (
                <>
                  <span className="h-2 w-2 animate-pulse rounded-full bg-white" />
                  Aterrizando…
                </>
              ) : (
                <>✦ Aterrizar mi promesa con IA</>
              )}
            </button>

            {candidatas && (
              <div className="mt-4 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-upper text-salvaje">
                  Elige la que más te represente (y edítala)
                </p>
                {candidatas.map((c, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setQue({ ...que, promesa: c })}
                    className={`block w-full rounded-lg border p-3 text-left text-[13px] leading-[1.55] transition-colors ${
                      que.promesa === c
                        ? 'border-salvaje bg-salvaje-faint text-salvaje-deep'
                        : 'border-neutral-200 bg-white text-neutral-700 hover:border-salvaje-border'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}
          </div>

          <label className="mt-5 block">
            <span className="text-[12.5px] font-bold text-neutral-900">
              Tu promesa, en una frase
            </span>
            <textarea
              rows={2}
              value={que.promesa}
              onChange={(e) => setQue({ ...que, promesa: e.target.value })}
              placeholder="Qué se lleva quien asiste, medible si puede ser"
              className={`${INPUT} resize-y leading-[1.6]`}
            />
          </label>
        </Bloque>
      )}

      {/* ───────────── PASO 3 · TRES CLAVES */}
      {paso === 3 && (
        <Bloque
          titulo="Las 3 claves del evento"
          ayuda="Lo que se llevan, una detrás de otra. Son la estructura que convierte: oportunidad, método y objeciones."
        >
          <ClaveCampo
            etiqueta="Clave 1 · La nueva oportunidad"
            ayuda="Qué creencia le cambias. 'No necesitas X, necesitas Y.'"
            valor={que.clave_1}
            onChange={(v) => setQue({ ...que, clave_1: v })}
            contexto={que.promesa}
          />
          <ClaveCampo
            etiqueta="Clave 2 · Tu metodología única"
            ayuda="La parte de tu método que le enseñas ese día."
            valor={que.clave_2}
            onChange={(v) => setQue({ ...que, clave_2: v })}
            contexto={que.promesa}
          />
          <ClaveCampo
            etiqueta="Clave 3 · Dudas y objeciones"
            ayuda="Qué freno le quitas para que se atreva a dar el paso."
            valor={que.clave_3}
            onChange={(v) => setQue({ ...que, clave_3: v })}
            contexto={que.promesa}
          />
        </Bloque>
      )}

      {/* ───────────── PASO 4 · OFERTA */}
      {paso === 4 && (
        <Bloque
          titulo="Tu oferta"
          ayuda="Lo que venderás en el evento. Parte de una que ya tengas o empieza una nueva."
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              disabled={importables.length === 0}
              onClick={() => setEleccionOferta('importar')}
              className={`rounded-xl border p-4 text-left transition-colors disabled:opacity-40 ${
                eleccionOferta === 'importar'
                  ? 'border-salvaje bg-salvaje-faint'
                  : 'border-neutral-200 hover:border-salvaje-border'
              }`}
            >
              <div className="text-[14px] font-bold text-salvaje-deep">
                Usar una que ya tengo
              </div>
              <div className="mt-1 text-[12px] text-neutral-500">
                {importables.length > 0
                  ? 'Copia la oferta de otro lanzamiento y la retocas.'
                  : 'Aún no tienes ninguna oferta guardada.'}
              </div>
            </button>
            <button
              type="button"
              onClick={() => setEleccionOferta('nueva')}
              className={`rounded-xl border p-4 text-left transition-colors ${
                eleccionOferta === 'nueva'
                  ? 'border-salvaje bg-salvaje-faint'
                  : 'border-neutral-200 hover:border-salvaje-border'
              }`}
            >
              <div className="text-[14px] font-bold text-salvaje-deep">Crear una nueva</div>
              <div className="mt-1 text-[12px] text-neutral-500">
                Los 11 pasos de la Oferta Rompe-Mercados, en blanco.
              </div>
            </button>
          </div>

          {eleccionOferta === 'importar' && importables.length > 0 && (
            <label className="mt-4 block">
              <span className="text-[12.5px] font-bold text-neutral-900">
                ¿De qué lanzamiento?
              </span>
              <select
                value={origenOferta}
                onChange={(e) => setOrigenOferta(e.target.value)}
                className={INPUT}
              >
                <option value="">Elige uno…</option>
                {importables.map((o) => (
                  <option key={o.launchId} value={o.launchId}>
                    {o.nombre}
                  </option>
                ))}
              </select>
            </label>
          )}
        </Bloque>
      )}

      {/* ───────────── PASO 5 · INVERSIÓN */}
      {paso === 5 && (
        <Bloque
          titulo="Inversión y objetivo"
          ayuda="Los ratios vienen de tus lanzamientos reales. Ajusta los que quieras; los números se recalculan solos."
        >
          {/* Modo */}
          <div className="inline-flex rounded-lg border border-neutral-200 p-1">
            {(['facturacion', 'inversion'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setModo(m)}
                className={`rounded-md px-3.5 py-1.5 text-[12px] font-bold transition-colors ${
                  modo === m ? 'bg-salvaje text-white' : 'text-neutral-500'
                }`}
              >
                {m === 'facturacion' ? 'Sé cuánto quiero facturar' : 'Sé cuánto puedo invertir'}
              </button>
            ))}
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <CampoNum
              etiqueta="Precio de venta (ticket)"
              unidad="€"
              valor={ticket}
              onChange={setTicket}
            />
            {modo === 'facturacion' ? (
              <CampoNum
                etiqueta="Quiero facturar"
                unidad="€"
                valor={objetivo}
                onChange={setObjetivo}
              />
            ) : (
              <CampoNum
                etiqueta="Puedo invertir"
                unidad="€"
                valor={inversion}
                onChange={setInversion}
              />
            )}
          </div>

          {/* Ratios */}
          <div className="mt-6 space-y-3">
            {([
              ['cpl', 'Coste por registro (CPL)', '€'],
              ['pctAsistencia', 'Registro → asiste al evento', '%'],
              ['pctRetencion', 'Asiste → aguanta hasta la oferta', '%'],
              ['pctAgendadas', 'Aguanta → reserva llamada', '%'],
              ['pctAsistenciaLlamada', 'Reserva → asiste a la llamada', '%'],
              ['pctCierre', 'Llamada → cierra la venta', '%'],
            ] as const).map(([key, label, unidad]) => {
              const ratio = ratios[key]
              const mostrado = unidad === '%' ? Math.round(ratio.valor * 100) : ratio.valor
              return (
                <div key={key} className="rounded-lg border border-neutral-200 bg-off-white p-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[12.5px] font-semibold text-neutral-900">{label}</span>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        value={mostrado}
                        onChange={(e) => {
                          const v = Number(e.target.value)
                          setRatio(key, unidad === '%' ? v / 100 : v)
                        }}
                        className="w-20 rounded-md border border-neutral-300 px-2 py-1 text-right text-[13px]"
                      />
                      <span className="text-[12px] text-neutral-400">{unidad}</span>
                    </div>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5">
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                        ratio.verificado
                          ? 'bg-status-green-bg text-status-green'
                          : 'bg-status-orange-bg text-status-orange'
                      }`}
                    >
                      {ratio.verificado ? '✓ tu dato' : 'KPI objetivo'}
                    </span>
                    <span className="text-[10.5px] text-neutral-400">{ratio.fuente}</span>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Resultado */}
          <div className="mt-6 rounded-xl border border-salvaje-border bg-salvaje-faint p-5">
            <div className="text-center">
              <div className="text-[11px] font-bold uppercase tracking-upper text-salvaje">
                {modo === 'facturacion'
                  ? 'Tienes que invertir en publicidad'
                  : 'Facturación estimada'}
              </div>
              <div className="mt-1 text-[34px] font-black leading-none text-salvaje-deep">
                {modo === 'facturacion' ? eur(embudo.inversion) : eur(embudo.facturacion)} €
              </div>
              {embudo.roas != null && (
                <div className="mt-1 text-[12px] text-neutral-500">
                  ROAS estimado {embudo.roas.toFixed(1)}x
                </div>
              )}
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 text-center sm:grid-cols-6">
              {[
                ['Leads', embudo.leads],
                ['Asisten', embudo.asistentes],
                ['Aguantan', embudo.retenidos],
                ['Reservas', embudo.reservas],
                ['Llamadas', embudo.llamadas],
                ['Ventas', embudo.ventas],
              ].map(([l, v]) => (
                <div key={l as string} className="rounded-lg bg-white/70 p-2">
                  <div className="text-[16px] font-bold text-salvaje-deep">{num(v as number)}</div>
                  <div className="text-[9.5px] uppercase tracking-wider text-neutral-400">{l}</div>
                </div>
              ))}
            </div>
          </div>
        </Bloque>
      )}

      {error && <p className="mt-4 text-[12.5px] text-status-red">{error}</p>}

      {/* Navegación */}
      <div className="mt-8 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setPaso((p) => Math.max(1, p - 1))}
          disabled={paso === 1 || guardando}
          className="text-[13px] font-semibold text-neutral-400 hover:text-neutral-700 disabled:opacity-30"
        >
          ← Atrás
        </button>
        <button
          type="button"
          onClick={avanzar}
          disabled={guardando}
          className="rounded-lg bg-salvaje-deep px-7 py-3 text-[13px] font-bold text-white disabled:opacity-50"
        >
          {guardando ? 'Guardando…' : paso === 5 ? 'Finalizar' : 'Continuar →'}
        </button>
      </div>
    </div>
  )
}

// ─────────────────────────────── piezas

const INPUT =
  'mt-2 w-full rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[14px] text-neutral-900 outline-none transition-colors focus:border-salvaje focus:bg-cream'

function Bloque({
  titulo,
  ayuda,
  children,
}: {
  titulo: string
  ayuda: string
  children: React.ReactNode
}) {
  return (
    <section>
      <h1 className="text-[22px] font-black text-salvaje-deep">{titulo}</h1>
      <p className="mt-1.5 max-w-xl text-[13px] leading-[1.6] text-neutral-500">{ayuda}</p>
      <div className="mt-6">{children}</div>
    </section>
  )
}

function ClaveCampo({
  etiqueta,
  ayuda,
  valor,
  onChange,
  contexto,
}: {
  etiqueta: string
  ayuda: string
  valor: string
  onChange: (v: string) => void
  contexto: string
}) {
  return (
    <div className="mb-5">
      <span className="text-[12.5px] font-bold text-neutral-900">{etiqueta}</span>
      <span className="ml-2 text-[11.5px] text-neutral-400">{ayuda}</span>
      <textarea
        rows={2}
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        className={`${INPUT} resize-y leading-[1.6]`}
      />
      <ImproveWithAI
        pregunta={etiqueta}
        helper={ayuda}
        value={valor}
        onApply={onChange}
        contextoExtra={contexto ? `Promesa del evento: ${contexto}` : undefined}
      />
    </div>
  )
}

function CampoNum({
  etiqueta,
  unidad,
  valor,
  onChange,
}: {
  etiqueta: string
  unidad: string
  valor: number
  onChange: (n: number) => void
}) {
  return (
    <label className="block">
      <span className="text-[12.5px] font-bold text-neutral-900">{etiqueta}</span>
      <div className="mt-2 flex items-center gap-2">
        <input
          type="number"
          value={valor}
          onChange={(e) => onChange(Number(e.target.value))}
          className="w-full rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[14px] outline-none focus:border-salvaje"
        />
        <span className="text-[13px] text-neutral-400">{unidad}</span>
      </div>
    </label>
  )
}
