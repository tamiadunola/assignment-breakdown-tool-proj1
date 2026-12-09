// Reads the text out of a PDF file, entirely in the browser, using PDF.js.
// The file is never uploaded: PDF.js opens it from memory on this device.

export const MAX_PDF_BYTES = 20 * 1024 * 1024 // 20 MB

// A PDF with fewer readable letters and digits than this is treated as a scan.
const MIN_READABLE_CHARACTERS = 20

export const PDF_MESSAGES = {
  'not-pdf': 'That file isn’t a PDF. Please choose a .pdf syllabus.',
  'too-big': 'That PDF is over 20 MB. Please try a smaller file.',
  scanned:
    'This PDF looks like a scan (a picture of pages), so there’s no text to read. Scanned PDFs aren’t supported yet. Try a version downloaded from your course website, or add deadlines by hand.',
  locked:
    'This PDF is password-protected, so it can’t be read. Try a copy without a password.',
  invalid: 'This file couldn’t be opened as a PDF. It may be damaged.',
}

// Thrown with one of the PDF_MESSAGES keys as its `reason`.
export class PdfReadError extends Error {
  constructor(reason) {
    super(PDF_MESSAGES[reason])
    this.reason = reason
  }
}

// PDF.js gives back loose pieces of text, each with a position. This joins
// the pieces that sit on the same line (same height on the page), left to
// right, and returns the lines top to bottom.
export function itemsToLines(items) {
  const pieces = items
    .filter((item) => typeof item.str === 'string' && item.str.trim() !== '')
    .map((item) => ({
      text: item.str,
      x: item.transform[4],
      y: item.transform[5],
      width: item.width ?? 0,
      size: Math.abs(item.transform[3]) || item.height || 10,
    }))

  // Top of the page first (PDF y grows upwards), then left to right.
  pieces.sort((a, b) => b.y - a.y || a.x - b.x)

  const lines = []
  for (const piece of pieces) {
    const line = lines.at(-1)
    // Pieces within ~half a letter-height of each other count as one line.
    if (line && Math.abs(line.y - piece.y) <= Math.max(2, piece.size * 0.5)) {
      line.pieces.push(piece)
    } else {
      lines.push({ y: piece.y, pieces: [piece] })
    }
  }

  return lines.map(({ pieces: row }) => {
    row.sort((a, b) => a.x - b.x)
    let text = ''
    let lastEnd = null
    for (const p of row) {
      if (lastEnd !== null) {
        const gap = p.x - lastEnd
        // A wide gap usually means a new table column: mark it with ' | '
        // so the date finder can tell the columns apart.
        if (gap > p.size * 1.5) text += ' | '
        // A small visible gap is an ordinary space between words.
        else if (gap > p.size * 0.15) text += ' '
      }
      text += p.text
      lastEnd = p.x + p.width
    }
    return text
      .replace(/\s+/g, ' ')
      .replace(/(\s*\|\s*)+/g, ' | ') // no empty columns
      .replace(/^\s*\|\s*|\s*\|\s*$/g, '')
      .trim()
  })
}

export function isPdfFile(file) {
  return file.type === 'application/pdf' || /\.pdf$/i.test(file.name)
}

// Reads a PDF File object and returns its text, one line per line.
// Throws PdfReadError with a friendly message when it can't.
export async function readPdfText(file) {
  if (!isPdfFile(file)) throw new PdfReadError('not-pdf')
  if (file.size > MAX_PDF_BYTES) throw new PdfReadError('too-big')

  // PDF.js is large, so it's only loaded when someone actually uploads.
  // Its worker file is bundled with the app, not fetched from another site.
  const [pdfjs, { default: workerUrl }] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ])
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

  const data = new Uint8Array(await file.arrayBuffer())

  const loadingTask = pdfjs.getDocument({
    data,
    // Keep everything local: no fonts or other files fetched from anywhere.
    disableFontFace: true,
    useSystemFonts: false,
    isEvalSupported: false,
  })

  let pdf
  try {
    pdf = await loadingTask.promise
  } catch (error) {
    loadingTask.destroy()
    if (error?.name === 'PasswordException') throw new PdfReadError('locked')
    throw new PdfReadError('invalid')
  }

  try {
    const pageTexts = []
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n)
      const content = await page.getTextContent()
      pageTexts.push(itemsToLines(content.items).join('\n'))
    }
    const text = pageTexts.join('\n')

    const readable = text.replace(/[^A-Za-z0-9]/g, '').length
    if (readable < MIN_READABLE_CHARACTERS) throw new PdfReadError('scanned')

    return text
  } finally {
    // Free the memory PDF.js used for this file.
    loadingTask.destroy()
  }
}
