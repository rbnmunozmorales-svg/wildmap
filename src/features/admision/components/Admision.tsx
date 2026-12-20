'use client'

import { useState, useTransition } from 'react'
import { admitir, reenviarLlave } from '../acciones'
import { PROGRAMA_POR_DEFECTO, type Programa } from '@/features/intensivo/programa'
import type { Salvaje } from '../servicio'

const FECHA = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' })

/**
 * ADMISIÓN.
 *
 * Dos campos y un botón. Es la pantalla que sustituye al registro
 * abierto: nadie entra en 11.10K por su cuenta, entra porque Rubén le
 * abre la puerta.
 */
export function Admision({
  salvajes,
  progreso,
}: {
  salvajes: Salvaje[]
  progreso: Record<string, number>
}) {
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [programa, setPrograma] = useState<Programa>(PROGRAMA_POR_DEFECTO)
  const [aviso, setAviso] = useState<{ tipo: 'bien' | 'mal'; texto: string } | null>(null)
  const [trabajando, empezar] = useTransition()

  const enviar = () =>
    empezar(async () => {
      setAviso(null)
      const r = await admitir(nombre, email, programa)
      if (r.ok) {
        setAviso({ tipo: 'bien', texto: `${nombre.split(' ')[0]} ya tiene su llave en el correo` })
        setNombre('')
        setEmail('')
      } else {
        setAviso({ tipo: 'mal', texto: r.error ?? 'No se pudo' })
      }
    })

  const reenviar = (s: Salvaje) =>
    empezar(async () => {
      setAviso(null)
      const r = await reenviarLlave(s.nombre, s.email)
      setAviso(
        r.ok
          ? { tipo: 'bien', texto: `Llave reenviada a ${s.email}` }
          : { tipo: 'mal', texto: r.error ?? 'No se pudo' },
      )
    })

  return (
    <div className="mx-auto max-w-[820px] px-5 py-6 sm:px-10 sm:py-10">
      <header className="mb-8">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          Solo tú ves esto
        </p>
        <h1 className="mt-2.5 text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-neutral-900">
          Admisión
        </h1>
        <p className="mt-2.5 max-w-lg text-[14px] leading-[1.7] text-neutral-500">
          Escribes su nombre y su correo, y le llega su llave. En lo caro no te
          registras, te dan de alta.
        </p>
      </header>

      <section className="rounded-2xl border border-neutral-200 bg-cream p-7">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-[12.5px] font-bold text-neutral-900">Nombre</span>
            <input
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Como quiere que le llames"
              className="mt-2 w-full rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[14px] text-neutral-900 outline-none transition-colors focus:border-salvaje focus:bg-cream"
            />
          </label>
          <label className="block">
            <span className="text-[12.5px] font-bold text-neutral-900">Correo</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="el que usa de verdad"
              className="mt-2 w-full rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[14px] text-neutral-900 outline-none transition-colors focus:border-salvaje focus:bg-cream"
            />
          </label>
          {/* A qué programa entra: decide qué ve dentro y qué correo le llega. */}
          <label className="block sm:col-span-2">
            <span className="text-[12.5px] font-bold text-neutral-900">Programa</span>
            <select
              value={programa}
              onChange={(e) => setPrograma(e.target.value as Programa)}
              className="mt-2 w-full rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[14px] text-neutral-900 outline-none transition-colors focus:border-salvaje focus:bg-cream sm:w-[260px]"
            >
              <option value="11.10k">11.10K</option>
              <option value="intensivo">Intensivo Salvaje</option>
            </select>
          </label>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={enviar}
            disabled={trabajando || !nombre.trim() || !email.trim()}
            className="bg-salvaje-deep rounded-lg px-6 py-3 text-[13px] font-bold text-white disabled:opacity-45"
          >
            {trabajando ? 'Abriendo la puerta…' : 'Admitir y mandar su llave'}
          </button>
          {aviso && (
            <span
              className={`text-[12.5px] font-semibold ${
                aviso.tipo === 'bien' ? 'text-salvaje' : 'text-status-red'
              }`}
            >
              {aviso.texto}
            </span>
          )}
        </div>
      </section>

      <section className="mt-8">
        <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-500">
          Dentro · {salvajes.length}
        </p>
        <div className="overflow-hidden rounded-xl border border-neutral-200 bg-cream">
          {salvajes.map((s) => {
            const entrado = Boolean(s.ultimaEntrada)
            return (
              <div
                key={s.id}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-neutral-200/70 px-5 py-3.5 last:border-0"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-bold text-neutral-900">
                    {s.nombre || s.email.split('@')[0]}
                  </p>
                  <p className="truncate text-[11.5px] text-neutral-500">{s.email}</p>
                </div>

                <span
                  className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] ${
                    entrado
                      ? 'bg-nivel-marca-faint text-nivel-marca-deep'
                      : 'bg-off-white text-neutral-400'
                  }`}
                >
                  {entrado ? `${progreso[s.id] ?? 0} de 11` : 'Sin entrar'}
                </span>

                <span className="w-[86px] text-right text-[11.5px] tabular-nums text-neutral-400">
                  {FECHA.format(new Date(s.admitido))}
                </span>

                <button
                  type="button"
                  onClick={() => reenviar(s)}
                  disabled={trabajando}
                  className="rounded-md border border-neutral-200 bg-off-white px-3 py-1.5 text-[11px] font-semibold text-neutral-600 transition-colors hover:border-neutral-300 hover:text-neutral-900 disabled:opacity-40"
                >
                  Reenviar llave
                </button>
              </div>
            )
          })}
          {salvajes.length === 0 && (
            <p className="px-5 py-8 text-center text-[13px] text-neutral-500">
              Todavía no has admitido a nadie.
            </p>
          )}
        </div>
      </section>
    </div>
  )
}
