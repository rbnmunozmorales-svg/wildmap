import { paleta, tipos, metal, GRACIAS, type PaginaCaptacion } from '../tipos'
import { Regalo } from './Regalo'
import { Pixel } from './Pixel'

/**
 * LA PÁGINA DE GRACIAS.
 *
 * No dice "gracias por registrarte", que es donde mueren la mitad de
 * los registros. Dice que el registro NO está terminado hasta entrar
 * al grupo, y pone el regalo delante como motivo para hacerlo ahora.
 *
 * Una sola acción en toda la pantalla. Cualquier otro enlace aquí es
 * una fuga.
 *
 * Vive aquí y no en la ruta porque la ve dos veces: su gente cuando se
 * registra, y su dueño en la vista previa antes de publicar. Una sola
 * pantalla, un solo sitio donde tocarla.
 */
export function PaginaGracias({ p }: { p: PaginaCaptacion }) {
  const c = paleta(p.colores)
  const f = tipos(p.fuentes)

  // Lo que no ha escrito él sale con el texto de fábrica. Nunca hay un
  // hueco en blanco delante de quien acaba de dejar su correo.
  const titulo = p.gracias_titulo?.trim() || GRACIAS.titulo
  const texto = p.gracias_texto?.trim() || GRACIAS.texto
  const nota = p.gracias_nota?.trim() || GRACIAS.nota
  const boton = p.gracias_boton?.trim() || GRACIAS.boton

  return (
    <>
      <Pixel id={p.pixel_meta} evento="Lead" />
      <div
        /* `100svh` y no `100vh`: en el móvil, `vh` cuenta la ventana
            SIN la barra del navegador, así que una pantalla que cabe
            justa en `vh` se sale por debajo en cuanto la barra existe.
            `svh` mide la ventana pequeña, la que de verdad se ve. */
        className="flex min-h-[100svh] flex-col items-center justify-center px-5 py-[clamp(16px,3svh,48px)] sm:px-6"
        style={{
          background: c.fondo,
          color: c.tinta,
          fontFamily: `"${f.cuerpo}", -apple-system, sans-serif`,
        }}
      >
        <link
          rel="stylesheet"
          href={`https://fonts.googleapis.com/css2?family=${encodeURIComponent(f.titulos)}:wght@500;600;700&family=${encodeURIComponent(f.cuerpo)}:wght@400;700;900&display=swap`}
        />

        {p.logo_pagina && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={p.logo_pagina}
            alt=""
            className="mb-4 w-auto object-contain"
            style={{ height: `${Math.min(p.logo_alto ?? 40, 40)}px` }}
          />
        )}

        <p
          className="bg-clip-text text-[11px] font-bold uppercase tracking-[0.26em] text-transparent sm:text-[13px] sm:tracking-[0.34em]"
          style={{
            backgroundImage: `linear-gradient(100deg, ${c.principal} 0%, ${c.acento} 30%, #F6E3AE 50%, ${c.acento} 70%, ${c.principal} 100%)`,
          }}
        >
          {p.evento}
        </p>

        <div
          className="mt-[clamp(14px,2.4svh,28px)] w-full max-w-[560px] rounded-3xl px-6 py-[clamp(22px,4svh,44px)] text-center sm:px-12"
          style={{ background: '#FFFFFF', border: `1px solid ${c.principal}14` }}
        >
          <span
            className="inline-block rounded-full px-4 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.18em]"
            style={{ background: `${c.principal}0F`, color: c.principal }}
          >
            Paso 2 de 2 · casi listo
          </span>

          <Regalo />

          <p
            className="mt-6 text-[11px] font-bold uppercase tracking-[0.2em] sm:mt-7 sm:text-[12px] sm:tracking-[0.24em]"
            style={{ color: c.acento }}
          >
            ¡Enhorabuena!
          </p>

          <h1
            className="mt-2.5 text-[clamp(21px,5.4vw,34px)] font-bold uppercase leading-[1.16] tracking-[-0.015em]"
            style={{ fontFamily: `"${f.titulos}", Georgia, serif` }}
          >
            {titulo}
          </h1>

          <p className="mx-auto mt-3.5 max-w-[42ch] text-[13.5px] leading-[1.6] opacity-70 sm:text-[15px] sm:leading-[1.7]">
            {texto}
          </p>

          {p.whatsapp ? (
            <a
              href={p.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-block w-full rounded-2xl px-6 py-4 text-[13px] font-bold uppercase leading-[1.3] tracking-[0.05em] text-white transition-transform hover:scale-[1.01] sm:mt-7 sm:px-8 sm:py-[18px] sm:text-[14.5px]"
              style={{
                ...metal(c.principal),
                boxShadow: `0 12px 30px -14px ${c.principal}`,
              }}
            >
              {boton}
            </a>
          ) : (
            <p className="mt-6 text-[13px] opacity-50">
              El enlace del grupo todavía no está puesto.
            </p>
          )}

          {/* Lo último que lee antes de pulsar: qué va a encontrar al
              otro lado. Manda a la descripción del grupo, que es donde
              está el primer bonus, así entra con algo que abrir y no
              solo con una espera. Cada cliente puede reescribirlo. */}
          <p
            className="mx-auto mt-5 max-w-[44ch] rounded-xl px-4 py-3.5 text-left text-[12.5px] leading-[1.55] opacity-70 sm:px-5 sm:py-4 sm:text-[13px] sm:leading-[1.6]"
            style={{ background: `${c.principal}08` }}
          >
            {nota}
          </p>
        </div>
      </div>
    </>
  )
}
