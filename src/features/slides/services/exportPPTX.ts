// Generación PPTX SERVER-SIDE.
// IMPORTANTE: este archivo importa `pptxgenjs` que arrastra módulos `node:fs`
// y NO puede ejecutarse en el browser. Se invoca exclusivamente desde API
// routes (`/api/slides/export`) que corren en Node runtime.
//
// Devuelve un Buffer con los bytes del .pptx — el caller decide cómo
// entregarlo (Response, write a disco, etc.).

import PptxGenJS from 'pptxgenjs'
import type { DeckWithSlides, SlideTemplate } from '../types'
import { TEMPLATES } from '../types'

export interface BuildPptxResult {
  buffer: Buffer
  filename: string
}

export async function buildPPTXBuffer(
  deckWithSlides: DeckWithSlides,
  eventName: string
): Promise<BuildPptxResult> {
  const { deck, slides } = deckWithSlides
  const tplMeta =
    TEMPLATES.find((t) => t.key === (deck.template as SlideTemplate)) ?? TEMPLATES[0]
  const theme = tplMeta.theme

  const pptx = new PptxGenJS()
  pptx.layout = 'LAYOUT_WIDE' // 13.33 x 7.5"
  pptx.author = 'Emprendimiento Salvaje'
  pptx.company = 'Emprendimiento Salvaje'
  pptx.title = eventName
  pptx.subject = `Presentación · ${eventName}`

  // Master con fondo + barra de acento
  pptx.defineSlideMaster({
    title: 'WL_MASTER',
    background: { color: stripHash(theme.background) },
    objects: [
      {
        rect: {
          x: 0,
          y: 7.3,
          w: 13.33,
          h: 0.2,
          fill: { color: stripHash(theme.accent) },
        },
      },
    ],
  })

  for (const slide of slides) {
    const s = pptx.addSlide({ masterName: 'WL_MASTER' })

    s.addText(`${slide.position}.  ${slide.function_label.toUpperCase()}`, {
      x: 0.6,
      y: 0.35,
      w: 12,
      h: 0.4,
      fontFace: 'Lato',
      fontSize: 10,
      bold: true,
      color: stripHash(theme.accent),
      charSpacing: 2,
    })

    const plain = htmlToPlain(slide.audience_text || '')
    const lines = plain.split('\n').filter((l) => l.trim().length > 0)
    const isTitleSlide = lines.length <= 2

    if (isTitleSlide) {
      s.addText(lines.join('\n') || '(slide en blanco)', {
        x: 0.8,
        y: 2.2,
        w: 11.7,
        h: 3.5,
        fontFace: 'Lato',
        fontSize: 44,
        bold: true,
        color: stripHash(theme.title),
        align: 'center',
        valign: 'middle',
      })
    } else {
      const title = lines[0]
      const body = lines.slice(1).join('\n')
      s.addText(title, {
        x: 0.8,
        y: 1.1,
        w: 11.7,
        h: 1.2,
        fontFace: 'Lato',
        fontSize: 32,
        bold: true,
        color: stripHash(theme.title),
        align: 'left',
      })
      s.addText(body, {
        x: 0.8,
        y: 2.5,
        w: 11.7,
        h: 4.4,
        fontFace: 'Lato',
        fontSize: 18,
        color: stripHash(theme.body),
        align: 'left',
        valign: 'top',
        paraSpaceAfter: 10,
      })
    }

    if (slide.image_url) {
      try {
        s.addImage({
          path: slide.image_url,
          x: 8,
          y: 4,
          w: 4.5,
          h: 2.5,
          sizing: { type: 'contain', w: 4.5, h: 2.5 },
        })
      } catch {
        // ignorar si no carga
      }
    }

    // Notas del presentador (campo Notes nativo de PowerPoint)
    const notesParts: string[] = []
    if (slide.script_text) notesParts.push(slide.script_text)
    if (slide.direction_notes) notesParts.push('— Indicaciones —\n' + slide.direction_notes)
    if (slide.duration_estimate) notesParts.push(`— Duración estimada —\n${slide.duration_estimate}`)
    s.addNotes(notesParts.join('\n\n'))
  }

  // Generar como nodebuffer
  const buffer = (await pptx.write({ outputType: 'nodebuffer' })) as Buffer

  const safeName = sanitizeFilename(eventName) || 'presentacion'
  return { buffer, filename: `${safeName}_presentacion.pptx` }
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function stripHash(hex: string): string {
  return hex.startsWith('#') ? hex.slice(1) : hex
}

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9-_]/g, '_').slice(0, 40)
}

function htmlToPlain(html: string): string {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<\/(p|h1|h2|h3|h4|li|ul|ol|div|br)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}
