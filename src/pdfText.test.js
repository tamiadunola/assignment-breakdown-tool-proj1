import { describe, it, expect } from 'vitest'
import { itemsToLines, isPdfFile, PdfReadError, PDF_MESSAGES } from './pdfText'

// A fake PDF.js text piece: text at position (x, y), 10pt font, ~5pt per letter.
const piece = (str, x, y) => ({
  str,
  transform: [10, 0, 0, 10, x, y],
  width: str.length * 5,
})

describe('itemsToLines', () => {
  it('joins pieces on the same line, top of the page first', () => {
    const items = [
      piece('second line', 50, 680),
      piece('Hello', 50, 700),
      piece('world', 78, 700.5), // same line (tiny height difference), small gap
    ]
    expect(itemsToLines(items)).toEqual(['Hello world', 'second line'])
  })

  it('marks wide gaps, like table columns, with " | "', () => {
    const items = [piece('2', 50, 600), piece('Jan 19', 120, 600), piece('Quiz 1', 300, 600)]
    expect(itemsToLines(items)).toEqual(['2 | Jan 19 | Quiz 1'])
  })

  it('does not add a space inside a word split into pieces', () => {
    const items = [piece('Mid', 50, 500), piece('term', 65, 500)]
    expect(itemsToLines(items)).toEqual(['Midterm'])
  })

  it('ignores empty pieces', () => {
    expect(itemsToLines([piece('  ', 50, 500), { str: undefined }])).toEqual([])
  })
})

describe('file checks and messages', () => {
  it('accepts PDFs by type or by name', () => {
    expect(isPdfFile({ type: 'application/pdf', name: 'x' })).toBe(true)
    expect(isPdfFile({ type: '', name: 'Syllabus.PDF' })).toBe(true)
    expect(isPdfFile({ type: 'image/png', name: 'scan.png' })).toBe(false)
  })

  it('PdfReadError carries a friendly message for each reason', () => {
    const error = new PdfReadError('scanned')
    expect(error.reason).toBe('scanned')
    expect(error.message).toBe(PDF_MESSAGES.scanned)
    expect(error.message).toMatch(/aren’t supported yet/)
  })
})
