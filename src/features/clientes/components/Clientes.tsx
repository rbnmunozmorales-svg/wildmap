'use client'

import { useMemo, useState, useTransition } from 'react'
import {
  guardarCliente,
  borrarCliente,
  enviarAdmision,
  atarCuenta,
  reenviarLlaveCliente,
  reenviarALosQueFaltan,
} from '../acciones'
import {
  ESTADOS,
  PRODUCTOS,
  SEMANAS_DEL_PROGRAMA,
  esEquipo,
  type ClienteVivo,
  type Estado,
} from '../tipos'
import { Insignia, nivelDe } from '@/features/familia/components/Insignia'

const EUR = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
})
const CORTA = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' })
const MES = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' })

const fecha = (f: string | null) => (f ? CORTA.format(new Date(f + 'T00:00:00')) : '—')

type Orden = 'actividad' | 'alfabetico' | 'entrada'

const ORDENES: { valor: Orden; texto: string }[] = [
  { valor: 'actividad', texto: 'Por actividad' },
  { valor: 'alfabetico', texto: 'Por orden alfabético' },
  { valor: 'entrada', texto: 'Por orden de entrada' },
]

/**
 * TUS CLIENTES.
 *
 * Una lista, no un CRM con embudos. Lo único que tiene que contestar
 * de un vistazo es a quién le toca cobrar y quién se ha apagado.
 */
