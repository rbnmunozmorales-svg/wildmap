'use client'

import { useState, useTransition } from 'react'
import {
  guardarPagina,
  guardarSlug,
  guardarTextos,
  guardarWhatsapp,
  type MiPagina,
  type TextosPagina,
} from '../servicio'
import { subirImagenLamina } from '@/features/presentacion/subirImagen'
import { PASOS_PIXEL, VIDEO_PIXEL, pixelValido, soloCifras } from '../pixel'
import { GRACIAS } from '../tipos'

/**
 * TU PÁGINA DE CAPTACIÓN.
 *
 * Una miniatura de la página de verdad y dos botones. La página no se
 * edita bloque a bloque: se dibuja sola con lo que ya hay dentro, y
 * aquí solo se toca lo que no vive en ningún otro sitio.
 */
export function MiPaginaPanel({
  pagina,
  textos,
  origen,
  whatsapp,
  falta,
}: {
  pagina: MiPagina
  textos: TextosPagina
  origen: string
  whatsapp: string
  /** Lo que le impide publicar. Vacío quiere decir que puede. */
  falta: string[]
}) {
  const [p, setP] = useState(pagina)
  const [t, setT] = useState(textos)
  // Sube cada vez que se guarda algo, para que la miniatura se
  // vuelva a pintar y no se quede enseñando la versión anterior.
  const [version, setVersion] = useState(0)
  const [dir, setDir] = useState(pagina.slug)

  /**
   * El editor se abre JUSTO DEBAJO del botón.
   *
   * Antes vivía al final de la pantalla, detrás de la miniatura, la
   * dirección y el bloque de la foto. Al pulsar no se movía nada a la
   * vista y parecía que el botón estaba roto. Intenté perseguirlo con
   * un desplazamiento y tampoco: lo que había que cambiar era el
   * sitio, no el viaje.
   */
  const abrirEditor = () => {
    const abierto = !editando
    setEditando(abierto)
    if (!abierto) return
    // Dos vueltas de pintado: la primera monta el panel, la segunda ya
    // tiene su altura medida. Con una sola, el navegador calcula sobre
    // un panel que todavía no existe y se mueve ocho píxeles.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const panel = document.getElementById('editor-pagina')
        if (!panel) return
        let c: HTMLElement | null = panel.parentElement
        while (c && !(c.scrollHeight > c.clientHeight && /auto|scroll/.test(getComputedStyle(c).overflowY))) {
          c = c.parentElement
        }
        const salto = panel.getBoundingClientRect().top - (c?.getBoundingClientRect().top ?? 0) - 16
        ;(c ?? window).scrollBy({ top: salto, behavior: 'smooth' })
      }),
    )
  }
  const [editando, setEditando] = useState(false)
  const [editandoGracias, setEditandoGracias] = useState(false)
  const [copiado, setCopiado] = useState(false)
  const [estado, setEstado] = useState<string | null>(null)
  const [wa, setWa] = useState(whatsapp)
  const [, empezar] = useTransition()

  const enlace = `${origen}/${p.slug}`

  const guardar = (cambios: Partial<MiPagina>) => {
    const nuevo = { ...p, ...cambios }
    setP(nuevo)
    empezar(async () => {
      const r = await guardarPagina(cambios)
      if (r.ok) setVersion((v) => v + 1)
      setEstado(r.ok ? 'Guardado' : (r.error ?? 'No se pudo guardar'))
      setTimeout(() => setEstado(null), 1800)
    })
  }

  const guardarTexto = (campo: keyof TextosPagina) => {
    empezar(async () => {
      const r = await guardarTextos({ [campo]: t[campo] })
      if (r.ok) setVersion((v) => v + 1)
      setEstado(r.ok ? 'Guardado' : (r.error ?? 'No se pudo guardar'))
      setTimeout(() => setEstado(null), 1800)
    })
  }

  const subirFoto = async (file: File) => subir(file, 'foto_url')

  /** Sube una imagen y la guarda en el campo que se le diga. */
  const subir = async (file: File, campo: keyof MiPagina) => {
    setEstado('Subiendo…')
    const fd = new FormData()
    fd.append('imagen', file)
    const r = await subirImagenLamina(fd)
    if (r.error) return setEstado(r.error)
    guardar({ [campo]: r.url })
  }

  return (
    <div className="mx-auto max-w-[860px] px-5 py-6 sm:px-10 sm:py-10">
      <header className="mb-7">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          Tu evento, en abierto
        </p>
        <h1 className="mt-2.5 text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-neutral-900">
          Página de captación
        </h1>
        <p className="mt-2.5 text-[14px] leading-[1.7] text-neutral-500">
          Se dibuja sola con tu evento, tus claves y los colores de tu marca. Lo
          único tuyo que hace falta es una foto y el enlace de tu grupo.
        </p>
      </header>

      {/* ── LAS DOS PANTALLAS ──
          La de captación y la de gracias, una al lado de la otra. Van
          juntas porque son un solo recorrido: quien deja su correo en
          la primera aterriza en la segunda medio segundo después. Ver
          solo la mitad del camino es cómo se publica una página de
          gracias con un hueco donde iba el enlace del grupo.

          Las dos enseñan la vista previa y no la dirección pública:
          mientras está sin publicar, la pública devuelve un 404 y la
          miniatura sería un cuadro vacío justo cuando más falta hace. */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Miniatura
          ruta="/vista-previa"
          version={version}
          titulo="Página de captación"
          pie="Donde deja su correo"
          aviso={p.publicada ? null : 'Todavía sin publicar'}
          accion={editando ? 'Cerrar el editor' : 'Editar esta página'}
          alPulsar={abrirEditor}
          abierto={editando}
        />
        <Miniatura
          ruta="/vista-previa/gracias"
          version={version}
          titulo="Página de gracias"
          pie="Donde entra a tu grupo"
          aviso={wa.trim() ? null : 'Sin enlace de grupo'}
          // Es una tarjeta centrada, no una página larga: con el mismo
          // alejamiento que la otra saldría un sello perdido en medio
          // de un folio en blanco.
          zoom={3}
          accion={editandoGracias ? 'Cerrar el editor' : 'Editar esta página'}
          alPulsar={() => setEditandoGracias((v) => !v)}
          abierto={editandoGracias}
        />
      </div>

      {estado && <p className="mt-3 text-[12px] text-neutral-500">{estado}</p>}

      {editandoGracias && (
        <section className="mt-5 grid gap-5 rounded-2xl border border-neutral-200 bg-cream px-6 py-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-400">
            Los textos de tu página de gracias
          </p>
          <p className="-mt-2 text-[12.5px] leading-[1.6] text-neutral-500">
            Es la pantalla que ve todo el que deja su correo, y la que decide
            si entra a tu grupo o se va. Si dejas un hueco en blanco sale el
            texto que ya está puesto, que funciona.
          </p>

          {(
            [
              ['gracias_titulo', 'El titular', 'Lo primero que lee', 1],
              ['gracias_texto', 'El texto de debajo', 'Por qué le interesa entrar', 2],
              ['gracias_boton', 'El botón', 'Lo que pone dentro del botón', 1],
              ['gracias_nota', 'La nota del final', 'Qué se va a encontrar dentro', 2],
            ] as const
          ).map(([campo, etiqueta, ayuda, filas]) => (
            <label key={campo} className="block">
              <span className="text-[12.5px] font-bold text-neutral-900">{etiqueta}</span>
              <span className="ml-2 text-[11.5px] text-neutral-400">{ayuda}</span>
              <textarea
                rows={filas}
                value={p[campo] ?? ''}
                placeholder={GRACIAS[campo.slice(8) as 'titulo' | 'texto' | 'boton' | 'nota']}
                onChange={(e) => setP({ ...p, [campo]: e.target.value })}
                onBlur={() => guardar({ [campo]: (p[campo] ?? '').trim() || null })}
                className="mt-2 w-full resize-y rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[14px] leading-[1.6] text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-salvaje focus:bg-cream"
              />
            </label>
          ))}

          <p className="text-[11.5px] leading-[1.55] text-neutral-400">
            El regalo de arriba y el botón salen de tus tres claves y del enlace
            de tu grupo. Se cambian donde ya viven, no aquí.
          </p>
        </section>
      )}

      {editando && (
        <section
          id="editor-pagina"
          className="mt-5 grid gap-5 rounded-2xl border border-neutral-200 bg-cream px-6 py-6"
        >
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-400">
            Los textos de tu página
          </p>
          <p className="-mt-2 text-[12.5px] leading-[1.6] text-neutral-500">
            Lo que cambies aquí cambia el original. El nombre y la promesa son
            los de tu evento, y las tres claves las de tu presentación: se
            actualizan también ahí, para que no acabes con dos versiones y sin
            saber cuál es la buena.
          </p>

          <label className="block">
            <span className="text-[12.5px] font-bold text-neutral-900">
              El nombre de tu evento
            </span>
            <input
              value={t.evento}
              onChange={(e) => setT({ ...t, evento: e.target.value })}
              onBlur={() => guardarTexto('evento')}
              className="mt-2 w-full rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[14px] text-neutral-900 outline-none focus:border-salvaje focus:bg-cream"
            />
          </label>

          <label className="block">
            <span className="text-[12.5px] font-bold text-neutral-900">
              Tu promesa
            </span>
            <span className="ml-2 text-[11.5px] text-neutral-400">
              El titular grande
            </span>
            <textarea
              rows={2}
              value={t.promesa}
              onChange={(e) => setT({ ...t, promesa: e.target.value })}
              onBlur={() => guardarTexto('promesa')}
              className="mt-2 w-full resize-y rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[14px] leading-[1.6] text-neutral-900 outline-none focus:border-salvaje focus:bg-cream"
            />
          </label>

          <label className="block">
            <span className="text-[12.5px] font-bold text-neutral-900">
              El subtítulo que tumba la objeción
            </span>
            <span className="ml-2 text-[11.5px] text-neutral-400">
              Va bajo la promesa
            </span>
            <textarea
              rows={2}
              value={t.objecion}
              onChange={(e) => setT({ ...t, objecion: e.target.value })}
              onBlur={() => guardarTexto('objecion')}
              className="mt-2 w-full resize-y rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[14px] leading-[1.6] text-neutral-900 outline-none focus:border-salvaje focus:bg-cream"
            />
          </label>

          <div>
            <span className="text-[12.5px] font-bold text-neutral-900">
              Las tres claves
            </span>
            <span className="ml-2 text-[11.5px] text-neutral-400">
              Lo que se lleva quien entre
            </span>
            <div className="mt-2 grid gap-3">
              {(['clave_1', 'clave_2', 'clave_3'] as const).map((k, i) => (
                <div key={k} className="flex items-center gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-[12px] font-bold text-neutral-500">
                    {i + 1}
                  </span>
                  <input
                    value={t[k]}
                    onChange={(e) => setT({ ...t, [k]: e.target.value })}
                    onBlur={() => guardarTexto(k)}
                    className="w-full rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[14px] text-neutral-900 outline-none focus:border-salvaje focus:bg-cream"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* ── EL PÍXEL ──
              Lo que convierte una campaña que aprende en una campaña
              que paga a ciegas. Y donde se atasca todo el mundo la
              primera vez, así que los pasos van aquí mismo y no en un
              vídeo aparte que hay que ir a buscar. */}
          <div className="mt-6 border-t border-neutral-200 pt-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-400">
                Tu píxel de Meta
              </p>
              {pixelValido(p.pixel_meta) && (
                <span className="text-[11.5px] font-semibold text-salvaje">Conectado</span>
              )}
            </div>
            <p className="mt-2 max-w-[62ch] text-[12.5px] leading-[1.6] text-neutral-500">
              Solo si vas a poner anuncios. Sin él, Meta no sabe quién se
              registra: no puede buscar más gente parecida a la que sí
              convierte, y tú no sabes lo que te cuesta un registro.{' '}
              <strong className="font-semibold text-neutral-700">
                No tienes que pegar ningún código
              </strong>
              , solo el número. De ponerlo en tu página nos encargamos nosotros.
            </p>

            <label className="mt-4 block max-w-[320px]">
              <span className="text-[12.5px] font-bold text-neutral-900">
                El identificador
              </span>
              <span className="ml-2 text-[11px] text-neutral-400">15 o 16 cifras</span>
              <input
                value={p.pixel_meta ?? ''}
                inputMode="numeric"
                placeholder="1234567890123456"
                // Pegan la línea entera que copian de Meta, con la
                // palabra "Identificador" delante. Se queda el número.
                onChange={(e) => setP({ ...p, pixel_meta: soloCifras(e.target.value) })}
                onBlur={() => guardar({ pixel_meta: p.pixel_meta })}
                className="mt-2 w-full rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[13.5px] tabular-nums text-neutral-900 outline-none focus:border-salvaje focus:bg-cream"
              />
            </label>
            {p.pixel_meta && !pixelValido(p.pixel_meta) && (
              <p className="mt-2 text-[11.5px] text-status-orange">
                Le faltan cifras. Un identificador de Meta tiene 15 o 16.
              </p>
            )}

            <details className="group mt-5 max-w-[62ch]">
              <summary className="cursor-pointer list-none text-[12.5px] font-bold text-salvaje-deep">
                <span className="mr-1.5 inline-block transition-transform group-open:rotate-90">
                  ›
                </span>
                Cómo sacarlo de Business Manager, paso a paso
              </summary>

              {VIDEO_PIXEL && (
                <div className="mt-4 overflow-hidden rounded-xl border border-neutral-200 bg-neutral-900">
                  <div className="relative w-full" style={{ paddingTop: '56.25%' }}>
                    <iframe
                      src={`https://www.youtube-nocookie.com/embed/${VIDEO_PIXEL}?rel=0&modestbranding=1`}
                      title="Cómo sacar tu píxel de Meta"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="absolute inset-0 h-full w-full"
                      style={{ border: 0 }}
                    />
                  </div>
                </div>
              )}

              <ol className="mt-4 grid gap-3.5">
                {PASOS_PIXEL.map((paso, i) => (
                  <li key={paso.titulo} className="flex gap-3">
                    <span className="mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-cream text-[11px] font-bold tabular-nums text-salvaje-deep">
                      {i + 1}
                    </span>
                    <span>
                      <span className="block text-[13px] font-semibold leading-[1.45] text-neutral-900">
                        {paso.titulo}
                      </span>
                      <span className="mt-0.5 block text-[12px] leading-[1.6] text-neutral-500">
                        {paso.detalle}
                      </span>
                    </span>
                  </li>
                ))}
              </ol>

              <p className="mt-4 border-t border-neutral-200 pt-3 text-[12px] leading-[1.6] text-neutral-500">
                <strong className="font-semibold text-neutral-700">Para comprobar que va:</strong>{' '}
                abre tu página, rellena el formulario tú mismo y vuelve al
                Administrador de eventos. Tienen que aparecer dos cosas, una
                visita y un registro. Si aparecen, tu campaña ya está aprendiendo.
              </p>
            </details>
          </div>

          {/* ── LO QUE SE VE ──
              Controles sobre la página que ya existe, no un lienzo.
              Ninguno de estos cambios puede romperla. */}
          <div className="mt-6 border-t border-neutral-200 pt-6">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-400">
              Lo que se ve
            </p>

            <div className="mt-4 grid gap-5 sm:grid-cols-2">
              <div>
                <p className="text-[12.5px] font-bold text-neutral-900">Tu logo</p>
                <p className="mt-0.5 text-[11.5px] text-neutral-400">
                  Sale lo primero de todo, encima del nombre del evento
                </p>
                <div className="mt-3 flex items-center gap-3">
                  {p.logo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={p.logo_url}
                      alt=""
                      className="h-11 w-auto max-w-[150px] object-contain"
                    />
                  ) : (
                    <span className="flex h-11 w-[110px] items-center justify-center rounded-lg border border-dashed border-neutral-300 text-[10.5px] text-neutral-400">
                      sin logo
                    </span>
                  )}
                  <label className="cursor-pointer rounded-lg border border-neutral-200 bg-white px-3.5 py-2 text-[12px] font-semibold text-neutral-700 hover:border-neutral-300">
                    {p.logo_url ? 'Cambiar' : 'Subir logo'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0]
                        if (f) subir(f, 'logo_url')
                      }}
                    />
                  </label>
                  {p.logo_url && (
                    <button
                      type="button"
                      onClick={() => guardar({ logo_url: null })}
                      className="text-[11.5px] text-neutral-400 hover:text-neutral-700"
                    >
                      Quitar
                    </button>
                  )}
                </div>
                {p.logo_url && (
                  <label className="mt-3 block">
                    <span className="text-[11.5px] text-neutral-500">
                      Alto del logo · {p.logo_alto ?? 44} px
                    </span>
                    <input
                      type="range"
                      min={24}
                      max={110}
                      value={p.logo_alto ?? 44}
                      onChange={(e) => setP({ ...p, logo_alto: Number(e.target.value) })}
                      onMouseUp={() => guardar({ logo_alto: p.logo_alto })}
                      onTouchEnd={() => guardar({ logo_alto: p.logo_alto })}
                      className="mt-1.5 w-full accent-salvaje"
                    />
                  </label>
                )}
              </div>

              <div>
                <p className="text-[12.5px] font-bold text-neutral-900">
                  Tamaño del titular
                </p>
                <p className="mt-0.5 text-[11.5px] text-neutral-400">
                  Según lo larga que sea tu promesa
                </p>
                <div className="mt-3 flex gap-2">
                  {(
                    [
                      ['S', 'Pequeño'],
                      ['M', 'Normal'],
                      ['L', 'Grande'],
                    ] as const
                  ).map(([v, txt]) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => guardar({ titulo_tamano: v })}
                      className={`rounded-lg border px-4 py-2 text-[12.5px] font-semibold transition-colors ${
                        (p.titulo_tamano ?? 'M') === v
                          ? 'border-salvaje bg-white text-neutral-900'
                          : 'border-neutral-200 bg-white text-neutral-500 hover:border-neutral-300'
                      }`}
                    >
                      {txt}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <p className="mt-6 text-[12.5px] font-bold text-neutral-900">
              Una imagen por cada clave
            </p>
            <p className="mt-0.5 text-[11.5px] text-neutral-400">
              Salen arriba de cada tarjeta, en la sección de qué aprenderás
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {(['clave_1_img', 'clave_2_img', 'clave_3_img'] as const).map((campo, i) => {
                const url = p[campo]
                return (
                  <div key={campo}>
                    <label className="block cursor-pointer overflow-hidden rounded-xl border border-neutral-200 bg-white">
                      {url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={url} alt="" className="h-[92px] w-full object-cover" />
                      ) : (
                        <span className="flex h-[92px] items-center justify-center text-[11.5px] text-neutral-400">
                          Clave {i + 1} · subir
                        </span>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0]
                          if (f) subir(f, campo)
                        }}
                      />
                    </label>
                    {url && (
                      <button
                        type="button"
                        onClick={() => guardar({ [campo]: null })}
                        className="mt-1.5 text-[11px] text-neutral-400 hover:text-neutral-700"
                      >
                        Quitar
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

        </section>
      )}

      {/* ── LA DIRECCIÓN ──
          Se crea sola con el nombre de su evento, pero la pantalla se
          puede abrir antes de haberlo nombrado. Que pueda arreglarla
          mientras no la haya repartido. */}
      <div className="mt-5 rounded-2xl border border-neutral-200 bg-white px-6 py-5">
        <p className="text-[12.5px] font-bold text-neutral-900">
          La dirección de tu página
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="text-[13px] text-neutral-400">{origen}/</span>
          <input
            value={dir}
            disabled={p.publicada}
            onChange={(e) => setDir(e.target.value)}
            onBlur={() => {
              if (dir === p.slug) return
              empezar(async () => {
                const r = await guardarSlug(dir)
                if (r.ok && r.slug) {
                  setP({ ...p, slug: r.slug })
                  setDir(r.slug)
                  setVersion((v) => v + 1)
                  setEstado('Guardado')
                } else {
                  setDir(p.slug)
                  setEstado(r.error ?? 'No se pudo cambiar')
                }
                setTimeout(() => setEstado(null), 4000)
              })
            }}
            className="min-w-[180px] flex-1 rounded-lg border border-neutral-200 bg-off-white px-3 py-2 text-[13.5px] text-neutral-900 outline-none focus:border-salvaje focus:bg-cream disabled:bg-neutral-50 disabled:text-neutral-400"
          />
          {/* Aquí, y no solo arriba: la dirección es lo que se lee, y
              copiarla es lo que se quiere hacer justo después. */}
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(enlace)
              setCopiado(true)
              setTimeout(() => setCopiado(false), 1600)
            }}
            className="bg-metal-oro shrink-0 rounded-lg px-4 py-2 text-[12.5px] font-bold"
          >
            {copiado ? 'Copiado' : 'Copiar el enlace'}
          </button>
        </div>
        <p className="mt-2 text-[11.5px] leading-[1.55] text-neutral-400">
          {p.publicada
            ? 'Está publicada, así que la dirección se queda fija. Cambiarla ahora rompería los enlaces que ya hayas repartido.'
            : 'Ponla con el nombre de tu evento. Después de publicarla ya no se puede cambiar.'}
        </p>
      </div>

      {!p.publicada && falta.length > 0 && (
        <div className="mt-4 rounded-2xl border border-neutral-200 bg-white px-6 py-5">
          <p className="text-[12.5px] font-bold text-neutral-900">
            Para poder publicarla te falta
          </p>
          <ul className="mt-2.5 grid gap-1.5">
            {falta.map((f) => (
              <li key={f} className="flex items-start gap-2 text-[13px] text-neutral-600">
                <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-neutral-300" />
                {f}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* ── LA POLÍTICA DE PRIVACIDAD ──
          Justo debajo de la lista de lo que le falta, porque es de lo
          que más se repite en esa lista. Estaba detrás del botón de
          editar: leía que le faltaban unos datos y no había ningún
          sitio a la vista donde ponerlos. */}
        <section className="mt-4 rounded-2xl border border-neutral-200 bg-white px-6 py-5">
          <p className="text-[12.5px] font-bold text-neutral-900">
            Los datos de tu política de privacidad
          </p>
          <p className="mt-1 text-[11.5px] leading-[1.55] text-neutral-400">
            Con estos cuatro datos se escribe sola. Tu formulario pide
            aceptarla, así que sin ellos estás pidiendo aceptar algo que no
            existe.
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {(
              [
                ['legal_nombre', 'A nombre de quién', 'Tu nombre y apellidos, o tu empresa'],
                ['legal_id', 'NIF o CIF', 'Si lo tienes'],
                ['legal_pais', 'Dónde estás', 'País, o ciudad y país'],
                ['legal_email', 'Correo de contacto', 'Donde te escriben para borrar sus datos'],
              ] as const
            ).map(([campo, etiqueta, ayuda]) => (
              <label key={campo} className="block">
                <span className="text-[12.5px] font-bold text-neutral-900">
                  {etiqueta}
                </span>
                <span className="ml-2 text-[11px] text-neutral-400">{ayuda}</span>
                <input
                  value={p[campo]}
                  onChange={(e) => setP({ ...p, [campo]: e.target.value })}
                  onBlur={() => guardar({ [campo]: p[campo] })}
                  className="mt-2 w-full rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[13.5px] text-neutral-900 outline-none focus:border-salvaje focus:bg-cream"
                />
              </label>
            ))}
          </div>

          <a
            href={`/${p.slug}/privacidad`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-block text-[12.5px] font-semibold text-salvaje hover:text-salvaje-deep"
          >
            Ver cómo queda →
          </a>
        </section>

      {/* ── QUIÉN IMPARTE EL EVENTO ──
          Su nombre, su foto y su historia, juntos y a la vista. Son las
          tres piezas de una sola sección de su página, y estaban en
          tres sitios distintos: la foto aquí abajo, la historia detrás
          del botón de editar y el nombre en ninguna parte. */}
      <section className="mt-4 rounded-2xl border border-neutral-200 bg-white px-6 py-5">
        <p className="text-[12.5px] font-bold text-neutral-900">
          Quién imparte el evento
        </p>
        <p className="mt-1 text-[11.5px] leading-[1.55] text-neutral-400">
          Sale al final de tu página: tu nombre, tu historia y tu cara al lado.
          Es lo que convierte una página de un evento en la página de alguien.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-4">
          {p.foto_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={p.foto_url}
              alt=""
              className="h-[64px] w-[64px] rounded-full object-cover"
            />
          ) : (
            <span className="flex h-[64px] w-[64px] items-center justify-center rounded-full border border-dashed border-neutral-300 text-[10.5px] text-neutral-400">
              sin foto
            </span>
          )}
          <label className="cursor-pointer rounded-lg border border-neutral-200 bg-off-white px-4 py-2.5 text-[12.5px] font-semibold text-neutral-600 transition-colors hover:border-neutral-300">
            {p.foto_url ? 'Cambiar foto' : 'Subir foto'}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) subirFoto(file)
              }}
            />
          </label>
        </div>

        <label className="mt-5 block max-w-[420px]">
          <span className="text-[12.5px] font-bold text-neutral-900">Tu nombre</span>
          <span className="ml-2 text-[11.5px] text-neutral-400">
            El que sale debajo de &laquo;evento impartido por&raquo;
          </span>
          <input
            value={p.autor ?? ''}
            onChange={(e) => setP({ ...p, autor: e.target.value })}
            onBlur={() => guardar({ autor: (p.autor ?? '').trim() || null })}
            placeholder={p.legal_nombre || 'Tu nombre y apellidos'}
            className="mt-2 w-full rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[13.5px] text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-salvaje focus:bg-cream"
          />
        </label>

        <label className="mt-5 block">
          <span className="text-[12.5px] font-bold text-neutral-900">Tu historia</span>
          <span className="ml-2 text-[11.5px] text-neutral-400">
            La que te da autoridad para impartir esto
          </span>
          <textarea
            rows={5}
            value={t.historia}
            onChange={(e) => setT({ ...t, historia: e.target.value })}
            onBlur={() => guardarTexto('historia')}
            placeholder="De dónde vienes, qué te llevó hasta aquí y por qué esto lo cuentas tú."
            className="mt-2 w-full resize-y rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[14px] leading-[1.7] text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-salvaje focus:bg-cream"
          />
        </label>
      </section>

      {/* ── EL ENLACE DE SU GRUPO ──
          Aquí fuera y no detrás del botón de editar: sin él, quien se
          registra llega a la página de gracias y se encuentra un
          callejón sin salida. */}
      <section className="mt-4 rounded-2xl border border-neutral-200 bg-white px-6 py-5">
        <p className="text-[12.5px] font-bold text-neutral-900">
          El enlace de tu grupo de WhatsApp
        </p>
        <p className="mt-1 text-[11.5px] text-neutral-400">
          Es a donde lleva el botón de tu página de gracias
        </p>
        <input
          value={wa}
          onChange={(e) => setWa(e.target.value)}
          onBlur={() =>
            empezar(async () => {
              const r = await guardarWhatsapp(wa)
              setEstado(r.ok ? 'Guardado' : (r.error ?? 'No se pudo guardar'))
              setTimeout(() => setEstado(null), 2600)
            })
          }
          placeholder="https://chat.whatsapp.com/…"
          className="mt-3 w-full max-w-[420px] rounded-lg border border-neutral-200 bg-off-white px-3.5 py-2.5 text-[13.5px] text-neutral-900 outline-none focus:border-salvaje focus:bg-cream"
        />
      </section>

      {/* ── PUBLICAR ──
          El último gesto de la pantalla, y aquí abajo a propósito.
          Arriba, junto a los de editar y copiar, invitaba a publicar
          antes de haber bajado a mirar la dirección, la privacidad y
          el enlace del grupo. Publicar es lo que se hace cuando ya has
          revisado todo, así que va donde termina todo. */}
      <div className="mt-9 flex flex-wrap items-center gap-4 border-t border-neutral-200 pt-7">
        <button
          type="button"
          disabled={!p.publicada && falta.length > 0}
          onClick={() => guardar({ publicada: !p.publicada })}
          className={`rounded-lg px-6 py-3 text-[13px] font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
            p.publicada
              ? 'border border-neutral-200 bg-off-white text-neutral-700 hover:border-neutral-300'
              : 'bg-metal-verde text-white'
          }`}
        >
          {p.publicada ? 'Despublicar' : 'Publicar mi página'}
        </button>
        <span className="max-w-[46ch] text-[12.5px] leading-[1.55] text-neutral-500">
          {p.publicada
            ? 'Está en abierto. Cualquiera con el enlace la ve.'
            : falta.length > 0
              ? `Antes te falta: ${falta.join(', ').toLowerCase()}.`
              : 'En cuanto la publiques, el enlace funciona para cualquiera.'}
        </span>
      </div>

      {/* ── LO QUE SÍ SE EDITA ── */}

    </div>
  )
}

/**
 * UNA DE LAS DOS PANTALLAS, en pequeño y clicable.
 *
 * Se dibuja con la página de verdad metida en un marco y encogida, no
 * con una captura: una captura envejece y acaba enseñando algo que ya
 * no es. La `version` sube con cada guardado y obliga al marco a
 * volver a pedirla.
 */
function Miniatura({
  ruta,
  version,
  titulo,
  pie,
  aviso,
  zoom = 4.8,
  accion,
  alPulsar,
  abierto,
}: {
  ruta: string
  version: number
  titulo: string
  pie: string
  aviso: string | null
  /** Cuántas pantallas de ancho caben en el marco. */
  zoom?: number
  /** Lo que pone su botón de editar. */
  accion: string
  alPulsar: () => void
  /** Su editor está abierto ahora mismo. */
  abierto: boolean
}) {
  return (
    <div>
      <a
        href={ruta}
        target="_blank"
        rel="noopener noreferrer"
        title={`Ver ${titulo.toLowerCase()} a tamaño real`}
        className="group block overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-50 transition-shadow hover:shadow-md"
      >
        <div className="relative w-full" style={{ paddingTop: '64%' }}>
          <iframe
            key={version}
            src={`${ruta}?v=${version}`}
            title={titulo}
            tabIndex={-1}
            className="pointer-events-none absolute inset-0 origin-top-left"
            style={{
              width: `${zoom * 100}%`,
              height: `${zoom * 100}%`,
              transform: `scale(${1 / zoom})`,
              border: 0,
            }}
          />
          {/* LA CAPA QUE SE COME EL CLIC, A PROPÓSITO.
              Va por encima del iframe y ocupa la miniatura entera, así
              el clic nunca llega al iframe de debajo y siempre cae en
              el enlace. Antes dependía de que el iframe no lo atrapara,
              y según el navegador lo atrapaba. */}
          <span
            aria-hidden
            className="absolute inset-0 z-10 flex items-end justify-between p-3 opacity-0 transition-opacity group-hover:opacity-100"
          >
            <span className="rounded-full bg-neutral-900/85 px-3.5 py-1.5 text-[11.5px] font-bold text-white">
              Verla a tamaño real
            </span>
          </span>
          {aviso && (
            <span className="absolute right-3 top-3 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-neutral-500 shadow-sm">
              {aviso}
            </span>
          )}
        </div>
      </a>
      <div className="mt-2.5 flex items-baseline justify-between gap-3">
        <p className="text-[12.5px] font-bold text-neutral-900">{titulo}</p>
        {/* EL ENLACE DE TEXTO, SIEMPRE VISIBLE.
            La pastilla de encima de la miniatura solo sale al pasar el
            ratón, así que en una tableta no existe y en un ratón hay
            que adivinarla. Este se ve siempre y es un enlace normal y
            corriente: se puede abrir en otra pestaña, copiar o pulsar
            aunque el navegador bloquee las ventanas nuevas. */}
        <a
          href={ruta}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 text-[11.5px] font-semibold text-salvaje transition-colors hover:text-salvaje-deep"
        >
          Verla a tamaño real ↗
        </a>
      </div>
      <p className="text-[11.5px] text-neutral-400">{pie}</p>

      {/* Su botón, debajo de ella. Antes había dos botones de editar
          seguidos debajo de las dos miniaturas y había que leerlos para
          saber cuál abría cuál. Cada uno debajo de la suya no se lee,
          se ve. */}
      <button
        type="button"
        onClick={alPulsar}
        className={`mt-3 w-full rounded-lg px-5 py-2.5 text-[13px] font-bold transition-colors ${
          abierto
            ? 'border border-neutral-200 bg-off-white text-neutral-700 hover:border-neutral-300'
            : 'bg-salvaje-deep text-white'
        }`}
      >
        {accion}
      </button>
    </div>
  )
}
