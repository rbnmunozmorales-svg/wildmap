'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { importLeadsFromRows } from '../services/leadsService'

interface Props {
  open: boolean
  onClose: () => void
}

type FieldKey = 'full_name' | 'email' | 'phone' | 'notes' | 'skip'

const FIELD_LABELS: Record<FieldKey, string> = {
  full_name: 'Nombre completo',
  email: 'Email',
  phone: 'Teléfono',
  notes: 'Notas',
  skip: '— Ignorar columna',
}

const REQUIRED: FieldKey[] = ['full_name', 'email']

interface ParsedCsv {
  headers: string[]
  rows: string[][]
}

/**
 * Wizard de importación CSV en 3 pasos, clon UX de GoHighLevel:
 *
 *   1. Upload      — drag & drop o file input. Parsea cabecera + 5 filas preview.
 *   2. Mapping     — para cada columna detectada, selector con campos del CRM.
 *                    Auto-mapping inteligente por nombre de cabecera.
 *   3. Confirm     — resumen (X filas, Y mapeadas, opcional tag). Ejecuta upsert.
 *
 * Soporta CSV simple (RFC 4180-lite). Para Excel el usuario exporta a CSV.
 */
export function ImportLeadsWizard({ open, onClose }: Props) {
  const router = useRouter()
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [file, setFile] = useState<File | null>(null)
  const [parsed, setParsed] = useState<ParsedCsv | null>(null)
  const [mapping, setMapping] = useState<FieldKey[]>([])
  const [tag, setTag] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const [result, setResult] = useState<{
    inserted: number
    skipped: number
  } | null>(null)

  function reset() {
    setStep(1)
    setFile(null)
    setParsed(null)
    setMapping([])
    setTag('')
    setError(null)
    setResult(null)
  }

  function handleClose() {
    reset()
    onClose()
  }

  async function handleFile(f: File) {
    setError(null)
    setFile(f)
    if (f.size > 5 * 1024 * 1024) {
      setError('Archivo demasiado grande (máx 5 MB)')
      return
    }
    try {
      const text = await f.text()
      const csv = parseCsv(text)
      if (csv.headers.length === 0) {
        setError('CSV vacío o sin cabeceras')
        return
      }
      setParsed(csv)
      setMapping(csv.headers.map(autoMapHeader))
      setStep(2)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo leer el archivo')
    }
  }

  function confirmImport() {
    if (!parsed) return
    const indexes: Record<FieldKey, number | null> = {
      full_name: null,
      email: null,
      phone: null,
      notes: null,
      skip: null,
    }
    mapping.forEach((m, i) => {
      if (m !== 'skip') indexes[m] = i
    })
    if (indexes.full_name === null || indexes.email === null) {
      setError('Tienes que mapear las columnas Nombre y Email')
      return
    }
    const rows = parsed.rows
      .map((row) => ({
        full_name: (row[indexes.full_name!] ?? '').trim(),
        email: (row[indexes.email!] ?? '').trim(),
        phone:
          indexes.phone !== null ? (row[indexes.phone] ?? '').trim() : undefined,
        notes:
          indexes.notes !== null ? (row[indexes.notes] ?? '').trim() : undefined,
      }))
      .filter((r) => r.full_name && r.email && /\S+@\S+\.\S+/.test(r.email))

    if (rows.length === 0) {
      setError('No hay filas válidas (faltan Nombre o Email)')
      return
    }

    startTransition(async () => {
      const res = await importLeadsFromRows({ rows, tag: tag.trim() || undefined })
      if (!res.success) {
        setError(res.error ?? 'Error en la importación')
        return
      }
      setResult({ inserted: res.inserted ?? 0, skipped: res.skipped ?? 0 })
      setStep(3)
      router.refresh()
    })
  }

  if (!open) return null

  return (
    <>
      <div onClick={handleClose} className="fixed inset-0 z-40 bg-black/30 backdrop-blur-[2px]" />
      <aside className="fixed right-0 top-0 z-50 flex h-screen w-full max-w-[680px] flex-col overflow-hidden bg-cream shadow-[-8px_0_32px_rgba(0,0,0,0.12)]">
        <header className="flex items-center justify-between border-b border-neutral-200 px-6 py-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-salvaje-mid">
              Paso {result ? '✓' : step} / 3
            </p>
            <h2 className="text-[18px] font-black text-salvaje-deep">
              {result ? 'Importación completada' : step === 1 ? 'Subir CSV' : step === 2 ? 'Mapear columnas' : 'Confirmar'}
            </h2>
          </div>
          <button
            onClick={handleClose}
            className="flex h-8 w-8 items-center justify-center rounded-md text-[16px] text-neutral-500 hover:bg-sand"
          >
            ✕
          </button>
        </header>

        {/* Stepper visual */}
        <div className="flex items-center gap-2 border-b border-neutral-200 px-6 py-2.5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="flex flex-1 items-center gap-2">
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-black ${
                  step >= n || result
                    ? 'bg-salvaje-deep text-cream'
                    : 'border border-neutral-200 bg-cream text-neutral-400'
                }`}
              >
                {n}
              </span>
              <span
                className={`text-[11px] font-bold uppercase tracking-[0.06em] ${
                  step >= n || result ? 'text-salvaje-deep' : 'text-neutral-300'
                }`}
              >
                {n === 1 ? 'Subir' : n === 2 ? 'Mapear' : 'Confirmar'}
              </span>
              {n < 3 && <span className="flex-1 border-t border-dashed border-neutral-200" />}
            </div>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {error && (
            <div className="mb-4 rounded-[10px] border border-status-red/30 bg-status-red-bg px-3 py-2 text-[12px] text-status-red">
              {error}
            </div>
          )}

          {/* ─── Paso 1: Upload ─── */}
          {step === 1 && !result && (
            <div>
              <p className="mb-4 text-[13px] text-neutral-700">
                Sube un archivo <strong>CSV</strong> con tus contactos. La primera fila debe ser
                la cabecera (Nombre, Email, Teléfono…). Si tu archivo es Excel, expórtalo a
                CSV antes.
              </p>
              <DropZone onFile={handleFile} />
              <details className="mt-4 rounded-[10px] border border-neutral-200 bg-off-white p-3 text-[12px]">
                <summary className="cursor-pointer font-bold text-neutral-700">
                  Formato de ejemplo
                </summary>
                <pre className="mt-2 overflow-x-auto rounded-md bg-sand p-2 font-mono text-[11px] text-neutral-700">
{`Nombre,Email,Teléfono,Notas
Ana López,ana@example.com,+34 600 111 222,Lead caliente
Marcos Ruiz,marcos@ex.com,+34 600 333 444,
…`}
                </pre>
              </details>
            </div>
          )}

          {/* ─── Paso 2: Mapping ─── */}
          {step === 2 && parsed && !result && (
            <div>
              <p className="mb-4 text-[13px] text-neutral-700">
                Empareja las columnas de tu archivo con los campos del CRM. Las columnas
                obligatorias son <strong>Nombre</strong> y <strong>Email</strong>.
              </p>
              <div className="mb-4 grid grid-cols-[1fr_24px_1fr] gap-2.5 rounded-[10px] border border-neutral-200 bg-off-white p-3">
                <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-neutral-400">
                  Tu CSV
                </span>
                <span />
                <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-neutral-400">
                  Campo CRM
                </span>
                {parsed.headers.map((h, i) => (
                  <div key={i} className="contents">
                    <div className="rounded-[8px] border border-neutral-200 bg-cream px-2.5 py-1.5 text-[12.5px] font-mono text-neutral-700">
                      {h || `(col ${i + 1})`}
                    </div>
                    <span className="self-center text-center text-neutral-300">→</span>
                    <select
                      value={mapping[i]}
                      onChange={(e) => {
                        const next = [...mapping]
                        next[i] = e.target.value as FieldKey
                        setMapping(next)
                      }}
                      className="rounded-[8px] border border-neutral-200 bg-cream px-2.5 py-1.5 text-[12.5px] focus:border-salvaje-deep focus:outline-none"
                    >
                      {(Object.keys(FIELD_LABELS) as FieldKey[]).map((k) => (
                        <option key={k} value={k}>
                          {FIELD_LABELS[k]}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>

              <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.1em] text-neutral-400">
                Vista previa (primeras 5 filas)
              </p>
              <div className="mb-4 overflow-x-auto rounded-[10px] border border-neutral-200 bg-cream">
                <table className="w-full text-[11.5px]">
                  <thead className="bg-sand">
                    <tr>
                      {parsed.headers.map((h, i) => (
                        <th key={i} className="border-b border-neutral-200 px-2.5 py-1.5 text-left font-bold text-neutral-500">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {parsed.rows.slice(0, 5).map((row, ri) => (
                      <tr key={ri} className="border-b border-neutral-200 last:border-0">
                        {row.map((cell, ci) => (
                          <td key={ci} className="px-2.5 py-1.5 text-neutral-700">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <label className="block">
                <span className="mb-1 block text-[10px] font-bold uppercase tracking-[0.1em] text-neutral-400">
                  Aplicar etiqueta a todos (opcional)
                </span>
                <input
                  type="text"
                  value={tag}
                  onChange={(e) => setTag(e.target.value)}
                  placeholder="Ej: import-marzo-2026"
                  className="w-full rounded-[10px] border border-neutral-200 bg-cream px-2.5 py-2 text-[12.5px] focus:border-salvaje-deep focus:outline-none"
                />
              </label>
            </div>
          )}

          {/* ─── Paso 3 / Resultado ─── */}
          {result && (
            <div className="rounded-[14px] border border-status-green/30 bg-status-green-bg p-5">
              <div className="mb-2 text-[24px]">✓</div>
              <h3 className="text-[18px] font-black text-status-green">
                {result.inserted} leads importados
              </h3>
              {result.skipped > 0 && (
                <p className="mt-1 text-[12.5px] text-neutral-700">
                  {result.skipped} fila(s) omitidas por email duplicado.
                </p>
              )}
            </div>
          )}
        </div>

        <footer className="flex items-center justify-between gap-2 border-t border-neutral-200 px-6 py-3">
          {!result && step === 2 && (
            <button
              type="button"
              onClick={() => {
                setStep(1)
                setParsed(null)
              }}
              className="rounded-md border border-neutral-200 bg-cream px-3 py-2 text-[12px] font-bold text-neutral-700 hover:border-salvaje-deep"
            >
              ← Volver
            </button>
          )}
          <span />
          {!result ? (
            <button
              type="button"
              onClick={step === 2 ? confirmImport : undefined}
              disabled={step !== 2 || isPending}
              className="rounded-md bg-salvaje-deep px-4 py-2 text-[12px] font-bold text-cream hover:bg-salvaje-mid disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isPending ? 'Importando…' : step === 1 ? 'Sube un CSV…' : 'Importar leads'}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleClose}
              className="rounded-md bg-salvaje-deep px-4 py-2 text-[12px] font-bold text-cream hover:bg-salvaje-mid"
            >
              Cerrar
            </button>
          )}
        </footer>
      </aside>
    </>
  )
}

// ─── Drop zone ──────────────────────────────────────────────────────────────

function DropZone({ onFile }: { onFile: (f: File) => void }) {
  const [hover, setHover] = useState(false)
  return (
    <label
      onDragOver={(e) => {
        e.preventDefault()
        setHover(true)
      }}
      onDragLeave={() => setHover(false)}
      onDrop={(e) => {
        e.preventDefault()
        setHover(false)
        const f = e.dataTransfer.files?.[0]
        if (f) onFile(f)
      }}
      className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[14px] border-2 border-dashed py-12 transition-colors ${
        hover
          ? 'border-salvaje-deep bg-salvaje-faint'
          : 'border-neutral-200 bg-off-white hover:border-salvaje-mid'
      }`}
    >
      <span className="text-[32px]">↑</span>
      <p className="text-[14px] font-bold text-neutral-700">
        Arrastra tu CSV o pulsa para subir
      </p>
      <p className="text-[11px] text-neutral-400">Hasta 5 MB · UTF-8</p>
      <input
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) onFile(f)
        }}
      />
    </label>
  )
}

