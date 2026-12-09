import { useRef, useState } from 'react'
import { readPdfText, PdfReadError, PDF_MESSAGES } from './pdfText'
import { findDueDates } from './syllabus'

// Turns what the date finder found into editable review rows.
// Rows with a date start ticked; rows without one start unticked.
function toRows(found) {
  return [
    ...found.dated.map((r) => ({ ...r, checked: true, needsDate: false })),
    ...found.undated.map((r) => ({ ...r, checked: false, needsDate: true })),
  ]
}

function ReviewRow({ row, onChange }) {
  const canTick = row.date !== '' && row.title.trim() !== ''
  return (
    <li className={row.checked ? 'review-row' : 'review-row unchecked'}>
      <input
        type="checkbox"
        className="review-check"
        checked={row.checked && canTick}
        disabled={!canTick}
        aria-label={`Add ${row.title || 'this deadline'}`}
        onChange={(e) => onChange({ checked: e.target.checked })}
      />
      <div className="review-fields">
        <input
          className="review-title"
          aria-label="Title"
          value={row.title}
          onChange={(e) => onChange({ title: e.target.value })}
        />
        <input
          type="date"
          className="review-date"
          aria-label={`Date for ${row.title || 'this deadline'}`}
          value={row.date}
          // Giving an undated row a date ticks it; clearing a date unticks it.
          onChange={(e) =>
            onChange({ date: e.target.value, checked: e.target.value !== '' })
          }
        />
        <p className="review-source" title={row.line}>
          From: “{row.line.replace(/ \| /g, ' · ')}”
        </p>
      </div>
    </li>
  )
}

// "Upload syllabus": reads a PDF on this device, finds its deadlines, and lets
// you check them before adding them as assignments.
function SyllabusImport({ onAddAssignments }) {
  const inputRef = useRef(null)
  const [status, setStatus] = useState('idle') // idle | reading | review | added | error
  const [message, setMessage] = useState('')
  const [fileName, setFileName] = useState('')
  const [rows, setRows] = useState([])

  async function handleFile(e) {
    const file = e.target.files?.[0]
    e.target.value = '' // so choosing the same file again still works
    if (!file) return

    setFileName(file.name)
    setRows([])
    setMessage('')
    setStatus('reading')

    try {
      const text = await readPdfText(file)
      const found = findDueDates(text)
      if (found.dated.length + found.undated.length === 0) {
        setMessage(
          'No due dates were found in this syllabus. You can still add assignments by hand above.'
        )
        setStatus('error')
        return
      }
      setRows(toRows(found))
      setStatus('review')
    } catch (error) {
      setMessage(
        error instanceof PdfReadError ? error.message : PDF_MESSAGES.invalid
      )
      setStatus('error')
    }
  }

  function updateRow(id, changes) {
    setRows((current) =>
      current.map((r) => (r.id === id ? { ...r, ...changes } : r))
    )
  }

  const ready = rows.filter((r) => r.checked && r.date && r.title.trim())
  const dated = rows.filter((r) => !r.needsDate)
  const undated = rows.filter((r) => r.needsDate)

  function setAllDated(checked) {
    setRows((current) =>
      current.map((r) => (r.needsDate ? r : { ...r, checked }))
    )
  }

  function handleAdd() {
    const { added, skipped } = onAddAssignments(
      ready.map((r) => ({
        name: r.title,
        deadline: r.date,
        description: `From syllabus: ${fileName}`,
      }))
    )
    const parts = [`Added ${added} assignment${added === 1 ? '' : 's'}`]
    if (skipped > 0) {
      parts.push(
        `skipped ${skipped} that already existed with the same name and date`
      )
    }
    setMessage(parts.join(', ') + '.')
    setRows([])
    setStatus('added')
  }

  function handleCancel() {
    setRows([])
    setMessage('')
    setStatus('idle')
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
        tabIndex={-1}
        onChange={handleFile}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={status === 'reading'}
      >
        {status === 'reading'
          ? 'Reading…'
          : status === 'review'
            ? 'Upload a different syllabus'
            : 'Upload syllabus'}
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
        {status === 'added' && (
          <p className="outline-message syllabus-added">{message}</p>
        )}
      </div>

      {status === 'review' && (
        <div className="review">
          <h3>Check what we found in {fileName}</h3>
          <p className="syllabus-note">
            Untick anything that isn’t a deadline, and fix any titles or dates
            before adding.
          </p>

          {dated.length > 0 && (
            <>
              <div className="review-heading">
                <h4>
                  {dated.length} deadline{dated.length === 1 ? '' : 's'} with a
                  date
                </h4>
                <div className="review-select">
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => setAllDated(true)}
                  >
                    Select all
                  </button>
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => setAllDated(false)}
                  >
                    Select none
                  </button>
                </div>
              </div>
              <ul className="review-list">
                {dated.map((r) => (
                  <ReviewRow
                    key={r.id}
                    row={r}
                    onChange={(c) => updateRow(r.id, c)}
                  />
                ))}
              </ul>
            </>
          )}

          {undated.length > 0 && (
            <>
              <div className="review-heading">
                <h4>No clear date</h4>
              </div>
              <p className="syllabus-note">
                These mention a deadline but have no date we could read. Pick a
                date to include one, or leave it blank to skip it.
              </p>
              <ul className="review-list">
                {undated.map((r) => (
                  <ReviewRow
                    key={r.id}
                    row={r}
                    onChange={(c) => updateRow(r.id, c)}
                  />
                ))}
              </ul>
            </>
          )}

          <div className="review-actions">
            <button type="button" onClick={handleAdd} disabled={ready.length === 0}>
              {ready.length === 0
                ? 'Nothing selected'
                : `Add ${ready.length} assignment${ready.length === 1 ? '' : 's'}`}
            </button>
            <button type="button" className="secondary" onClick={handleCancel}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </section>
  )
}

export default SyllabusImport
