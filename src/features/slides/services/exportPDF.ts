// Generación PDF SERVER-SIDE.
// jsPDF funciona en Node, devuelve un Buffer con los bytes del PDF.
// Se invoca exclusivamente desde API routes.

import { jsPDF } from 'jspdf'
import type { DeckWithSlides, SlideTemplate } from '../types'
import { TEMPLATES, PHASE_LABELS } from '../types'

export interface BuildPdfResult {
  buffer: Buffer
  filename: string
}

export async function buildPDFBuffer(
  deckWithSlides: DeckWithSlides,
  eventName: string
): Promise<BuildPdfResult> {
  const { deck, slides } = deckWithSlides
  const tplMeta =
    TEMPLATES.find((t) => t.key === (deck.template as SlideTemplate)) ?? TEMPLATES[0]
  const theme = tplMeta.theme

  const pdf = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' })
  const pageWidth = pdf.internal.pageSize.getWidth()
  const pageHeight = pdf.internal.pageSize.getHeight()

  let first = true
  for (const slide of slides) {
    if (!first) pdf.addPage()
    first = false

    pdf.setFillColor(theme.background)
    pdf.rect(0, 0, pageWidth, pageHeight, 'F')

    pdf.setFontSize(10)
    pdf.setFont('helvetica', 'bold')
    pdf.setTextColor(theme.accent)
    pdf.text(
      `${slide.position}.  ${slide.function_label.toUpperCase()}   ·   ${PHASE_LABELS[slide.phase].toUpperCase()}`,
      40,
      40
    )

    const plain = htmlToPlain(slide.audience_text || '')
    const lines = plain.split('\n').filter((l) => l.trim().length > 0)

    if (lines.length <= 2) {
      pdf.setFontSize(36)
      pdf.setFont('helvetica', 'bold')
      pdf.setTextColor(theme.title)
      const wrapped = pdf.splitTextToSize(lines.join('\n') || ' ', pageWidth - 80)
      const yStart = 200
      for (let i = 0; i < wrapped.length; i++) {
        pdf.text(wrapped[i], pageWidth / 2, yStart + i * 44, { align: 'center' })
      }
    } else {
      pdf.setFontSize(26)
      pdf.setFont('helvetica', 'bold')
      pdf.setTextColor(theme.title)
      const titleLines = pdf.splitTextToSize(lines[0], pageWidth - 80)
      pdf.text(titleLines, 40, 100)

      pdf.setFontSize(13)
      pdf.setFont('helvetica', 'normal')
      pdf.setTextColor(theme.body)
      const bodyLines = pdf.splitTextToSize(lines.slice(1).join('\n'), pageWidth - 80)
      pdf.text(bodyLines, 40, 100 + titleLines.length * 30 + 16)
    }

    const footerY = pageHeight - 130
    pdf.setDrawColor(theme.accent)
    pdf.setLineWidth(1)
    pdf.line(40, footerY, pageWidth - 40, footerY)

    pdf.setFontSize(9)
    pdf.setFont('helvetica', 'bold')
    pdf.setTextColor(theme.accent)
    pdf.text(`GUIÓN DEL PRESENTADOR  ·  ${slide.duration_estimate ?? ''}`, 40, footerY + 16)

    pdf.setFontSize(9)
    pdf.setFont('helvetica', 'normal')
    pdf.setTextColor(theme.body)
    const scriptLines = pdf.splitTextToSize(
      slide.script_text || '(sin guión)',
      pageWidth - 80
    )
    pdf.text(scriptLines.slice(0, 6), 40, footerY + 32)

    if (slide.direction_notes) {
      pdf.setFont('helvetica', 'italic')
      pdf.setTextColor(theme.accent)
      const dirLines = pdf.splitTextToSize(slide.direction_notes, pageWidth - 80)
      pdf.text(
        dirLines.slice(0, 2),
        40,
        footerY + 32 + Math.min(scriptLines.length, 6) * 11 + 6
      )
    }
  }

  // jsPDF en Node devuelve un ArrayBuffer; lo envolvemos en Buffer.
  const ab = pdf.output('arraybuffer') as ArrayBuffer
  const buffer = Buffer.from(new Uint8Array(ab))

  const safeName = sanitizeFilename(eventName) || 'presentacion'
  return { buffer, filename: `${safeName}_presentacion.pdf` }
}

// ─── Helpers ────────────────────────────────────────────────────────────────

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
