'use client'

import { useCallback, useState, useTransition } from 'react'
import {
  textoDelEstado,
  useGuardadoSolo,
} from '@/shared/hooks/useGuardadoSolo'
import {
  regenerateOfertaBlock,
  saveOfertaBlock,
  sugerirVentaBlock,
  type OfertaBlock,
} from '../services/ofertaService'
import { BlockMarkdown } from './BlockMarkdown'

/**
 * Bloques que SIEMPRE deben mostrarse como una sola línea.
 *  · `headline`        — titular principal (1 línea exacta)
 *  · `nombre_evento`   — nombre del evento (2-6 palabras, 1 línea)
 *
 * El bloque `cta` permite hasta 2 líneas (botón + microcopy debajo) por
 * convención de la persistencia: el server guarda `${texto_boton}\n\n${microcopy}`.
 */
const SINGLE_LINE_BLOCKS = new Set<OfertaBlock>(['headline', 'nombre_evento'])
const MAX_LINES_BLOCKS: Partial<Record<OfertaBlock, number>> = {
  cta: 2,
}

/**
 * Toma SOLO las primeras N líneas no vacías y descarta análisis/validación
 * que la IA pueda haber añadido al final del campo. Es el mismo extractor
 * que vive en el prompt de headline pero aplicado al render — defensa de
 * profundidad para datos que ya están en BD desde antes del fix.
 */