export function Clientes({ inicial }: { inicial: ClienteVivo[] }) {
  const [lista, setLista] = useState(inicial)
  const [abierta, setAbierta] = useState<string | null>(null)
  const [nueva, setNueva] = useState(false)
  const [estado, setEstado] = useState<string | null>(null)
  const [orden, setOrden] = useState<Orden>('actividad')
  const [trabajando, empezar] = useTransition()

  /** Los que tienen cuenta y nunca han llegado a entrar. */
  const sinEntrar = lista.filter((c) => c.usuario_id && c.diasSinEntrar === null).length

  const decir = (t: string) => {
    setEstado(t)
    setTimeout(() => setEstado(null), 2600)
  }

  const totales = useMemo(() => {
    // Cobrado es lo que ESTÁ cobrado: un importe sin fecha de pago es
    // una intención, no dinero. Sumarlo daba el doble de lo que hay.
    //
    // Los de Equipo quedan fuera de TODAS las cuentas de dinero. Dos
    // personas del mismo negocio con una sola matrícula pagada son un
    // pago, no dos, y contarlo dos veces inflaba el cobrado.
    const pagan = lista.filter((c) => !esEquipo(c.producto))

    const cobrado = pagan.reduce(
      (s, c) =>
        s +
        (c.fecha_pago_1 ? Number(c.importe_1 ?? 0) : 0) +
        (c.fecha_pago_2 ? Number(c.importe_2 ?? 0) : 0),
      0,
    )
    const enLaCalle = pagan.reduce(
      (s, c) => (c.fecha_pago_2 ? s : s + Number(c.importe_2 ?? 0)),
      0,
    )
    return {
      cobrado,
      enLaCalle,
      matriculas: pagan.length,
      enEquipo: lista.length - pagan.length,
      // Los que de verdad están dentro de WildMap, es decir, los que
      // tienen su ficha atada a una cuenta. No es lo mismo que el
      // estado, que lo pones tú a mano.
      enWildMap: lista.filter((c) => c.usuario_id).length,
      porCobrar: pagan.filter((c) => c.tocaCobrar).length,
    }
  }, [lista])

  /**
   * EL ORDEN DE LA LISTA.
   *
   * Por defecto manda la actividad, que es lo que contesta "a quién se
   * le ha apagado la luz". Pero cuando lo que buscas es una persona
   * concreta, el orden útil es el alfabético, y cuando quieres ver
   * quién ha entrado último, el de alta. Tres vistas de la misma
   * lista, ninguna pierde a nadie.
   */
  const visibles = useMemo(() => {
    if (orden === 'actividad') return lista
    const copia = [...lista]
    if (orden === 'alfabetico') {
      return copia.sort((a, b) =>
        (a.nombre ?? '').trim().localeCompare((b.nombre ?? '').trim(), 'es', {
          sensitivity: 'base',
        }),
      )
    }
    // Entrada: el último en llegar, arriba.
    return copia.sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''))
  }, [lista, orden])

  /**
   * Manda correos de verdad, así que pregunta antes. Un botón que
   * escribe a trece clientes sin avisar no se pulsa dos veces con
   * tranquilidad.
   */
  const reenviarATodos = () => {
    if (
      !window.confirm(
        `Se les manda un correo con un enlace nuevo a las ${sinEntrar} personas que todavía no han entrado.\n\n¿Lo mando?`,
      )
    )
      return
    empezar(async () => {
      const r = await reenviarALosQueFaltan()
      if (!r.ok) return decir(r.error ?? 'No se pudo enviar')
      const fallos = r.fallos?.length ?? 0
      decir(
        fallos
          ? `Enviadas ${r.enviadas}. No salieron ${fallos}: ${r.fallos?.join(', ')}`
          : `Enviadas ${r.enviadas}. Diles que miren el correo.`,
      )
    })
  }

  /**
   * GUARDA Y DICE SI HA IDO BIEN.
   *
   * Antes la ficha se cerraba en el mismo clic, sin esperar respuesta:
   * si el guardado fallaba, el aviso salía arriba del todo con la
   * ficha ya cerrada y parecía que la persona se había esfumado. Ahora
   * la ficha no se cierra hasta que el guardado vuelve bien.
   */
  const guardar = (id: string | null, campos: Record<string, unknown>) =>
    empezar(async () => {
      const r = await guardarCliente(id, campos)
      if (!r.ok) {
        decir(r.error ?? 'No se pudo guardar')
        return
      }
      setNueva(false)
      decir('Guardado')
      location.reload()
    })

  return (
    <div className="mx-auto max-w-[1100px] px-5 py-6 sm:px-10 sm:py-10">
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
            11.100K · lo tuyo
          </p>
          <h1 className="mt-2.5 text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-neutral-900">
            Tus clientes
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {sinEntrar > 0 && (
            <button
              type="button"
              onClick={reenviarATodos}
              disabled={trabajando}
              className="rounded-lg border border-neutral-200 bg-off-white px-4 py-2.5 text-[13px] font-semibold text-neutral-700 transition-colors hover:border-neutral-300 hover:text-neutral-900 disabled:opacity-50"
            >
              {trabajando
                ? 'Enviando…'
                : `Reenviar el acceso a los ${sinEntrar} que no han entrado`}
            </button>
          )}
          <button
            type="button"
            onClick={() => setNueva(true)}
            className="bg-metal-verde rounded-lg px-5 py-2.5 text-[13px] font-bold text-white"
          >
            Añadir cliente
          </button>
        </div>
      </header>

      {/* ── LOS CUATRO NÚMEROS ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <Dato titulo="Cobrado" valor={EUR.format(totales.cobrado)} />
        <Dato
          titulo="Esperando al éxito"
          valor={EUR.format(totales.enLaCalle)}
          ayuda="Segundos pagos, cuando lleguen a los 10.000 €"
        />
        <Dato
          titulo="Matrículas"
          valor={String(totales.matriculas)}
          ayuda={
            totales.enEquipo
              ? `${totales.enEquipo} más entran en equipo, sin pago propio`
              : undefined
          }
        />
        <Dato
          titulo="Activos en WM"
          valor={String(totales.enWildMap)}
          ayuda="Con su cuenta ya creada"
        />
        <Dato
          titulo="Por cobrar"
          valor={String(totales.porCobrar)}
          alerta={totales.porCobrar > 0}
        />
      </div>

      {estado && (
        <p className="mt-4 text-[12.5px] text-neutral-500">{estado}</p>
      )}

      {/* ── LA LISTA ── */}
      <div className="mt-6 flex items-center justify-end">
        <label className="flex items-center gap-2 text-[12px] text-neutral-400">
          Ordenar
          <select
            value={orden}
            onChange={(e) => setOrden(e.target.value as Orden)}
            className="rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-[12.5px] text-neutral-700"
          >
            {ORDENES.map((o) => (
              <option key={o.valor} value={o.valor}>
                {o.texto}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-3 overflow-hidden rounded-2xl border border-neutral-200 bg-white">
        {visibles.length === 0 && !nueva && (
          <p className="px-7 py-10 text-center text-[13.5px] text-neutral-400">
            Todavía no has metido a nadie. Empieza por los que ya tienes.
          </p>
        )}

        {nueva && (
          <Ficha
            cliente={null}
            alGuardar={(campos) => guardar(null, campos)}
            alCerrar={() => setNueva(false)}
          />
        )}

        {visibles.map((c) => (
          <div key={c.id} className="border-t border-neutral-200 first:border-t-0">
            <button
              type="button"
              onClick={() => setAbierta(abierta === c.id ? null : c.id)}
              className="flex w-full items-center gap-4 px-6 py-4 text-left transition-colors hover:bg-neutral-50"
            >
              <Pastilla estado={c.estado} />
              {/* Su insignia sale de sus datos, igual que en Los
                  Salvajes. Mientras su ficha no esté atada a una
                  cuenta sale la blanca, que es la verdad: todavía no
                  sabemos nada de lo que ha hecho. */}
              <Insignia
                nivel={nivelDe({ facturado: c.facturado, lanzamientos: c.lanzamientos })}
                tamano={20}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14.5px] font-semibold text-neutral-900">
                  {c.nombre}
                </p>
                <p className="truncate text-[12px] text-neutral-400">{c.email}</p>
              </div>

              <div className="hidden w-[104px] shrink-0 sm:block">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-400">
                  Entró
                </p>
                <p className="mt-0.5 text-[13px] text-neutral-700">
                  {c.inicio
                    ? MES.format(new Date(c.inicio + 'T00:00:00'))
                    : '—'}
                </p>
              </div>

              <div className="hidden w-[86px] shrink-0 sm:block">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-400">
                  Semana
                </p>
                {/* Pasadas las once semanas ya no se cuenta: "semana 45
                    de 11" no es un dato, es un error a la vista. */}
                <p className="mt-0.5 text-[13px] text-neutral-700">
                  {!c.semana
                    ? '—'
                    : c.semana > SEMANAS_DEL_PROGRAMA
                      ? 'Cumplido'
                      : `${c.semana} de ${SEMANAS_DEL_PROGRAMA}`}
                </p>
              </div>

              <div className="hidden w-[96px] shrink-0 sm:block">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-400">
                  Facturado
                </p>
                <p className="mt-0.5 text-[13px] text-neutral-700">
                  {c.facturado != null ? EUR.format(c.facturado) : '—'}
                </p>
              </div>

              <div className="w-[112px] shrink-0 text-right">
                {c.tocaCobrar ? (
                  <span className="rounded-full bg-[#fdf5e4] px-3 py-1.5 text-[11px] font-bold text-[#8b6215]">
                    Cóbrale ya
                  </span>
                ) : c.fecha_pago_2 ? (
                  /* Los dos pagos cobrados. Sin esto, meter el segundo
                     pago no cambiaba nada en la fila y parecía que no
                     se había guardado. */
                  <span className="rounded-full bg-[#e9f4ee] px-3 py-1.5 text-[11px] font-bold text-[#1a6b4a]">
                    Pagado entero
                  </span>
                ) : c.diasSinEntrar != null && c.diasSinEntrar >= 10 ? (
                  <span className="rounded-full bg-[#fbecea] px-3 py-1.5 text-[11px] font-bold text-[#8c2b1f]">
                    {c.diasSinEntrar} días fuera
                  </span>
                ) : !c.usuario_id ? (
                  <span className="text-[11.5px] text-neutral-400">Sin acceso</span>
                ) : c.diasSinEntrar === null ? (
                  /* Tiene cuenta y no ha entrado NUNCA. Antes esta fila
                     salía en blanco, igual que la de alguien que entró
                     ayer, y no había forma de ver quién se había
                     quedado fuera. */
                  <span className="rounded-full bg-[#fdf5e4] px-3 py-1.5 text-[11px] font-bold text-[#8b6215]">
                    No ha entrado
                  </span>
                ) : (
                  <span className="text-[11.5px] text-neutral-300">
                    {c.diasSinEntrar != null ? `hace ${c.diasSinEntrar}d` : ''}
                  </span>
                )}
              </div>
            </button>

            {abierta === c.id && (
              <Ficha
                cliente={c}
                alGuardar={(campos) => guardar(c.id, campos)}
                alCerrar={() => setAbierta(null)}
                alAdmitir={(programa) =>
                  empezar(async () => {
                    const r = await enviarAdmision(c.id, programa)
                    if (!r.ok) return decir(r.error ?? 'No se pudo')
                    decir('Admisión enviada')
                    location.reload()
                  })
                }
                alReenviar={async () => {
                  const r = await reenviarLlaveCliente(c.id)
                  decir(r.ok ? 'Llave reenviada' : (r.error ?? 'No se pudo'))
                  return { ok: r.ok, error: r.error }
                }}
                alAtar={() =>
                  empezar(async () => {
                    const r = await atarCuenta(c.id, c.email)
                    if (!r.ok) return decir(r.error ?? 'No se pudo')
                    decir('Cuenta atada')
                    location.reload()
                  })
                }
                alBorrar={() =>
                  empezar(async () => {
                    if (!confirm(`¿Borrar la ficha de ${c.nombre}? Su cuenta no se toca.`)) return
                    const r = await borrarCliente(c.id)
                    if (!r.ok) return decir(r.error ?? 'No se pudo')
                    setLista(lista.filter((x) => x.id !== c.id))
                  })
                }
              />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function Dato({
  titulo,
  valor,
  ayuda,
  alerta,
}: {
  titulo: string
  valor: string
  ayuda?: string
  alerta?: boolean
}) {
  return (
    <div
      className={`rounded-xl border bg-white px-5 py-4 ${
        alerta ? 'border-[#e4c169]' : 'border-neutral-200'
      }`}
    >
      <p className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-neutral-400">
        {titulo}
      </p>
      <p
        className={`mt-1.5 text-[21px] font-bold leading-none tracking-[-0.015em] ${
          alerta ? 'text-[#8b6215]' : 'text-neutral-900'
        }`}
      >
        {valor}
      </p>
      {ayuda && <p className="mt-1 text-[10.5px] text-neutral-400">{ayuda}</p>}
    </div>
  )
}

function Pastilla({ estado }: { estado: Estado }) {
  const e = ESTADOS.find((x) => x.valor === estado) ?? ESTADOS[0]
  return (
    <span
      className="hidden h-2 w-2 shrink-0 rounded-full sm:block"
      style={{ background: e.color }}
      title={e.texto}
    />
  )
}

function Ficha({
  cliente,
  alGuardar,
  alCerrar,
  alAdmitir,
  alAtar,
  alReenviar,
  alBorrar,
}: {
  cliente: ClienteVivo | null
  alGuardar: (campos: Record<string, unknown>) => void
  alCerrar: () => void
  alAdmitir?: (programa: string) => void
  alAtar?: () => void
  alReenviar?: () => Promise<{ ok: boolean; error?: string }>
  alBorrar?: () => void
}) {
  const [f, setF] = useState({
    nombre: cliente?.nombre ?? '',
    email: cliente?.email ?? '',
    telefono: cliente?.telefono ?? '',
    producto: cliente?.producto ?? '11.10K',
    // EL PRECIO DE HOY, no el de siempre.
    //
    // Sube a 2.990 + 2.000 el 31 oct 2026. Esto es solo lo que se
    // PROPONE al crear una ficha nueva: las fichas que ya existen
    // guardan lo que cada una pagó de verdad y no se tocan. Quien
    // entró a 2.500 + 2.500 sigue figurando a 2.500 + 2.500, porque
    // eso es lo que cobró y en un cuaderno de cobros no se reescribe
    // el pasado.
    importe_1: cliente?.importe_1?.toString() ?? '2990',
    fecha_pago_1: cliente?.fecha_pago_1 ?? '',
    importe_2: cliente?.importe_2?.toString() ?? '2000',
    fecha_pago_2: cliente?.fecha_pago_2 ?? '',
    inicio: cliente?.inicio ?? '',
    estado: cliente?.estado ?? 'nuevo',
    notas: cliente?.notas ?? '',
  })

  // El aviso de la pantalla se pinta arriba del todo, y este boton vive
  // abajo, dentro de la ficha abierta. Asi que el boton se lo dice solo.
  const [envio, setEnvio] = useState<'quieto' | 'enviando' | 'hecho' | 'fallo'>('quieto')
  const [fallo, setFallo] = useState<string | null>(null)

  const reenviar = async () => {
    if (!alReenviar || envio === 'enviando') return
    setEnvio('enviando')
    setFallo(null)
    const r = await alReenviar()
    if (r.ok) {
      setEnvio('hecho')
      setTimeout(() => setEnvio('quieto'), 8000)
    } else {
      setEnvio('fallo')
      setFallo(r.error ?? 'No se pudo enviar')
    }
  }

  /** Lo que haya escrito ahora mismo en el desplegable, no lo guardado. */
  const deEquipo = esEquipo(f.producto)

  /**
   * A QUÉ PROGRAMA ENTRA al darle acceso: decide qué ve dentro y qué
   * correo le llega. Se propone según lo que compró; se puede cambiar.
   */
  const [programa, setPrograma] = useState<string | null>(null)
  const programaElegido = programa ?? (/intensivo/i.test(f.producto) ? 'intensivo' : '11.10k')

  const campo = (k: keyof typeof f) => ({
    value: f[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setF({ ...f, [k]: e.target.value }),
    className:
      'mt-1.5 w-full rounded-lg border border-neutral-200 bg-off-white px-3 py-2 text-[13.5px] text-neutral-900 outline-none focus:border-salvaje focus:bg-cream',
  })

  return (
    <div className="border-t border-neutral-200 bg-cream px-6 py-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block sm:col-span-1">
          <Etiqueta>Nombre</Etiqueta>
          <input {...campo('nombre')} />
        </label>
        <label className="block sm:col-span-1">
          <Etiqueta>Correo</Etiqueta>
          <input {...campo('email')} type="email" />
        </label>
        <label className="block sm:col-span-1">
          <Etiqueta>Teléfono</Etiqueta>
          <input {...campo('telefono')} />
        </label>

        <label className="block">
          <Etiqueta>Qué te compró</Etiqueta>
          <select {...campo('producto')}>
            {PRODUCTOS.map((p) => (
              <option key={p.valor} value={p.valor}>
                {p.texto}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <Etiqueta>Arranca el</Etiqueta>
          <input {...campo('inicio')} type="date" />
        </label>
        <label className="block">
          <Etiqueta>Estado</Etiqueta>
          <select {...campo('estado')}>
            {ESTADOS.map((e) => (
              <option key={e.valor} value={e.valor}>
                {e.texto}
              </option>
            ))}
          </select>
        </label>

        {/* Un compañero de equipo no tiene pagos propios: su matrícula
            la pagó otro. Enseñarle casillas de importe es invitar a
            apuntar dos veces el mismo dinero. */}
        {deEquipo ? (
          <p className="col-span-full rounded-xl bg-neutral-50 px-4 py-3 text-[12.5px] text-neutral-500">
            Entra bajo una matrícula que ya está pagada, así que no suma
            dinero en ningún número de arriba.
          </p>
        ) : (
          <>
        <label className="block">
          <Etiqueta>Primer pago</Etiqueta>
          <input {...campo('importe_1')} inputMode="decimal" />
        </label>
        <label className="block">
          <Etiqueta>Lo pagó el</Etiqueta>
          <input {...campo('fecha_pago_1')} type="date" />
        </label>
        <div />

        <label className="block">
          <Etiqueta>Segundo pago</Etiqueta>
          <input {...campo('importe_2')} inputMode="decimal" />
        </label>
        <label className="block">
          <Etiqueta>Lo pagó el</Etiqueta>
          <input {...campo('fecha_pago_2')} type="date" />
        </label>
        <div className="flex items-end">
          {cliente?.fin && (
            <p className="pb-2 text-[12px] text-neutral-500">
              Se le cumple el {fecha(cliente.fin)}
            </p>
          )}
        </div>
          </>
        )}

        <label className="block sm:col-span-3">
          <Etiqueta>Notas</Etiqueta>
          <textarea rows={2} {...campo('notas')} />
        </label>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() =>
            alGuardar({
              ...f,
              // Si entra en equipo, sus casillas de dinero se vacían al
              // guardar. Dejarlas con el importe por defecto escondido
              // guardaba una cifra que no existe.
              importe_1: deEquipo ? null : f.importe_1 ? Number(f.importe_1) : null,
              importe_2: deEquipo ? null : f.importe_2 ? Number(f.importe_2) : null,
              fecha_pago_1: deEquipo ? null : f.fecha_pago_1 || null,
              fecha_pago_2: deEquipo ? null : f.fecha_pago_2 || null,
            })
          }
          className="bg-metal-verde rounded-lg px-5 py-2.5 text-[13px] font-bold text-white"
        >
          Guardar
        </button>

        {cliente && !cliente.usuario_id && alAdmitir && (
          <>
            <select
              aria-label="Programa"
              value={programaElegido}
              onChange={(e) => setPrograma(e.target.value)}
              className="rounded-lg border border-neutral-200 bg-white px-3 py-2.5 text-[13px] font-semibold text-neutral-700 outline-none focus:border-salvaje"
            >
              <option value="11.10k">Acceso a 11.10K</option>
              <option value="intensivo">Acceso al Intensivo</option>
            </select>
            <button
              type="button"
              onClick={() => alAdmitir(programaElegido)}
              className="bg-metal-oro rounded-lg px-5 py-2.5 text-[13px] font-bold"
            >
              Enviar admisión
            </button>
          </>
        )}
        {cliente && !cliente.usuario_id && alAtar && (
          <button
            type="button"
            onClick={alAtar}
            className="rounded-lg border border-neutral-200 bg-white px-4 py-2.5 text-[12.5px] font-semibold text-neutral-600 hover:border-neutral-300"
          >
            Ya tenía cuenta, átala
          </button>
        )}
        {cliente?.usuario_id && alReenviar && (
          <>
            <button
              type="button"
              onClick={reenviar}
              disabled={envio === 'enviando'}
              className={`rounded-lg border px-4 py-2.5 text-[12.5px] font-semibold transition-colors ${
                envio === 'hecho'
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                  : envio === 'fallo'
                    ? 'border-[#e4b5ad] bg-[#fdf3f1] text-[#8c2b1f]'
                    : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300'
              } disabled:opacity-60`}
            >
              {envio === 'enviando'
                ? 'Enviando…'
                : envio === 'hecho'
                  ? `✓ Enviada a ${cliente.email}`
                  : envio === 'fallo'
                    ? 'No salió, reintentar'
                    : 'Reenviar la llave'}
            </button>
            <span className="text-[12px] text-neutral-400">
              {envio === 'hecho'
                ? 'Dile que mire también el spam'
                : (fallo ?? 'Con acceso desde su cuenta')}
            </span>
          </>
        )}

        <button
          type="button"
          onClick={alCerrar}
          className="ml-auto text-[12.5px] text-neutral-400 hover:text-neutral-700"
        >
          Cerrar
        </button>
        {alBorrar && (
          <button
            type="button"
            onClick={alBorrar}
            className="text-[12.5px] text-neutral-300 hover:text-[#8c2b1f]"
          >
            Borrar
          </button>
        )}
      </div>
    </div>
  )
}

function Etiqueta({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-400">
      {children}
    </span>
  )
}
