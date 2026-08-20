import type { ReactNode } from 'react'

interface Props {
  text: string
}

/**
 * Renderer mínimo de markdown para los bloques de oferta.
 *
 * Maneja:
 *  - `# H1` inicial: se descarta (es redundante con el header del block).
 *  - `## H2` y `### H3`: se renderizan como subtítulos.
 *  - `**bold**` inline.
 *  - `*italic*` inline (sin colisionar con `**`).
 *  - Saltos de párrafo (línea en blanco entre bloques).
 *  - `- ` o `• ` al inicio de línea: lista con bullet.
 */
export function BlockMarkdown({ text }: Props) {
  if (!text) return null

  const lines = text.split('\n')
  // Drop leading empty lines + un único H1 al principio (es el título)
  while (lines.length && !lines[0]?.trim()) lines.shift()
  if (lines[0]?.match(/^#\s+/)) {
    lines.shift()
    while (lines.length && !lines[0]?.trim()) lines.shift()
  }

  const blocks = groupBlocks(lines)

  return (
    <div className="block-text space-y-3">
      {blocks.map((b, i) => renderBlock(b, i))}
    </div>
  )
}

type Block =
  | { kind: 'h2'; text: string }
  | { kind: 'h3'; text: string }
  | { kind: 'p'; lines: string[] }
  | { kind: 'ul'; items: string[] }

function groupBlocks(lines: string[]): Block[] {
  const blocks: Block[] = []
  let current: Block | null = null

  const flush = () => {
    if (current) blocks.push(current)
    current = null
  }

  for (const raw of lines) {
    const line = raw.trimEnd()
    if (!line.trim()) {
      flush()
      continue
    }
    const h2 = line.match(/^##\s+(.*)$/)
    const h3 = line.match(/^###\s+(.*)$/)
    const li = line.match(/^[\-•]\s+(.*)$/)

    if (h3) {
      flush()
      blocks.push({ kind: 'h3', text: h3[1] })
    } else if (h2) {
      flush()
      blocks.push({ kind: 'h2', text: h2[1] })
    } else if (li) {
      if (current?.kind !== 'ul') {
        flush()
        current = { kind: 'ul', items: [] }
      }
      current.items.push(li[1])
    } else {
      if (current?.kind !== 'p') {
        flush()
        current = { kind: 'p', lines: [] }
      }
      current.lines.push(line)
    }
  }
  flush()
  return blocks
}

function renderBlock(b: Block, key: number): ReactNode {
  if (b.kind === 'h2') {
    return (
      <h3
        key={key}
        className="mt-1 text-[15px] font-bold uppercase tracking-upper text-salvaje-deep"
      >
        {renderInline(b.text)}
      </h3>
    )
  }
  if (b.kind === 'h3') {
    return (
      <h4 key={key} className="text-[13px] font-bold text-neutral-900">
        {renderInline(b.text)}
      </h4>
    )
  }
  if (b.kind === 'ul') {
    return (
      <ul key={key} className="space-y-1.5 pl-1">
        {b.items.map((it, i) => (
          <li key={i} className="flex items-start gap-2">
            <span className="mt-2 block h-1 w-1 flex-shrink-0 rounded-full bg-salvaje" />
            <span>{renderInline(it)}</span>
          </li>
        ))}
      </ul>
    )
  }
  // párrafo: lineas internas separadas por <br>
  return (
    <p key={key}>
      {b.lines.map((ln, i) => (
        <span key={i}>
          {renderInline(ln)}
          {i < b.lines.length - 1 && <br />}
        </span>
      ))}
    </p>
  )
}

/** `**bold**` y `*italic*` (sin colisionar con `**`). */
function renderInline(text: string): ReactNode {
  const tokens = text.split(/(\*\*[^*]+\*\*)/g)
  return tokens.map((tok, i) => {
    if (tok.startsWith('**') && tok.endsWith('**')) {
      return <strong key={i}>{tok.slice(2, -2)}</strong>
    }
    // Italic: *texto* (no `**`)
    const subTokens = tok.split(/(\*[^*]+\*)/g)
    return subTokens.map((sub, j) => {
      if (sub.startsWith('*') && sub.endsWith('*') && sub.length > 2) {
        return <em key={`${i}-${j}`}>{sub.slice(1, -1)}</em>
      }
      return sub
    })
  })
}