function sanitizeShortField(text: string, maxLines = 1): string {
  if (!text) return ''
  const lines = text.split(/\r?\n/)
  const out: string[] = []
  for (const raw of lines) {
    const cleaned = raw
      .trim()
      .replace(/^\*{0,2}(titular|headline|t[ií]tulo|hook|cta|nombre|texto)\s*:\*{0,2}\s*/i, '')
      .replace(/^[-•*]\s+/, '')
      .replace(/^["'`«»]+|["'`«»]+$/g, '')
      .trim()
    if (!cleaned) continue
    // Descartar líneas de análisis/validación interna
    if (/^#{1,6}\s/.test(cleaned)) continue
    if (
      /^(validaci[óo]n|elementos\s+clave|an[áa]lisis|auto[- ]check|notas?|checklist|justificaci[óo]n|reasoning|por qu[eé])\b/i.test(
        cleaned
      )
    )
      continue
    if (/^[-✓✗•]\s/.test(cleaned)) continue
    out.push(cleaned)
    if (out.length >= maxLines) break
  }
  return out.join('\n')
}

interface Props {
  launchId: string
  /** El ancla a la que salta el aviso del final de la página. */
  ancla: string
  block: OfertaBlock
  title: string
  description: string
  initialValue: string
  number?: number
  /** true si el paso todavia no tiene generador de IA propio. */
  sinIA?: boolean
  /** true en los pasos que no llevan boton de bajar a tierra. */
  sinSugerencia?: boolean
}

/**
 * Tarjeta editorial de bloque (estilo wilds_launch_mi_lanzamiento.html):
 * header rosa-salvaje con badge numerado + pill de longitud, body con
 * line-height holgada, footer con act-btn outline + AI button.
 */
export function OfertaBlockCard({
  launchId,
  ancla,
  block,
  title,
  description,
  initialValue,
  number,
  sinIA,
  sinSugerencia,
}: Props) {
  const [value, setValue] = useState(initialValue)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(initialValue)
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  // La IA propone, nunca escribe. Aqui vive la propuesta hasta que el
  // usuario la acepta o la descarta.
  const [sugerencia, setSugerencia] = useState<string | null>(null)

  /**
   * GUARDA SOLO MIENTRAS ESCRIBE.
   *
   * Antes esto solo pasaba al pulsar Guardar. Quien escribía su oferta
   * y cambiaba de módulo sin pulsarlo lo perdía entero, y pasó de
   * verdad: una clienta rellenó los once pasos y se quedó sin nada.
   */
  const escribirEnLaBase = useCallback(
    async (texto: string) => {
      const res = await saveOfertaBlock(launchId, block, texto)
      if (res.success) {
        setValue(texto)
        return { ok: true as const }
      }
      return { ok: false as const, error: res.error ?? 'Error al guardar' }
    },
    [launchId, block],
  )

  const solo = useGuardadoSolo({
    valor: draft,
    guardado: value,
    guardar: escribirEnLaBase,
    activo: editing,
  })

  /** El botón sigue, y además cierra el editor. */
  function save() {
    setError(null)
    startTransition(async () => {
      const res = await saveOfertaBlock(launchId, block, draft)
      if (res.success) {
        setValue(draft)
        setEditing(false)
      } else {
        setError(res.error ?? 'Error al guardar')
      }
    })
  }

  /**
   * Coge lo escrito y lo baja a tierra.
   *
   * Distinto de `regenerate`, que escribe de cero: aqui la IA parte de
   * SU texto y lo traduce de caracteristica a deseo.
   */
  function bajarATierra() {
    setError(null)
    setSugerencia(null)
    startTransition(async () => {
      const res = await sugerirVentaBlock(launchId, block, draft || value)
      if (!res.success || !res.texto) {
        setError(res.error ?? 'Error al generar')
        return
      }
      setSugerencia(res.texto)
    })
  }

  function regenerate() {
    setError(null)
    setSugerencia(null)
    startTransition(async () => {
      const res = await regenerateOfertaBlock(launchId, block)
      if (!res.success || !res.texto) {
        setError(res.error ?? 'Error al generar')
        return
      }
      setSugerencia(res.texto)
    })
  }

  /** Acepta la sugerencia: ahora si se guarda, y no antes. */
  function aceptarSugerencia() {
    if (!sugerencia) return
    setError(null)
    startTransition(async () => {
      const res = await saveOfertaBlock(launchId, block, sugerencia)
      if (res.success) {
        setValue(sugerencia)
        setDraft(sugerencia)
        setSugerencia(null)
      } else {
        setError(res.error ?? 'Error al guardar')
      }
    })
  }

  // Defensa de profundidad: para campos cortos sanitizamos en el render.
  // Si el valor en BD trae análisis/validación de IA antigua, solo se ve
  // la primera línea útil (o las 2 primeras para CTA).
  const maxLinesForBlock =
    MAX_LINES_BLOCKS[block] ?? (SINGLE_LINE_BLOCKS.has(block) ? 1 : null)
  const displayValue =
    maxLinesForBlock != null ? sanitizeShortField(value, maxLinesForBlock) : value

  const isEmpty = !displayValue || displayValue.trim().length === 0

  return (
    <article id={ancla} className="block-card scroll-mt-24">
      <header className="block-head">
        <div className="flex items-start gap-2.5">
          {number != null && <span className="block-num">{number}</span>}
          <div className="min-w-0">
            <span className="block-name">{title}</span>
            <p className="mt-1 text-[12px] font-normal normal-case leading-[1.5] tracking-normal text-nivel-marca-light">
              {description}
            </p>
          </div>
        </div>
      </header>

      {sugerencia && (
        <div className="border-b border-nivel-marca-light/40 bg-nivel-marca-faint px-5 py-4">
          <div className="mb-2 flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-nivel-marca-deep">
              ✦ Sugerencia de la IA
            </span>
          </div>

          <p className="whitespace-pre-line text-[14px] leading-[1.7] text-neutral-900">
            {sugerencia}
          </p>

          <p className="mt-2.5 text-[11.5px] text-neutral-600">
            Tu texto no se ha tocado. Solo se cambia si aceptas.
          </p>

          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={aceptarSugerencia}
              disabled={isPending}
              className="rounded-md bg-nivel-marca-deep px-3.5 py-2 text-[13px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {isPending ? 'Guardando…' : 'Aceptar'}
            </button>
            <button
              type="button"
              onClick={() => setSugerencia(null)}
              className="rounded-md border border-neutral-300 bg-white px-3.5 py-2 text-[13px] font-semibold text-neutral-700 transition-colors hover:bg-neutral-50"
            >
              Descartar
            </button>
          </div>
        </div>
      )}

      <div className="block-body">
        {editing ? (
          <div className="space-y-2">
            <textarea
              rows={6}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={solo.guardarYa}
              className="block w-full resize-y rounded-sm border border-neutral-200 bg-off-white px-3 py-2 text-[14px] leading-[1.75] text-neutral-900 focus:border-salvaje focus:bg-white focus:outline-none focus:ring-1 focus:ring-salvaje"
            />
            <div className="flex items-center justify-end gap-2">
              {/* Se guarda solo, y se ve que se guarda. Un guardado
                  invisible no tranquiliza a nadie. */}
              <span
                className={`mr-auto text-[12px] ${solo.estado === 'error' ? 'text-[#8c2b1f]' : 'text-neutral-400'}`}
              >
                {solo.error ?? textoDelEstado(solo.estado)}
              </span>
              <button
                type="button"
                onClick={() => {
                  // Para campos cortos, abrimos el editor con el valor sanitizado
              // (sin la basura de "Validación interna" si la había). Para los
              // bloques largos seguimos con el value original.
              setDraft(displayValue)
                  setEditing(false)
                }}
                className="act-btn"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={save}
                disabled={isPending}
                className="btn-primary btn-sm"
              >
                {isPending ? 'Guardando…' : 'Guardar'}
              </button>
            </div>
          </div>
        ) : isEmpty ? (
          <p className="text-[13px] italic text-neutral-400">
            {sinIA
              ? 'Todavía vacío. Escríbelo tú con "Editar manual".'
              : 'Todavía vacío. Escríbelo tú o genéralo con IA.'}
          </p>
        ) : (
          <BlockMarkdown text={displayValue} />
        )}

        {error && <p className="mt-2 text-[12px] text-status-red">{error}</p>}
      </div>

      {!editing && (
        <footer className="block-foot">
          <button
            type="button"
            onClick={() => {
              // Para campos cortos, abrimos el editor con el valor sanitizado
              // (sin la basura de "Validación interna" si la había). Para los
              // bloques largos seguimos con el value original.
              setDraft(displayValue)
              setEditing(true)
            }}
            className="act-btn"
          >
            Editar manual
          </button>
          {!sinSugerencia && (
            <button
              type="button"
              onClick={bajarATierra}
              disabled={isPending}
              className="act-btn act-btn-ai min-w-[11rem]"
              title="Coge lo que has escrito y lo traduce a lo que tu cliente de verdad quiere"
            >
              {isPending ? '✦ Pensando…' : '✦ Sugerencia con IA'}
            </button>
          )}
          {!sinIA && sinSugerencia && (
            <button
              type="button"
              onClick={regenerate}
              disabled={isPending}
              className="act-btn act-btn-ai min-w-[9.5rem]"
            >
              {isPending ? '✦ Pensando…' : '✦ Generar con IA'}
            </button>
          )}
        </footer>
      )}
    </article>
  )
}
