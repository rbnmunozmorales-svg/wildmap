'use client'

import { useEffect, useRef, useState } from 'react'
import { Lamina, MARCA_POR_DEFECTO, type MarcaLamina } from './Lamina'
import { BarraLamina } from './BarraLamina'
import { guardarDiapositivas } from '../acciones'
import { subirImagenLamina } from '../subirImagen'
import { NOMBRE_FASE, pasosRevelables, type ClaveCaja, type Diapositiva } from '../tipos'
import { enLimpio } from '../texto'
import { promptParaChatGPT } from '../mockups'

const ENTRADA =
  'w-full rounded-lg border border-neutral-200 bg-off-white px-3 py-2 text-[13.5px] leading-[1.5] text-neutral-900 outline-none transition-colors focus:border-salvaje focus:bg-cream'

/**
 * EL EDITOR.
 *
 * Las láminas a la izquierda, la que tocas a la derecha, y sus campos
 * debajo. Escribes y lo ves al momento, en el mismo diseño con el que
 * se va a proyectar.
 *
 * NO es un lienzo libre donde arrastrar cajas, y es a propósito. Lo que
 * hace falta el día antes es cambiar una frase, quitar un punto, mover
 * una lámina y elegir fondo. Un lienzo libre añade sobre todo la
 * posibilidad de romper el diseño delante de una sala.
 *
 * Se guarda solo, un segundo después de dejar de escribir. Un botón de
 * guardar en una pantalla donde tocas veinte cosas seguidas es una
 * forma elegante de perder trabajo.
 */
