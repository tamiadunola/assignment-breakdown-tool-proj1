import { useRef, useState } from 'react'
import { readPdfText, PdfReadError, PDF_MESSAGES } from './pdfText'
import { findDueDates } from './syllabus'

// "Upload syllabus": reads a PDF on this device and finds its deadlines.
function SyllabusImport() {
  const inputRef = useRef(null)
  const [status, setStatus] = useState('idle') // idle | reading | done | error
  const [message, setMessage] = useState('')
  const [fileName, setFileName] = useState('')
  const [found, setFound] = useState(null)

  async function handleFile(e) {
    const file = e.target.files?.[0]
    e.target.value = '' // so choosing the same file again still works
    if (!file) return

    setFileName(file.name)
    setFound(null)
    setMessage('')
    setStatus('reading')

    try {
      const text = await readPdfText(file)
      setFound(findDueDates(text))
      setStatus('done')
    } catch (error) {
      setMessage(
        error instanceof PdfReadError ? error.message : PDF_MESSAGES.invalid
      )
      setStatus('error')
    }
  }

  return (
    <section className="syllabus" aria-label="Import from a syllabus">
      <h2>Import from a syllabus</h2>
      <p className="syllabus-note">
        Upload a course syllabus PDF and we’ll find the due dates for you to
        check. Your PDF is read on this device and never uploaded.
      </p>

      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="visually-hidden"
        id="syllabus-file"
        onChange={handleFile}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={status === 'reading'}
      >
        {status === 'reading' ? 'Reading…' : 'Upload syllabus'}
      </button>

      <div aria-live="polite">
        {status === 'reading' && (
          <p className="syllabus-status">Reading {fileName}…</p>
        )}
        {status === 'error' && (
          <p className="notice syllabus-error" role="alert">
            {message}
          </p>
        )}
        {status === 'done' && found && (
          <p className="syllabus-status">
            Found {found.dated.length} dated and {found.undated.length} undated
            deadline{found.dated.length + found.undated.length === 1 ? '' : 's'} in{' '}
            {fileName}.
          </p>
        )}
      </div>
    </section>
  )
}

export default SyllabusImport
