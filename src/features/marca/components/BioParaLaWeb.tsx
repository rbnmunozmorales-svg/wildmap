'use client'

import { useState, useTransition } from 'react'
import { generarBio, usarBioEnLaWeb } from '../bio'

/**
 * TU BIO PARA LA WEB, al final de Tu historia.
 *
 * Un párrafo escrito con los seis pasos que acaba de rellenar. No es un
 * resumen: es lo que sostiene su autoridad en los quince segundos que
 * alguien tarda en decidir si deja su correo.
 *
 * Nunca pisa lo que ya tenía escrito sin avisar. Sobrescribir en
 * silencio el texto que alguien escribió a mano es la forma más rápida
 * de que deje de fiarse de un botón.
 */
export function BioParaLaWeb({ yaTiene }: { yaTiene: string }) {
  const [texto, setTexto] = useState('')
  const [estado, setEstado] = useState<string | null>(null)
  const [puesta, setPuesta] = useState(false)
  const [escribiendo, empezar] = useTransition()
  const [guardando, guardar] = useTransition()

  const escribir = () =>
    empezar(async () => {
      setEstado(null)
      setPuesta(false)
      const r = await generarBio()
      if (!r.ok) return setEstado(r.error ?? 'No se pudo escribir')
      setTexto(r.texto ?? '')
    })

  const usar = () =>
    guardar(async () => {
      const r = await usarBioEnLaWeb(texto)
      if (!r.ok) return setEstado(r.error ?? 'No se pudo guardar')
      setPuesta(true)
      setEstado(null)
    })

  const palabras = texto.trim() ? texto.trim().split(/\s+/).length : 0

  return (
    <section className="mt-8 rounded-2xl border border-salvaje-pale bg-cream px-6 py-6">
      <p className="text-[13px] font-bold text-neutral-900">Tu bio para la web</p>
      <p className="mt-1.5 max-w-[62ch] text-[12.5px] leading-[1.65] text-neutral-500">
        Un párrafo escrito con tu historia, para el final de tu página de
        captación. No es un resumen de los seis pasos: es lo que da autoridad en
        los quince segundos que alguien tarda en decidir si deja su correo.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={escribir}
          disabled={escribiendo}
          className="bg-metal-verde rounded-lg px-5 py-2.5 text-[12.5px] font-bold text-white disabled:opacity-60"
        >
          {escribiendo ? 'Escribiendo…' : texto ? 'Escribir otra' : 'Escribir mi bio'}
        </button>
        {estado && <span className="text-[12px] text-status-red">{estado}</span>}
      </div>

      {texto && (
        <>
          <textarea
            rows={6}
            value={texto}
            onChange={(e) => {
              setTexto(e.target.value)
              setPuesta(false)
            }}
            className="mt-4 w-full resize-y rounded-lg border border-neutral-200 bg-off-white px-4 py-3 text-[14px] leading-[1.8] text-neutral-900 outline-none focus:border-salvaje focus:bg-white"
          />
          <p className="mt-1.5 text-[11.5px] text-neutral-400">
            {palabras} palabras. Retócala antes de ponerla, es tuya.
          </p>

          {/* El aviso solo cuando de verdad hay algo que pisar. */}
          {yaTiene && !puesta && (
            <p className="mt-3 rounded-lg bg-white px-4 py-3 text-[12px] leading-[1.6] text-neutral-500">
              Ya tienes una historia escrita en tu página. Si la pones, la
              sustituye.
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={usar}
              disabled={guardando || puesta}
              className="bg-metal-oro rounded-lg px-5 py-2.5 text-[12.5px] font-bold disabled:opacity-60"
            >
              {puesta ? 'Puesta en tu página' : guardando ? 'Guardando…' : 'Usar esta en mi página'}
            </button>
            {puesta && (
              <a
                href="/vista-previa"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[12.5px] font-semibold text-salvaje hover:text-salvaje-deep"
              >
                Verla en tu página ↗
              </a>
            )}
          </div>
        </>
      )}
    </section>
  )
}