// ─── CSV parser mínimo ──────────────────────────────────────────────────────

/**
 * Parser RFC 4180-lite. Soporta:
 *   - Comillas dobles para escape de comas/saltos de línea internos.
 *   - "" → " dentro de campo entrecomillado.
 *   - Detección de delimitador entre `,` y `;` (autodetect mirando 1ª línea).
 */
function parseCsv(text: string): ParsedCsv {
  // Normalizar saltos de línea
  const t = text.replace(/\r\n?/g, '\n').replace(/^﻿/, '')
  if (!t.trim()) return { headers: [], rows: [] }

  // Autodetectar delimitador (ojo a comillas)
  const firstLine = t.split('\n', 1)[0] ?? ''
  const numCommas = (firstLine.match(/,/g) ?? []).length
  const numSemis = (firstLine.match(/;/g) ?? []).length
  const delim = numSemis > numCommas ? ';' : ','

  const out: string[][] = []
  let row: string[] = []
  let cur = ''
  let inQuotes = false
  for (let i = 0; i < t.length; i++) {
    const c = t[i]
    if (inQuotes) {
      if (c === '"') {
        if (t[i + 1] === '"') {
          cur += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        cur += c
      }
    } else {
      if (c === '"') {
        inQuotes = true
      } else if (c === delim) {
        row.push(cur)
        cur = ''
      } else if (c === '\n') {
        row.push(cur)
        out.push(row)
        row = []
        cur = ''
      } else {
        cur += c
      }
    }
  }
  if (cur.length > 0 || row.length > 0) {
    row.push(cur)
    out.push(row)
  }

  const [headerRow, ...dataRows] = out
  return {
    headers: (headerRow ?? []).map((h) => h.trim()),
    rows: dataRows.filter((r) => r.some((c) => c.trim().length > 0)),
  }
}

/** Heurística simple: detecta el campo CRM por el nombre de la cabecera. */
function autoMapHeader(h: string): FieldKey {
  const k = h.toLowerCase().trim()
  if (/^(nombre|name|full[\s_]?name|contacto)/i.test(k)) return 'full_name'
  if (/^(email|e-?mail|correo)/i.test(k)) return 'email'
  if (/^(tel|phone|móvil|movil|whatsapp)/i.test(k)) return 'phone'
  if (/^(notas|note|comentario)/i.test(k)) return 'notes'
  return 'skip'
}
