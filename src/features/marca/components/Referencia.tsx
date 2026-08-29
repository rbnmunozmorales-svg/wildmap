import type { Brandbook } from '../esquema'

/**
 * El resto del brand book: lo que no se elige, se ejecuta.
 *
 * Pilares, bio, posts fijados, destacadas, tipografía y foto. Va
 * debajo de las decisiones a propósito: primero se decide quién eres,
 * después se ejecuta cómo apareces.
 */
export function Referencia({ b }: { b: Brandbook }) {
  return (
    <div className="space-y-5">
      <Bloque titulo="Tus 3 pilares" apoyo={b.pilaresMarca.principio}>
        <div className="grid gap-4 sm:grid-cols-3">
          {b.pilaresMarca.pilares.map((p) => (
            <div key={p.nombre} className="rounded-xl border border-neutral-200 bg-off-white p-5">
              <h3 className="text-[14px] font-bold text-neutral-900">{p.nombre}</h3>
              <p className="mt-1.5 text-[12px] leading-[1.6] text-neutral-500">
                {p.descripcion}
              </p>
              <ul className="mt-4 space-y-1.5">
                {p.temas.map((t) => (
                  <li key={t} className="text-[12.5px] leading-[1.5] text-neutral-700">
                    · {t}
                  </li>
                ))}
              </ul>
              <p className="mt-4 border-t border-neutral-200 pt-3 text-[11.5px] leading-[1.5] text-neutral-500">
                {p.porQueTeReconocen}
              </p>
            </div>
          ))}
        </div>
      </Bloque>

      <Bloque titulo="Tu bio" apoyo="Cuatro líneas, listas para pegar">
        <div className="rounded-xl border border-neutral-200 bg-off-white p-5">
          {[b.bio.linea1, b.bio.linea2, b.bio.linea3, b.bio.linea4].map((l) => (
            <p key={l} className="text-[13.5px] leading-[1.7] text-neutral-900">
              {l}
            </p>
          ))}
        </div>
        <p className="mt-3 text-[12px] text-neutral-500">
          En el enlace: {b.bio.linkBio}
        </p>
      </Bloque>

      <Bloque titulo="Tus 3 posts fijados" apoyo="Tu portada de venta">
        <div className="space-y-4">
          {b.postsFijados.map((p) => (
            <div key={p.tipo} className="rounded-xl border border-neutral-200 bg-off-white p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-400">
                {p.tipo}
              </p>
              <p className="mt-2.5 text-[14px] font-bold leading-[1.4] text-neutral-900">
                {p.hook}
              </p>
              <p className="mt-1.5 text-[11.5px] text-neutral-500">{p.objetivo}</p>
              <ul className="mt-4 space-y-1.5">
                {p.estructura.map((x) => (
                  <li key={x} className="text-[12.5px] leading-[1.5] text-neutral-700">
                    · {x}
                  </li>
                ))}
              </ul>
              <p className="mt-4 border-t border-neutral-200 pt-3 text-[12.5px] leading-[1.6] text-neutral-700">
                {p.cierre}
              </p>
            </div>
          ))}
        </div>
      </Bloque>

      <Bloque titulo="Tus 6 destacadas" apoyo="Una por cada nivel de relación">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {b.destacadas.map((d) => (
            <div key={d.nombre} className="rounded-xl border border-neutral-200 bg-off-white p-4">
              <div className="flex items-center gap-2.5">
                <span className="text-[18px] leading-none">{d.emoji}</span>
                <span className="text-[12.5px] font-bold uppercase tracking-[0.1em] text-neutral-900">
                  {d.nombre}
                </span>
              </div>
              <p className="mt-2.5 text-[11.5px] leading-[1.5] text-neutral-500">
                {d.concepto}
              </p>
              <p className="mt-2 text-[12.5px] leading-[1.55] text-neutral-700">
                {d.contenido}
              </p>
            </div>
          ))}
        </div>
      </Bloque>

      <Bloque titulo="Tu tipografía" apoyo="Fuentes reales de Google Fonts">
        <div className="grid gap-4 sm:grid-cols-3">
          {(
            [
              ['Titulares', b.tipografia.display],
              ['Cuerpo', b.tipografia.cuerpo],
              ['Firma', b.tipografia.firma],
            ] as const
          ).map(([papel, f]) => (
            <div key={papel} className="rounded-xl border border-neutral-200 bg-off-white p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-400">
                {papel}
              </p>
              <p className="mt-2 text-[16px] font-bold text-neutral-900">{f.nombre}</p>
              <p className="mt-1.5 text-[11.5px] leading-[1.55] text-neutral-500">
                {f.razon}
              </p>
            </div>
          ))}
        </div>
      </Bloque>

      <Bloque titulo="Tu foto de perfil" apoyo={b.fotoPerfil.tipClave}>
        <dl className="grid gap-4 sm:grid-cols-2">
          {(
            [
              ['Tipo', b.fotoPerfil.tipo],
              ['Fondo', b.fotoPerfil.fondo],
              ['Actitud', b.fotoPerfil.actitud],
              ['Luz', b.fotoPerfil.iluminacion],
              ['Encuadre', b.fotoPerfil.encuadre],
            ] as const
          ).map(([k, v]) => (
            <div key={k}>
              <dt className="text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-400">
                {k}
              </dt>
              <dd className="mt-1 text-[12.5px] leading-[1.6] text-neutral-700">{v}</dd>
            </div>
          ))}
        </dl>
      </Bloque>
    </div>
  )
}

function Bloque({
  titulo,
  apoyo,
  children,
}: {
  titulo: string
  apoyo: string
  children: React.ReactNode
}) {
  return (
    <section className="rounded-2xl border border-neutral-200 bg-cream px-8 py-7">
      <h2 className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
        {titulo}
      </h2>
      <p className="mt-2 max-w-2xl text-[12.5px] leading-[1.6] text-neutral-500">
        {apoyo}
      </p>
      <div className="mt-6">{children}</div>
    </section>
  )
}
