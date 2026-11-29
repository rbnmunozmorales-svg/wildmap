'use client'

import { useState } from 'react'
import { Color } from './Color'
import { MARCA_POR_DEFECTO, type MarcaLamina } from './Lamina'
import { huecoDe, plantillaDe, PLANTILLAS, type Plantilla } from '../plantillas'
import type { ClaveCaja, Diapositiva } from '../tipos'

/**
 * Aplica un formato al texto que esté seleccionado dentro de la lámina.
 *
 * Se usa `execCommand`, que es viejo y está marcado como obsoleto, y aun
 * así es lo único que funciona igual en todos los navegadores para poner
 * en negrita un trozo de un texto que se está editando. Lo que deja
 * escrito se limpia después con `sanear`.
 */
function formatear(orden: string, valor?: string) {
  try {
    document.execCommand('styleWithCSS', false, String(orden === 'foreColor'))
    document.execCommand(orden, false, valor)
  } catch {
    // Si el navegador no lo soporta, el texto se queda como estaba.
  }
}

const NOMBRE_PIEZA: Partial<Record<ClaveCaja, string>> = {
  titulo: 'Titular',
  entradilla: 'Entradilla',
  bloques: 'Puntos',
  cifra: 'Cifra',
  apunte: 'Cifra',
  imagen: 'Imagen',
  logo: 'Logo',
  desglose: 'Desglose',
  precios: 'Precios',
}

const NOMBRE_PLANTILLA: Record<Plantilla, string> = {
  centro: 'Frase sola',
  portada: 'Portada',
  'centro-medio': 'Título y mockup',
  lista: 'Lista',
  columnas: 'Título y puntos',
  entregable: 'Entregable',
  banda: 'Título y puntos',
  tarjetas: 'Tres tarjetas',
  historia: 'Historia con foto',
  iconos: 'Cinco en fila',
  caso: 'Caso de éxito',
  desglose: 'Desglose',
  precios: 'Precios',
  garantia: 'Garantía',
}

/**
 * LA BARRA DEL EDITOR.
 *
 * Enseña lo de la pieza que tengas tocada y nada más. Antes estaban los
 * quince mandos a la vez, siempre, aunque catorce no aplicaran a lo que
 * estabas mirando. Eso es lo que hacía que pareciese un editor de hace
 * veinte años: no la falta de botones, el exceso.
 */
