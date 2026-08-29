'use client'

import { useState, useTransition } from 'react'
import { guardarResultado } from '../actions'
import type { DatosResultado } from '../tipos'

const CAMPOS_CRUDOS: Array<{
  clave: keyof DatosResultado
  etiqueta: string
  ayuda: string
  unidad?: string
}> = [
  { clave: 'inversion_ads', etiqueta: 'Inversión en publicidad', ayuda: 'Lo que gastaste en anuncios', unidad: '€' },
  { clave: 'leads', etiqueta: 'Registros', ayuda: 'Personas que se apuntaron al evento' },
  { clave: 'asistentes', etiqueta: 'Asistentes', ayuda: 'Personas que aparecieron el día 1' },
  { clave: 'llamadas', etiqueta: 'Llamadas', ayuda: 'Sesiones de venta que llegaste a hacer' },
  { clave: 'ventas', etiqueta: 'Ventas', ayuda: 'Clientes que dijeron que sí' },
  { clave: 'facturacion', etiqueta: 'Facturación', ayuda: 'Lo que cobraste de verdad', unidad: '€' },
]

const CAMPOS_OBJETIVO: Array<{ clave: keyof DatosResultado; etiqueta: string; unidad?: string }> = [
  { clave: 'objetivo_ventas', etiqueta: 'Ventas que buscabas' },
  { clave: 'objetivo_facturacion', etiqueta: 'Facturación que buscabas', unidad: '€' },
]

/**
 * Donde el alumno mete los números de su lanzamiento.
 *
 * Un campo vacío se guarda como "no lo sabemos", nunca como cero. Un
 * cero es un dato: diría que no vendiste nada cuando lo que pasa es
 * que todavía no lo has contado, y ese error contamina el panel.
 */
export function FormularioResultado({
  launchId,
  inicial,
}: {
  launchId: string
  inicial: DatosResultado
}) {
  const [datos, setDatos] = useState(inicial)
  const [pendiente, empezar] = useTransition()
  const [aviso, setAviso] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null)

  const cambiar = (clave: keyof DatosResultado, v: string) => {
    setDatos((d) => ({ ...d, [clave]: v }))
    setAviso(null)
  }

  const enviar = () =>
    empezar(async () => {
      const r = await guardarResultado(launchId, datos)
      setAviso(
        r.ok
          ? { tipo: 'ok', texto: 'Guardado. Ya sale en tu panel.' }
          : { tipo: 'error', texto: r.error ?? 'No se ha podido guardar' },
      )
    })

  const campo = (
    clave: keyof DatosResultado,
    etiqueta: string,
    ayuda?: string,
    unidad?: string,
  ) => (
    <label key={clave} className="block">
      <span className="text-[12.5px] font-semibold text-neutral-900">{etiqueta}</span>
      {ayuda && <span className="mt-0.5 block text-[11px] text-neutral-500">{ayuda}</span>}
      <div className="relative mt-2">
        <input
          type="text"
          inputMode="decimal"
          value={datos[clave]}
          onChange={(e) => cambiar(clave, e.target.value)}
          placeholder="—"
          className={`w-full rounded-lg border border-neutral-200 bg-off-white py-2.5 pl-3.5 text-[14px] text-neutral-900 outline-none transition-colors placeholder:text-neutral-300 focus:border-salvaje focus:bg-cream ${
            unidad ? 'pr-8' : 'pr-3.5'
          }`}
        />
        {unidad && (
          <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-[13px] text-neutral-400">
            {unidad}
          </span>
        )}
      </div>
    </label>
  )

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-neutral-200 bg-cream px-8 py-7">
        <h2 className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          Los números
        </h2>
        <p className="mt-2 text-[12px] text-neutral-500">
          Lo que no sepas todavía, déjalo vacío. Un hueco se lee como
          &laquo;aún no está contado&raquo;; un cero diría que no pasó nada.
        </p>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {CAMPOS_CRUDOS.map((c) => campo(c.clave, c.etiqueta, c.ayuda, c.unidad))}
        </div>
      </section>

      <section className="rounded-2xl border border-neutral-200 bg-cream px-8 py-7">
        <h2 className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          Lo que buscabas
        </h2>
        <p className="mt-2 text-[12px] text-neutral-500">
          Sirve para comparar lo que pasó con lo que querías que pasara.
        </p>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          {CAMPOS_OBJETIVO.map((c) => campo(c.clave, c.etiqueta, undefined, c.unidad))}
        </div>
      </section>

      <section className="rounded-2xl border border-neutral-200 bg-cream px-8 py-7">
        <h2 className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          El lanzamiento
        </h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <label className="block">
            <span className="text-[12.5px] font-semibold text-neutral-900">Nombre</span>
            <input
              type="text"
              value={datos.nombre}
              onChange={(e) => cambiar('nombre', e.target.value)}
              className="mt-2 w-full rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[14px] text-neutral-900 outline-none transition-colors focus:border-salvaje focus:bg-cream"
            />
          </label>
          <label className="block">
            <span className="text-[12.5px] font-semibold text-neutral-900">Estado</span>
            <select
              value={datos.estado}
              onChange={(e) => cambiar('estado', e.target.value)}
              className="mt-2 w-full rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[14px] text-neutral-900 outline-none transition-colors focus:border-salvaje focus:bg-cream"
            >
              <option value="planificado">Todavía no ha pasado</option>
              <option value="en_curso">En marcha</option>
              <option value="cerrado">Cerrado</option>
            </select>
          </label>
          <label className="block">
            <span className="text-[12.5px] font-semibold text-neutral-900">Día del evento</span>
            <input
              type="date"
              value={datos.fecha_evento}
              onChange={(e) => cambiar('fecha_evento', e.target.value)}
              className="mt-2 w-full rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[14px] text-neutral-900 outline-none transition-colors focus:border-salvaje focus:bg-cream"
            />
          </label>
          <label className="block">
            <span className="text-[12.5px] font-semibold text-neutral-900">
              Día que cerraste el carrito
            </span>
            <input
              type="date"
              value={datos.fecha_cierre}
              onChange={(e) => cambiar('fecha_cierre', e.target.value)}
              className="mt-2 w-full rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[14px] text-neutral-900 outline-none transition-colors focus:border-salvaje focus:bg-cream"
            />
          </label>
        </div>

        <label className="mt-5 block">
          <span className="text-[12.5px] font-semibold text-neutral-900">
            Qué aprendiste
          </span>
          <textarea
            value={datos.notas}
            onChange={(e) => cambiar('notas', e.target.value)}
            rows={3}
            placeholder="Qué funcionó, qué no, y qué cambias en el siguiente"
            className="mt-2 w-full resize-y rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[13.5px] leading-[1.6] text-neutral-900 outline-none transition-colors placeholder:text-neutral-400 focus:border-salvaje focus:bg-cream"
          />
        </label>
      </section>

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={enviar}
          disabled={pendiente}
          className="rounded-lg bg-salvaje-deep px-6 py-3 text-[13.5px] font-bold text-white transition-colors hover:bg-salvaje disabled:opacity-50"
        >
          {pendiente ? 'Guardando…' : 'Guardar mis datos'}
        </button>
        {aviso && (
          <span
            className={`text-[12.5px] ${
              aviso.tipo === 'ok' ? 'text-salvaje' : 'text-status-red'
            }`}
          >
            {aviso.texto}
          </span>
        )}
      </div>
    </div>
  )
}
