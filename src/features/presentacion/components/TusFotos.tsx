'use client'

import { useState, useTransition } from 'react'
import { quitarFoto, subirFoto, type Encuadre } from '../fotos'

/**
 * TRES FOTOS TUYAS, Y AQUÍ.
 *
 * Van en el bloque del evento, justo antes de crear la presentación, y
 * no en la página de captación: el evento se monta en el bloque 5 y la
 * web en el 7. Para cuando llegase a la web, las diapositivas ya
 * estarían hechas sin su cara.
 */
const ENCUADRES: { id: Encuadre; titulo: string; ayuda: string; para: string }[] = [
  {
    id: 'cerca',
    titulo: 'De cerca',
    ayuda: 'De los hombros para arriba, mirando a cámara.',
    para: 'Para los primeros planos de tu historia',
  },
  {
    id: 'medio',
    titulo: 'Medio cuerpo',
    ayuda: 'De cintura para arriba, en un sitio con luz.',
    para: 'Para las seis láminas de tu historia',
  },
  {
    id: 'entera',
    titulo: 'Cuerpo entero',
    ayuda: 'De pie, entera, con algo de espacio alrededor.',
    para: 'Para las láminas de escenario y de cierre',
  },
]

export function TusFotos({ iniciales }: { iniciales: Record<Encuadre, string | null> }) {
  const [fotos, setFotos] = useState(iniciales)
  const [error, setError] = useState<string | null>(null)
  const [subiendo, setSubiendo] = useState<Encuadre | null>(null)
  const [, empezar] = useTransition()

  const subir = (id: Encuadre, file: File) => {
    setError(null)
    setSubiendo(id)
    const fd = new FormData()
    fd.append('foto', file)
    fd.append('encuadre', id)
    empezar(async () => {
      const r = await subirFoto(fd)
      setSubiendo(null)
      if (r.error) return setError(r.error)
      setFotos((f) => ({ ...f, [id]: r.url ?? null }))
    })
  }

  const puestas = Object.values(fotos).filter(Boolean).length

  return (
    <section className="mb-6 rounded-2xl border border-neutral-200 bg-cream p-7">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-400">
          Antes de crear las diapositivas
        </p>
        <span className="text-[12px] font-semibold text-neutral-500">
          {puestas} de 3
        </span>
      </div>
      <h2 className="mt-2 text-[19px] font-bold tracking-[-0.015em] text-neutral-900">
        Sube 3 fotos tuyas
      </h2>
      <p className="mt-2 max-w-2xl text-[13px] leading-[1.7] text-neutral-500">
        Que se te vea bien y <strong className="text-neutral-800">salgas tú solo</strong>,
        sin nadie más en la foto. De aquí salen las seis láminas de tu historia,
        las que se proyectan mientras la cuentas. Sin ellas, en tu presentación
        sale un desconocido.
      </p>

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        {ENCUADRES.map((e) => (
          <div key={e.id}>
            <label className="group block cursor-pointer">
              <span
                className="relative flex aspect-[3/4] w-full items-center justify-center overflow-hidden rounded-xl border border-dashed border-neutral-300 bg-white transition-colors group-hover:border-salvaje"
              >
                {fotos[e.id] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={fotos[e.id]!} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span className="px-3 text-center text-[12px] leading-[1.5] text-neutral-400">
                    {subiendo === e.id ? 'Subiendo…' : 'Toca para subir'}
                  </span>
                )}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(ev) => {
                  const f = ev.target.files?.[0]
                  if (f) subir(e.id, f)
                }}
              />
            </label>
            <p className="mt-2 text-[13px] font-bold text-neutral-900">{e.titulo}</p>
            <p className="text-[12px] leading-[1.5] text-neutral-500">{e.ayuda}</p>
            <p className="mt-1 text-[11.5px] leading-[1.5] text-neutral-400">{e.para}</p>
            {fotos[e.id] && (
              <button
                type="button"
                onClick={() =>
                  empezar(async () => {
                    await quitarFoto(e.id)
                    setFotos((f) => ({ ...f, [e.id]: null }))
                  })
                }
                className="mt-1.5 text-[11.5px] font-semibold text-neutral-400 underline hover:text-neutral-700"
              >
                Quitarla
              </button>
            )}
          </div>
        ))}
      </div>

      {error && <p className="mt-3 text-[12px] text-status-red">{error}</p>}
    </section>
  )
}