export function BarraLamina({
  d,
  seleccion,
  editar,
  alSubir,
  deshacer,
  rehacer,
  puedeDeshacer,
  puedeRehacer,
  marca = MARCA_POR_DEFECTO,
}: {
  d: Diapositiva
  seleccion: ClaveCaja | null
  editar: (c: Partial<Diapositiva>) => void
  alSubir: (f: File) => void
  deshacer: () => void
  rehacer: () => void
  puedeDeshacer: boolean
  puedeRehacer: boolean
  marca?: MarcaLamina
}) {
  const plantilla = plantillaDe(d)
  const hueco = seleccion ? huecoDe(d, seleccion, plantilla) : null
  const esTexto =
    seleccion != null &&
    ['titulo', 'entradilla', 'bloques', 'cifra', 'apunte'].includes(seleccion)

  /** Cambia una propiedad del sitio de la pieza tocada. */
  const ajustar = (c: Partial<{ cuerpo: number; alineacion: 'izquierda' | 'centro' }>) => {
    if (!seleccion || !hueco) return
    editar({ cajas: { ...(d.cajas ?? {}), [seleccion]: { ...hueco, ...c } } })
  }

  const cuerpo = hueco?.cuerpo ?? 24
  const tocadas = Object.keys(d.cajas ?? {}).length

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-t-2xl border border-b-0 border-neutral-200 bg-white px-4 py-2.5">
      <div className="flex items-center gap-1">
        <Flecha titulo="Deshacer  ⌘Z" activa={puedeDeshacer} onClick={deshacer} hacia="izquierda" />
        <Flecha titulo="Rehacer  ⌘⇧Z" activa={puedeRehacer} onClick={rehacer} hacia="derecha" />
      </div>

      <Raya />

      {/* LA PLANTILLA. Es lo que decide dónde va cada cosa, y por eso
          está la primera: cambiarla recoloca la lámina entera. */}
      <label className="flex items-center gap-2">
        <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-neutral-400">
          Diseño
        </span>
        <select
          value={plantilla}
          onChange={(e) => editar({ plantilla: e.target.value as Plantilla, cajas: undefined })}
          className="h-8 rounded-lg border border-neutral-200 bg-off-white px-2 text-[12px] font-semibold text-neutral-700"
        >
          {(Object.keys(PLANTILLAS) as Plantilla[]).map((p) => (
            <option key={p} value={p}>
              {NOMBRE_PLANTILLA[p]}
            </option>
          ))}
        </select>
      </label>

      <div className="flex items-center gap-1.5">
        {(
          [
            ['claro', 'Fondo claro'],
            ['oscuro', 'Fondo oscuro'],
          ] as const
        ).map(([v, ayuda]) => (
          <Boton
            key={v}
            activo={d.fondo === v}
            titulo={`${ayuda}. Vuelve a pulsar para dejarlo automático.`}
            onClick={() => editar({ fondo: d.fondo === v ? undefined : v })}
          >
            <span
              className="block h-3.5 w-3.5 rounded-full border border-black/15"
              style={{ background: v === 'claro' ? '#FBF9F5' : '#16211F' }}
            />
          </Boton>
        ))}
      </div>

      {tocadas > 0 && (
        <button
          type="button"
          title="Devuelve todas las piezas al sitio que les da el diseño"
          onClick={() => editar({ cajas: undefined })}
          className="h-8 rounded-lg border border-neutral-200 bg-off-white px-3 text-[12px] font-semibold text-neutral-600 hover:border-neutral-300"
        >
          Recolocar
        </button>
      )}

      {/* ── LO DE LA PIEZA TOCADA ── */}
      {seleccion && (
        <>
          <Raya />
          <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-nivel-marca-deep">
            {NOMBRE_PIEZA[seleccion] ?? seleccion}
          </span>
        </>
      )}

      {esTexto && (
        <>
          <div className="flex items-center gap-1">
            <Boton activo={false} titulo="Negrita  ⌘B" onClick={() => formatear('bold')} sinFoco>
              <span className="text-[13px] font-bold">B</span>
            </Boton>
            <Boton activo={false} titulo="Cursiva  ⌘I" onClick={() => formatear('italic')} sinFoco>
              <span className="font-serif text-[13px] italic">I</span>
            </Boton>
            <Color marca={marca} aplicar={(c) => formatear('foreColor', c)} />
          </div>

          <div className="flex items-center gap-1">
            <Boton
              activo={false}
              titulo="Más pequeño"
              onClick={() => ajustar({ cuerpo: Math.max(10, Math.round(cuerpo * 0.88)) })}
            >
              <span className="text-[11px] font-bold">A−</span>
            </Boton>
            <span className="min-w-[2.2rem] text-center text-[11.5px] tabular-nums text-neutral-500">
              {cuerpo}
            </span>
            <Boton
              activo={false}
              titulo="Más grande"
              onClick={() => ajustar({ cuerpo: Math.min(140, Math.round(cuerpo * 1.14)) })}
            >
              <span className="text-[13px] font-bold">A+</span>
            </Boton>
          </div>

          <div className="flex items-center gap-1">
            {(
              [
                ['izquierda', 'A la izquierda'],
                ['centro', 'Centrado'],
              ] as const
            ).map(([v, ayuda]) => (
              <Boton
                key={v}
                activo={(hueco?.alineacion ?? 'izquierda') === v}
                titulo={ayuda}
                onClick={() => ajustar({ alineacion: v })}
              >
                <Rayas centrado={v === 'centro'} />
              </Boton>
            ))}
          </div>
        </>
      )}

      {seleccion === 'bloques' && (
        <div className="flex items-center gap-1">
          {(
            [
              ['raya', '—'],
              ['punto', '•'],
              ['check', '✓'],
              ['cruz', '✕'],
            ] as const
          ).map(([v, icono]) => (
            <Boton
              key={v}
              activo={(d.vinetas ?? 'raya') === v}
              titulo={`Marcar los puntos con ${icono}`}
              onClick={() => editar({ vinetas: v })}
            >
              <span className="text-[13px]">{icono}</span>
            </Boton>
          ))}
        </div>
      )}

      {/* AÑADIR UNA IMAGEN A UNA LÁMINA QUE NO LA TIENE.
          Los mandos de la imagen solo salen cuando tocas la imagen, y
          eso deja sin salida a las láminas que no llevan ninguna: no
          hay nada que tocar. Este botón es esa salida. */}
      {!d.imagen && (
        <label className="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-neutral-200 bg-off-white px-3 text-[12px] font-semibold text-neutral-600 hover:border-neutral-300">
          + Imagen
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) alSubir(f)
            }}
          />
        </label>
      )}

      {seleccion === 'imagen' && (
        <div className="flex items-center gap-1.5">
          <label className="flex h-8 cursor-pointer items-center rounded-lg border border-neutral-200 bg-off-white px-3 text-[12px] font-semibold text-neutral-600 hover:border-neutral-300">
            {d.imagen?.url ? 'Cambiar' : 'Subir'}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) alSubir(f)
              }}
            />
          </label>
          {d.imagen?.url && (
            <>
              <Boton
                activo={d.imagen.entera !== false}
                titulo="Entera: se ve completa, sin recortar. Es lo que quiere un mockup."
                onClick={() =>
                  editar({ imagen: { ...d.imagen!, entera: d.imagen!.entera === false } })
                }
              >
                <span className="text-[10.5px] font-bold">1:1</span>
              </Boton>
              <Boton
                activo={d.imagen.modo === 'fondo'}
                titulo="De fondo, a sangre, con el texto encima"
                onClick={() =>
                  editar({
                    imagen: {
                      ...d.imagen!,
                      modo: d.imagen!.modo === 'fondo' ? undefined : 'fondo',
                    },
                  })
                }
              >
                <span className="block h-3.5 w-5 rounded-[2px] bg-neutral-400" />
              </Boton>
              <Boton
                activo={false}
                titulo="Quitar la imagen"
                onClick={() => editar({ imagen: { ...d.imagen!, url: undefined } })}
              >
                ×
              </Boton>
            </>
          )}
        </div>
      )}

      {!seleccion && (
        <span className="ml-auto text-[11.5px] text-neutral-400">
          Toca una pieza de la lámina para cambiarla
        </span>
      )}
    </div>
  )
}