export function Editor({
  marca = MARCA_POR_DEFECTO,
  laminas,
  alCambiar,
}: {
  laminas: Diapositiva[]
  alCambiar: (l: Diapositiva[]) => void
  /** Su marca, para vestir las láminas. */
  marca?: MarcaLamina
}) {
  const [sel, setSel] = useState(0)
  // Qué pieza de la lámina está tocada. Vive aquí porque la barra de
  // arriba enseña los mandos de esa pieza y de ninguna otra.
  const [pieza, setPieza] = useState<ClaveCaja | null>(null)
  const [estado, setEstado] = useState<'guardado' | 'guardando' | 'error'>('guardado')
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null)
  const caja = useRef<HTMLDivElement>(null)
  const carril = useRef<HTMLOListElement>(null)
  const [ancho, setAncho] = useState(0)

  useEffect(() => {
    const medir = () => setAncho(caja.current?.clientWidth ?? 0)
    medir()
    window.addEventListener('resize', medir)
    return () => window.removeEventListener('resize', medir)
  }, [])

  useEffect(
    () => () => {
      if (temporizador.current) clearTimeout(temporizador.current)
    },
    [],
  )

  const d = laminas[sel]

  /**
   * DESHACER Y REHACER.
   *
   * Cada cambio guarda una foto de las láminas enteras. Son objetos
   * pequeños y aquí caben sesenta pasos sin que se note; a cambio,
   * deshacer funciona igual para todo, escribir, mover, estirar,
   * borrar y reordenar, sin una regla distinta para cada cosa.
   *
   * Arrastrar suelta un cambio por cada píxel que se mueve el ratón.
   * Si cada uno fuera un paso, deshacer una vez movería la pieza medio
   * milímetro y habría que pulsar doscientas veces. Por eso los
   * cambios de colocación que llegan seguidos se funden en uno: un
   * arrastre entero es UN paso, que es lo que espera cualquiera.
   */
  const historia = useRef<{ pasos: Diapositiva[][]; punto: number; ultimo: number }>({
    pasos: [laminas],
    punto: 0,
    ultimo: 0,
  })
  const [, redibujar] = useState(0)

  const guardarEnServidor = (nuevas: Diapositiva[]) => {
    setEstado('guardando')
    if (temporizador.current) clearTimeout(temporizador.current)
    temporizador.current = setTimeout(async () => {
      const r = await guardarDiapositivas(nuevas)
      setEstado(r.ok ? 'guardado' : 'error')
    }, 900)
  }

  const aplicar = (nuevas: Diapositiva[], fusionar = false) => {
    const h = historia.current
    const ahora = Date.now()
    if (fusionar && ahora - h.ultimo < 700 && h.punto > 0) {
      h.pasos[h.punto] = nuevas
    } else {
      h.pasos = [...h.pasos.slice(0, h.punto + 1), nuevas].slice(-60)
      h.punto = h.pasos.length - 1
    }
    h.ultimo = ahora
    alCambiar(nuevas)
    guardarEnServidor(nuevas)
    redibujar((n) => n + 1)
  }

  const saltar = (paso: number) => {
    const h = historia.current
    if (paso < 0 || paso >= h.pasos.length) return
    h.punto = paso
    h.ultimo = 0
    const nuevas = h.pasos[paso]
    alCambiar(nuevas)
    guardarEnServidor(nuevas)
    setSel((x) => Math.min(x, nuevas.length - 1))
    redibujar((n) => n + 1)
  }

  const deshacer = () => saltar(historia.current.punto - 1)
  const rehacer = () => saltar(historia.current.punto + 1)
  const puedeDeshacer = historia.current.punto > 0
  const puedeRehacer = historia.current.punto < historia.current.pasos.length - 1

  const editar = (cambio: Partial<Diapositiva>) =>
    aplicar(
      laminas.map((l, i) => (i === sel ? { ...l, ...cambio } : l)),
      // Colocar a mano llega en ráfaga mientras se arrastra.
      cambio.cajas !== undefined,
    )

  /**
   * IR A OTRA LÁMINA.
   *
   * Cambia LA QUE SE VE, no el orden. Antes los botones de subir y
   * bajar reordenaban, y como la lámina viajaba junto a la selección,
   * el visor grande seguía enseñando exactamente lo mismo: parecía que
   * el botón no hacía nada.
   *
   * Arrastra también el carril de la izquierda, para que la lámina en
   * la que estás nunca quede fuera de la parte visible de la lista.
   */
  const ir = (delta: number) => {
    const destino = sel + delta
    if (destino < 0 || destino >= laminas.length) return
    setSel(destino)
  }

  useEffect(() => {
    carril.current
      ?.querySelectorAll('li')
      [sel]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [sel])

  /**
   * LAS FLECHAS DEL TECLADO.
   *
   * Arriba y abajo, y también izquierda y derecha: cuarenta y siete
   * láminas con el ratón son cuarenta y siete viajes al carril.
   *
   * No cuando se está escribiendo. Dentro de un campo, la flecha mueve
   * el cursor, y cambiar de lámina a mitad de una frase es la forma más
   * rápida de perder lo que estabas escribiendo.
   */
  /**
   * LOS ATAJOS DE DESHACER.
   *
   * Los de siempre, ⌘Z y ⌘⇧Z. Dentro de un texto NO los tocamos: ahí
   * manda el deshacer del propio navegador, que va letra a letra, que
   * es lo que espera quien está corrigiendo una palabra.
   */
  useEffect(() => {
    const alPulsar = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'z') return
      const foco = document.activeElement as HTMLElement | null
      if (
        foco &&
        (foco.tagName === 'INPUT' || foco.tagName === 'TEXTAREA' || foco.isContentEditable)
      ) {
        return
      }
      e.preventDefault()
      if (e.shiftKey) rehacer()
      else deshacer()
    }
    window.addEventListener('keydown', alPulsar)
    return () => window.removeEventListener('keydown', alPulsar)
  })

  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      const foco = document.activeElement as HTMLElement | null
      const escribiendo =
        foco &&
        (foco.tagName === 'INPUT' ||
          foco.tagName === 'TEXTAREA' ||
          foco.isContentEditable)
      if (escribiendo || e.metaKey || e.ctrlKey || e.altKey) return
      const paso =
        e.key === 'ArrowDown' || e.key === 'ArrowRight'
          ? 1
          : e.key === 'ArrowUp' || e.key === 'ArrowLeft'
            ? -1
            : 0
      if (!paso) return
      e.preventDefault()
      setSel((s) => Math.min(laminas.length - 1, Math.max(0, s + paso)))
    }
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  }, [laminas.length])

  const mover = (delta: number) => {
    const destino = sel + delta
    if (destino < 0 || destino >= laminas.length) return
    const copia = [...laminas]
    ;[copia[sel], copia[destino]] = [copia[destino], copia[sel]]
    aplicar(copia)
    setSel(destino)
  }

  const duplicar = () => {
    const copia = [...laminas]
    copia.splice(sel + 1, 0, { ...d, id: `${d.id}-copia-${Date.now()}` })
    aplicar(copia)
    setSel(sel + 1)
  }

  const borrar = () => {
    if (laminas.length <= 1) return
    aplicar(laminas.filter((_, i) => i !== sel))
    setSel(Math.max(0, sel - 1))
  }

  const nueva = () => {
    const copia = [...laminas]
    copia.splice(sel + 1, 0, {
      id: `nueva-${Date.now()}`,
      fase: d.fase,
      rotulo: 'Lámina nueva',
      titulo: 'Escribe aquí',
      bloques: [],
    })
    aplicar(copia)
    setSel(sel + 1)
  }

  const subir = async (file: File) => {
    const fd = new FormData()
    fd.append('imagen', file)
    const r = await subirImagenLamina(fd)
    if (r.error) return setEstado('error')
    editar({ imagen: { ...d.imagen, descripcion: d.imagen?.descripcion ?? 'Tu imagen', url: r.url } })
  }

  if (!d) return null

  return (
    <div className="grid gap-6 lg:grid-cols-[200px_1fr]">
      {/* ── EL CARRIL ── */}
      <ol ref={carril} className="flex max-h-[620px] flex-col gap-2 overflow-y-auto pr-1">
        {laminas.map((l, i) => (
          <li key={l.id}>
            <button
              type="button"
              onClick={() => setSel(i)}
              className={`flex w-full items-center gap-2.5 rounded-lg border px-2 py-2 text-left transition-colors ${
                i === sel
                  ? 'border-salvaje bg-nivel-marca-faint'
                  : 'border-neutral-200 bg-cream hover:border-neutral-300'
              }`}
            >
              <span className="w-5 flex-shrink-0 text-[10.5px] font-bold text-neutral-400">
                {i + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[11.5px] font-semibold text-neutral-800">
                  {enLimpio(l.titulo) || l.rotulo}
                </span>
                <span className="block truncate text-[10px] uppercase tracking-[0.1em] text-neutral-400">
                  {NOMBRE_FASE[l.fase]}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ol>

      <div>
        {/* ── LO QUE VERÁ LA SALA, y donde se edita ── */}
        <BarraLamina
          d={d}
          seleccion={pieza}
          editar={editar}
          alSubir={subir}
          deshacer={deshacer}
          rehacer={rehacer}
          puedeDeshacer={puedeDeshacer}
          puedeRehacer={puedeRehacer}
          marca={marca}
        />
        <div ref={caja} className="overflow-hidden rounded-b-xl border border-neutral-200">
          <div className="relative w-full" style={{ paddingTop: '56.25%' }}>
            <div className="absolute inset-0 overflow-hidden">
              <div
                style={{
                  width: 1280,
                  height: 720,
                  transform: `scale(${ancho ? ancho / 1280 : 0})`,
                  transformOrigin: 'top left',
                }}
              >
                <Lamina
                  d={d}
                  revelados={pasosRevelables(d)}
                  marca={marca}
                  alEscribir={editar}
                  alSeleccionar={setPieza}
                />
              </div>
            </div>
          </div>
        </div>

        <p className="mt-2 text-center text-[11.5px] text-neutral-400">
          Un clic elige una pieza y la arrastras. Dos clics entran a
          escribir. Las flechas del teclado la mueven fina, con
          Mayúsculas a zancadas, y Escape la suelta.
        </p>

        {/* ── IR DE UNA A OTRA ──
            Debajo del visor y separado de lo demás, porque es lo que se
            pulsa veinte veces seguidas mientras se repasa. Con las
            flechas del teclado hace lo mismo. */}
        <div className="mt-3 flex items-center justify-center gap-3">
          <Boton onClick={() => ir(-1)}>← Anterior</Boton>
          <span className="min-w-[70px] text-center text-[12px] tabular-nums text-neutral-500">
            {sel + 1} de {laminas.length}
          </span>
          <Boton onClick={() => ir(1)}>Siguiente →</Boton>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-neutral-200 pt-3">
          <Boton onClick={() => mover(-1)}>Mover arriba</Boton>
          <Boton onClick={() => mover(1)}>Mover abajo</Boton>
          <Boton onClick={duplicar}>Duplicar</Boton>
          <Boton onClick={nueva}>Añadir lámina</Boton>
          <Boton onClick={borrar}>Borrar</Boton>
          <span className="ml-auto text-[11px] text-neutral-400">
            {estado === 'guardando'
              ? 'Guardando…'
              : estado === 'error'
                ? 'No se pudo guardar'
                : 'Guardado'}
          </span>
        </div>

        {/* ── LO QUE NO SE VE EN LA LÁMINA ──
            El titular, el texto, los puntos, la imagen, el fondo y la
            colocación se tocan arriba, sobre la propia lámina. Aquí
            abajo solo queda lo que no se proyecta: tu guion y el prompt
            del mockup. La cifra se escribe también sobre la lámina, que
            es donde se ve: en un panel de abajo salía en todas, hasta
            en la portada, donde no pinta nada. */}
        <div className="mt-5 grid gap-4 rounded-xl border border-neutral-200 bg-cream p-5">
          <p className="text-[15px] font-bold tracking-[-0.01em] text-neutral-900">
            {d.rotulo}
          </p>

          <Campo etiqueta="Tu guion (no se proyecta)">
            <textarea
              rows={3}
              value={d.nota ?? ''}
              onChange={(e) => editar({ nota: e.target.value || undefined })}
              className={`${ENTRADA} resize-y`}
            />
          </Campo>

          {d.mockup && (
            <Campo etiqueta="La imagen de este entregable, la creas tú">
              <textarea
                rows={3}
                value={d.mockup}
                onChange={(e) => editar({ mockup: e.target.value })}
                className={`${ENTRADA} resize-y text-[12.5px]`}
              />
              <button
                type="button"
                onClick={() =>
                  navigator.clipboard.writeText(
                    promptParaChatGPT(d.mockup ?? '', marca.fondo, marca.principal),
                  )
                }
                className="mt-2 rounded-md border border-nivel-marca-light bg-nivel-marca-faint px-3 py-1.5 text-[11.5px] font-bold text-nivel-marca-deep"
              >
                Copiar el prompt
              </button>
              {/* Se copian también las reglas de estilo, que no se
                  guardan en la lámina: así, el día que se aprenda algo
                  nuevo sobre cómo pedir una imagen, lo heredan todas
                  las presentaciones ya hechas. */}
              <p className="mt-2 text-[11.5px] leading-[1.6] text-neutral-500">
                Aquí escribes QUÉ se ve. Al copiar se añaden solas las reglas de
                fondo, color y estilo. Pégalo en ChatGPT y sube la imagen a la
                lámina con «Subir».
              </p>
            </Campo>
          )}
        </div>
      </div>
    </div>
  )
}

function Campo({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-neutral-400">
        {etiqueta}
      </span>
      {children}
    </label>
  )
}

function Boton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-lg border border-neutral-200 bg-off-white px-3 py-1.5 text-[11.5px] font-semibold text-neutral-600 transition-colors hover:border-neutral-300 hover:text-neutral-900"
    >
      {children}
    </button>
  )
}

