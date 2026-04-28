import fs from 'node:fs/promises'
import path from 'node:path'

// Cache en memoria (por proceso) del texto extraído de cada PDF.
// Evita re-parsear un PDF de 4 MB en cada llamada a un prompt.
const cache = new Map<string, string>()

// Límite defensivo: extraemos hasta ~60k caracteres de texto por PDF
// (~15k tokens). Los PDFs del curso son de texto; este corte evita
// que un PDF raro con mucha basura inunde el contexto.
const MAX_CHARS = 60_000

function metodologiaDir(): string {
  return path.join(process.cwd(), 'docs', 'Metodologia', 'PDF METODOLOGIA')
}

async function parsePdf(buffer: Buffer): Promise<string> {
  // pdf-parse v2 — API basada en clase PDFParse. Carga pdfjs-dist por debajo.
  const { PDFParse } = await import('pdf-parse')
  // pdfjs espera Uint8Array o ArrayBuffer. Convertimos a Uint8Array limpio.
  const data = new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength)
  const parser = new PDFParse({ data })
  try {
    const result = await parser.getText()
    return result.text ?? ''
  } finally {
    await parser.destroy().catch(() => {})
  }
}

/**
 * Lee un PDF de docs/Metodologia/PDF METODOLOGIA/ y devuelve su texto.
 * Cachea en memoria. El `filename` debe ser exacto (con emojis y espacios).
 */
export async function readMetodologia(filename: string): Promise<string> {
  const cached = cache.get(filename)
  if (cached) return cached

  const filepath = path.join(metodologiaDir(), filename)

  let buffer: Buffer
  try {
    buffer = await fs.readFile(filepath)
  } catch {
    const available = await listAvailablePdfs()
    throw new Error(
      `No encontré ${filename} en docs/Metodologia/PDF METODOLOGIA/. PDFs disponibles: ${available.join(', ')}`
    )
  }

  const raw = await parsePdf(buffer)
  const text = raw.slice(0, MAX_CHARS).trim()
  cache.set(filename, text)
  return text
}

/** Lee varios PDFs en paralelo y los concatena con encabezados. */
export async function readMetodologiaMulti(
  filenames: readonly string[]
): Promise<string> {
  const texts = await Promise.all(
    filenames.map(async (f) => {
      const t = await readMetodologia(f)
      return `\n\n---\n# Documento: ${f}\n---\n${t}`
    })
  )
  return texts.join('\n')
}

async function listAvailablePdfs(): Promise<string[]> {
  try {
    const entries = await fs.readdir(metodologiaDir())
    return entries.filter((e) => e.toLowerCase().endsWith('.pdf'))
  } catch {
    return []
  }
}

/** Utilidad para tests / warm-up: vacía el caché. */
export function clearMetodologiaCache(): void {
  cache.clear()
}
