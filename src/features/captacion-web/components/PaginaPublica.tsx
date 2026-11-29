import {
  paleta,
  tipos,
  tamanoTitular,
  metal,
  type PaginaCaptacion,
} from '@/features/captacion-web/tipos'
import { Formulario } from '@/features/captacion-web/components/Formulario'
import { CuentaAtras } from '@/features/captacion-web/components/CuentaAtras'
import { Pixel } from '@/features/captacion-web/components/Pixel'

const LARGA = new Intl.DateTimeFormat('es-ES', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

/**
 * LA PÁGINA DE CAPTACIÓN DE UN SALVAJE.
 *
 * No la construye él: se dibuja sola con lo que ya tiene dentro. El
 * nombre y la promesa del evento, sus tres claves, sus colores y su
 * tipografía. Lo único suyo que hay que subir es una foto.
 *
 * Cuatro bloques y ninguno más. Una página de captación larga no
 * convierte mejor, convierte peor: cada scroll es una oportunidad de
 * cerrar la pestaña.
 *
 * Vive aquí y no en la ruta pública porque se pinta en dos sitios: la
 * página de verdad y la vista previa que ve su dueño antes de
 * publicarla. Una sola página, dos puertas.
 */
export function PaginaPublica({ p, slug }: { p: PaginaCaptacion; slug: string }) {
  const c = paleta(p.colores)
  const f = tipos(p.fuentes)
  const claves = [p.clave_1, p.clave_2, p.clave_3].filter(Boolean)
  const fechaLarga = p.fecha ? LARGA.format(new Date(p.fecha)) : null

  const boton = (
    <a
      href="#registro"
      className="inline-block rounded-xl px-9 py-4 text-[14.5px] font-bold uppercase tracking-[0.06em] text-white transition-transform hover:scale-[1.02]"
      style={metal(c.principal)}
    >
      Quiero acceder gratis
    </a>
  )

  return (
    <div
      style={{
        background: c.fondo,
        color: c.tinta,
        fontFamily: `"${f.cuerpo}", -apple-system, sans-serif`,
      }}
    >
      <Pixel id={p.pixel_meta} evento="PageView" />

      <link
        rel="stylesheet"
        href={`https://fonts.googleapis.com/css2?family=${encodeURIComponent(f.titulos)}:wght@500;600;700&family=${encodeURIComponent(f.cuerpo)}:wght@400;700;900&display=swap`}
      />

      {/* ── 1 · LA PROMESA Y EL FORMULARIO ── */}
      <section className="mx-auto max-w-[1020px] px-6 pb-16 pt-16 text-center sm:pt-20">
        {/* SU LOGO ARRIBA DEL TODO, Y DEBAJO EL NOMBRE DEL EVENTO.
            El logo es de su marca; el nombre es de este evento, que no
            es lo mismo. Antes el logo sustituía al nombre y quien
            llegaba veía de quién era la página pero no a qué venía.

            El nombre es lo único metalizado de la página: si todo
            brilla, no brilla nada. */}
        {p.logo_pagina && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={p.logo_pagina}
            alt=""
            className="mx-auto mb-5 w-auto object-contain"
            style={{ height: `${p.logo_alto ?? 44}px` }}
          />
        )}
        <p
          className="bg-clip-text text-[13px] font-bold uppercase tracking-[0.34em] text-transparent"
          style={{
            backgroundImage: `linear-gradient(100deg, ${c.principal} 0%, ${c.acento} 30%, #F6E3AE 50%, ${c.acento} 70%, ${c.principal} 100%)`,
          }}
        >
          {p.evento}
        </p>

        {/* EL TITULAR, ANCHO EN ORDENADOR Y ESTRECHO EN MÓVIL.
            En pantalla grande se le da todo el ancho para que la
            promesa entre en dos líneas. En el móvil se estrecha y baja
            de cuerpo, y ahí sí parte en las que hagan falta.

            `text-balance` reparte las palabras entre las líneas: sin
            él la segunda línea se queda con una palabra suelta y el
            titular parece roto. */}
        <h1
          className="mx-auto mt-7 max-w-[19ch] text-balance font-bold uppercase leading-[1.08] tracking-[-0.02em] sm:max-w-[26ch] sm:leading-[1.04]"
          style={{
            fontFamily: `"${f.titulos}", Georgia, serif`,
            fontSize: tamanoTitular(p.titulo_tamano),
          }}
        >
          {p.promesa}
        </h1>

        {p.objecion && (
          <p className="mx-auto mt-6 max-w-[34ch] text-balance text-[15.5px] leading-[1.6] opacity-70 sm:max-w-[76ch] sm:text-[17.5px] sm:leading-[1.5]">
            {p.objecion}
          </p>
        )}

        <div className="mt-11">
          <Formulario
            slug={slug}
            acento={c.acento}
            principal={c.principal}
            fecha={fechaLarga}
            hora={p.hora}
          />
        </div>
      </section>

      {/* ── 2 · LA CUENTA ATRÁS ── */}
      {p.fecha && (
        <section className="px-6 pb-20">
          <CuentaAtras
            fecha={p.fecha}
            hora={p.hora}
            principal={c.principal}
            acento={c.acento}
          />
        </section>
      )}

      {/* ── 3 · QUÉ APRENDERÁS ── */}
      {claves.length > 0 && (
        <section
          className="px-6 py-20"
          style={{ background: `${c.principal}08` }}
        >
          <h2
            className="text-center text-[clamp(26px,4vw,38px)] font-bold uppercase tracking-[-0.01em]"
            style={{ fontFamily: `"${f.titulos}", Georgia, serif` }}
          >
            Qué aprenderás
          </h2>

          <div className="mx-auto mt-12 grid max-w-[980px] gap-6 md:grid-cols-3">
            {claves.map((clave, i) => {
              const img = [p.clave_1_img, p.clave_2_img, p.clave_3_img][i]
              return (
                <article
                  key={clave}
                  className="overflow-hidden rounded-2xl bg-white text-center shadow-sm"
                  style={{ border: `1px solid ${c.principal}14` }}
                >
                  {/* Su imagen, si la ha puesto. Va arriba y a sangre:
                      una foto con márgenes dentro de una tarjeta parece
                      un adorno, a sangre parece parte de la pieza. */}
                  {img && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={img}
                      alt=""
                      className="h-[168px] w-full object-cover"
                    />
                  )}
                  <div className="p-8">
                    <span
                      className="mx-auto flex h-9 w-9 items-center justify-center rounded-full text-[13px] font-bold text-white"
                      style={{
                        backgroundImage: `linear-gradient(120deg, ${c.principal}, ${c.acento})`,
                      }}
                    >
                      {i + 1}
                    </span>
                    <p className="mt-5 text-[16.5px] font-bold leading-[1.4]">{clave}</p>
                  </div>
                </article>
              )
            })}
          </div>

          <div className="mt-12 text-center">{boton}</div>
        </section>
      )}

      {/* ── 4 · QUIÉN IMPARTE EL EVENTO ──
          Su nombre en el título, su historia al lado de su cara. Antes
          decía "quién imparte este taller" y debajo una foto sin
          nombre: quien llegaba veía a alguien, no sabía a quién.

          En ordenador van en dos columnas, la foto a la derecha, porque
          el ojo lee el texto y termina en la cara. En móvil la foto va
          primera, que es donde una cara hace más falta. */}
      {(p.historia || p.foto_url) && (
        <section className="mx-auto max-w-[900px] px-6 py-20">
          <h2
            className="text-center text-[13px] font-bold uppercase tracking-[0.28em]"
            style={{ color: c.acento }}
          >
            Evento impartido por
          </h2>

          {p.autor && (
            <p
              className="mt-3 text-center text-[clamp(24px,4.6vw,34px)] font-bold uppercase leading-[1.15] tracking-[-0.015em]"
              style={{ fontFamily: `"${f.titulos}", Georgia, serif` }}
            >
              {p.autor}
            </p>
          )}

          <div className="mt-10 flex flex-col items-center gap-9 sm:flex-row sm:items-center sm:gap-12">
            {p.foto_url && (
              /* LOS BORDES, FUNDIDOS EN EL FONDO.
                 Se hace con una máscara y no retocando la foto: una foto
                 recortada con un fondo pintado deja de encajar el día que
                 el cliente cambia los colores de su marca. Así el borde
                 se deshace hacia lo que haya detrás, sea lo que sea, y la
                 foto original no se toca. */
              <div className="order-1 h-[210px] w-[210px] shrink-0 sm:order-2 sm:h-[240px] sm:w-[240px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={p.foto_url}
                  alt={p.autor ?? ''}
                  className="h-full w-full object-cover"
                  style={{
                    maskImage:
                      'radial-gradient(circle at 50% 46%, #000 40%, rgba(0,0,0,0.86) 58%, rgba(0,0,0,0.35) 74%, transparent 86%)',
                    WebkitMaskImage:
                      'radial-gradient(circle at 50% 46%, #000 40%, rgba(0,0,0,0.86) 58%, rgba(0,0,0,0.35) 74%, transparent 86%)',
                  }}
                />
              </div>
            )}

            {p.historia && (
              /* CADA PÁRRAFO, SU PÁRRAFO.
                 Antes toda la historia caía en un solo bloque: quien la
                 escribía en cuatro párrafos con sus silencios la veía
                 publicada como un ladrillo de once líneas seguidas. Los
                 saltos que escribe se respetan, y dos saltos seguidos
                 cuentan como uno: nadie tiene que medir cuántas veces
                 pulsó Enter. */
              <div className="order-2 max-w-[54ch] space-y-4 text-center text-[16.5px] leading-[1.8] opacity-80 sm:order-1 sm:text-left">
                {p.historia
                  .split(/\n{2,}|\n/)
                  .map((linea) => linea.trim())
                  .filter(Boolean)
                  .map((linea, i) => (
                    <p key={i}>{linea}</p>
                  ))}
              </div>
            )}
          </div>

          <div className="mt-12 text-center">{boton}</div>
        </section>
      )}

      <footer
        className="px-6 py-10 text-center text-[11.5px] opacity-40"
        style={{ borderTop: `1px solid ${c.principal}14` }}
      >
        {p.evento}
      </footer>
    </div>
  )
}
