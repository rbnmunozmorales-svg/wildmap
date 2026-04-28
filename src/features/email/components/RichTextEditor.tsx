'use client'

import { useEditor, EditorContent, type Editor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Link from '@tiptap/extension-link'
import Placeholder from '@tiptap/extension-placeholder'
import { useEffect } from 'react'

interface Props {
  value: string
  onChange: (html: string) => void
  placeholder?: string
}

/**
 * Rich-text editor para el cuerpo del email. Renderiza HTML como texto
 * formateado (negrita, cursiva, enlaces, listas, separadores) y devuelve
 * de vuelta HTML al `onChange`.
 *
 * Importante: NUNCA muestra HTML en crudo al usuario.
 */
export function RichTextEditor({ value, onChange, placeholder }: Props) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        // Mantiene los <p style="..."> que vienen de la IA
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'text-garnet-deep underline underline-offset-2',
        },
      }),
      Placeholder.configure({
        placeholder: placeholder ?? 'Escribe el cuerpo del email…',
      }),
    ],
    content: value,
    immediatelyRender: false,
    onUpdate({ editor }) {
      onChange(editor.getHTML())
    },
    editorProps: {
      attributes: {
        class: 'rt-editor px-4 py-3 min-h-[320px] focus:outline-none',
      },
    },
  })

  // Sync external value (cuando cambia el nodo seleccionado o lo regenera la IA)
  useEffect(() => {
    if (!editor) return
    if (editor.getHTML() === value) return
    editor.commands.setContent(value || '', { emitUpdate: false })
  }, [value, editor])

  if (!editor) {
    return (
      <div className="rounded-[10px] border border-neutral-200 bg-cream py-12 text-center text-[12px] text-neutral-400">
        Cargando editor…
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-[10px] border border-neutral-200 bg-cream focus-within:border-garnet-deep">
      <Toolbar editor={editor} />
      <EditorContent editor={editor} />
    </div>
  )
}

// ─── Toolbar ────────────────────────────────────────────────────────────────

function Toolbar({ editor }: { editor: Editor }) {
  return (
    <div className="flex flex-wrap items-center gap-0.5 border-b border-neutral-200 bg-sand px-2 py-1.5">
      <Btn
        active={editor.isActive('bold')}
        onClick={() => editor.chain().focus().toggleBold().run()}
        title="Negrita (⌘B)"
      >
        <strong>B</strong>
      </Btn>
      <Btn
        active={editor.isActive('italic')}
        onClick={() => editor.chain().focus().toggleItalic().run()}
        title="Cursiva (⌘I)"
      >
        <em>I</em>
      </Btn>
      <Btn
        active={editor.isActive('strike')}
        onClick={() => editor.chain().focus().toggleStrike().run()}
        title="Tachado"
      >
        <span className="line-through">S</span>
      </Btn>
      <Sep />
      <Btn
        active={editor.isActive('heading', { level: 2 })}
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        title="Encabezado"
      >
        H
      </Btn>
      <Btn
        active={editor.isActive('bulletList')}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        title="Lista"
      >
        •
      </Btn>
      <Btn
        active={editor.isActive('orderedList')}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
        title="Lista numerada"
      >
        1.
      </Btn>
      <Btn
        active={editor.isActive('blockquote')}
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
        title="Cita"
      >
        ❝
      </Btn>
      <Sep />
      <Btn
        active={editor.isActive('link')}
        onClick={() => {
          const previous = editor.getAttributes('link').href as string | undefined
          const url = window.prompt('URL del enlace', previous ?? 'https://')
          if (url === null) return
          if (url === '') {
            editor.chain().focus().unsetLink().run()
            return
          }
          editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run()
        }}
        title="Insertar enlace"
      >
        ↗
      </Btn>
      <Btn
        onClick={() => editor.chain().focus().setHorizontalRule().run()}
        title="Separador horizontal"
      >
        ―
      </Btn>
      <Sep />
      <Btn
        onClick={() => editor.chain().focus().undo().run()}
        title="Deshacer (⌘Z)"
      >
        ↶
      </Btn>
      <Btn
        onClick={() => editor.chain().focus().redo().run()}
        title="Rehacer (⌘⇧Z)"
      >
        ↷
      </Btn>
    </div>
  )
}

function Btn({
  children,
  onClick,
  active,
  title,
}: {
  children: React.ReactNode
  onClick: () => void
  active?: boolean
  title?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={`flex h-7 w-7 items-center justify-center rounded text-[12px] font-bold transition-colors ${
        active
          ? 'bg-garnet-deep text-cream'
          : 'text-neutral-700 hover:bg-cream hover:text-garnet-deep'
      }`}
    >
      {children}
    </button>
  )
}

function Sep() {
  return <span className="mx-1 h-5 w-px bg-neutral-300" />
}
