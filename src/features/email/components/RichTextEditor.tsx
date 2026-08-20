'use client'

import { useEffect, useState } from 'react'

interface Props {
  value: string
  onChange: (html: string) => void
  placeholder?: string
}

/**
 * Editor de texto del cuerpo del email / guión del slide.
 *
 * MVP: textarea sin dependencias externas (antes usaba TipTap pero las
 * deps fallaban en producción y el rich-text es un nice-to-have, no
 * crítico). La API se mantiene idéntica:
 *   - `value` puede venir con HTML (de la IA) → lo limpiamos a texto
 *     plano para mostrar al usuario
 *   - `onChange` devuelve TEXTO PLANO con `\n` como saltos. Los renders
 *     downstream (BlockMarkdown, PPTX, email) ya lo aceptan.
 *
 * Cuando volvamos a montar TipTap (post-MVP), basta restaurar este
 * archivo desde git history sin tocar los consumidores.
 */
export function RichTextEditor({ value, onChange, placeholder }: Props) {
  // El value externo puede venir con HTML — lo strippeamos para edición.
  // El interno es texto plano (lo que ve y edita el usuario).
  const [text, setText] = useState(() => stripHtml(value))

  // Sync cuando cambia el value externo (otro slide, regenerar IA, etc.).
  useEffect(() => {
    const clean = stripHtml(value)
    if (clean !== text) {
      setText(clean)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  function handleChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    const next = e.target.value
    setText(next)
    onChange(next)
  }

  return (
    <div className="overflow-hidden rounded-[10px] border border-neutral-200 bg-cream focus-within:border-salvaje-deep">
      <div className="border-b border-neutral-200 bg-sand px-3 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-neutral-500">
        Texto plano · usa Enter para nuevo párrafo
      </div>
      <textarea
        value={text}
        onChange={handleChange}
        placeholder={placeholder ?? 'Escribe aquí…'}
        className="block min-h-[320px] w-full resize-y bg-cream px-4 py-3 text-[13.5px] leading-[1.65] text-neutral-900 focus:outline-none"
      />
    </div>
  )
}

/**
 * Convierte HTML a texto plano respetando saltos de párrafo y de línea.
 * Reemplaza <br>, </p>, </h1..6>, </li> por \n. El resto se elimina.
 */
function stripHtml(input: string): string {
  if (!input) return ''
  // Si no parece HTML, devolver tal cual
  if (!input.includes('<')) return input
  let out = input
  // Saltos de párrafo y línea
  out = out.replace(/<\s*br\s*\/?\s*>/gi, '\n')
  out = out.replace(/<\/\s*(p|h[1-6]|li|div)\s*>/gi, '\n')
  // <li> → "- "
  out = out.replace(/<\s*li[^>]*>/gi, '- ')
  // Quitar todas las demás tags
  out = out.replace(/<[^>]+>/g, '')
  // Decode entidades HTML básicas
  out = out
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
  // Normalizar saltos múltiples
  out = out.replace(/\n{3,}/g, '\n\n').trim()
  return out
}