function Raya() {
  return <span aria-hidden className="h-5 w-px bg-neutral-200" />
}

function Rayas({ centrado }: { centrado: boolean }) {
  return (
    <span className="flex w-4 flex-col gap-[3px]">
      <span className="h-[2px] w-full rounded bg-current" />
      <span
        className={`h-[2px] rounded bg-current ${centrado ? 'mx-auto w-2.5' : 'w-2.5'}`}
      />
      <span className="h-[2px] w-full rounded bg-current" />
    </span>
  )
}

function Flecha({
  titulo,
  activa,
  onClick,
  hacia,
}: {
  titulo: string
  activa: boolean
  onClick: () => void
  hacia: 'izquierda' | 'derecha'
}) {
  return (
    <button
      type="button"
      title={titulo}
      onClick={onClick}
      disabled={!activa}
      className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-600 transition-colors hover:bg-neutral-100 disabled:opacity-25"
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
        <path
          d={
            hacia === 'izquierda'
              ? 'M9 14 4 9l5-5 M4 9h9a6 6 0 0 1 0 12h-3'
              : 'M15 14l5-5-5-5 M20 9h-9a6 6 0 0 0 0 12h3'
          }
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  )
}

function Boton({
  activo,
  titulo,
  onClick,
  children,
  sinFoco,
}: {
  activo: boolean
  titulo: string
  onClick: () => void
  children: React.ReactNode
  sinFoco?: boolean
}) {
  const [, forzar] = useState(0)
  return (
    <button
      type="button"
      title={titulo}
      onMouseDown={sinFoco ? (e) => e.preventDefault() : undefined}
      onClick={() => {
        onClick()
        forzar((n) => n + 1)
      }}
      className={`flex h-8 min-w-8 items-center justify-center rounded-lg px-2 transition-colors ${
        activo
          ? 'bg-nivel-marca-faint text-nivel-marca-deep ring-1 ring-nivel-marca-light'
          : 'text-neutral-600 hover:bg-neutral-100'
      }`}
    >
      {children}
    </button>
  )
}
