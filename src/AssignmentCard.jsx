import { useState, useEffect } from 'react'
import {
  organizeOutline,
  planDays,
  hasPlan,
  cleanText,
  cheerFor,
  dueStatus,
  prettyDate,
} from './rules'
import { buildIcs, icsFileName } from './calendar'

function AssignmentCard({
  assignment,
  onAddSubtask,
  onAddSubtasks,
  onToggleSubtask,
  onEditSubtask,
  onDeleteSubtask,
  onDeleteAssignment,
  onUpdateAssignment,
}) {
  const [text, setText] = useState('')
  const [outlineText, setOutlineText] = useState('')
  const [outlineMessage, setOutlineMessage] = useState('')
  const [isEditing, setIsEditing] = useState(false)
  const [editName, setEditName] = useState('')
  const [editDeadline, setEditDeadline] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editingStepId, setEditingStepId] = useState(null)
  const [editStepText, setEditStepText] = useState('')
  const [planNotice, setPlanNotice] = useState('')
  const [cheer, setCheer] = useState(null)

  // Hide the cheer after a few seconds (longer for the big one).
  useEffect(() => {
    if (!cheer) return
    const timer = setTimeout(() => setCheer(null), cheer.big ? 6000 : 2500)
    return () => clearTimeout(timer)
  }, [cheer])

  const total = assignment.subtasks.length
  const doneCount = assignment.subtasks.filter((s) => s.done).length
  const percent = total === 0 ? 0 : Math.round((doneCount / total) * 100)

  const isComplete = total > 0 && doneCount === total
  const planned = hasPlan(assignment.subtasks)
  const status = dueStatus(assignment.deadline, isComplete)
  const days = status.days
  const badgeClass = status.tone ? `badge ${status.tone}` : 'badge'

  function handleAdd(e) {
    e.preventDefault()
    if (text.trim() === '') return
    onAddSubtask(assignment.id, text)
    setText('')
  }

  function handleToggle(step) {
    const doneAfter = step.done ? doneCount - 1 : doneCount + 1
    const next = cheerFor(step.done, doneAfter, total)
    // A fresh id each time, so ticking twice quickly restarts the timer.
    setCheer((prev) => (next ? { ...next, id: (prev?.id ?? 0) + 1 } : null))
    onToggleSubtask(assignment.id, step.id)
  }

  // Builds the .ics file in the browser and hands it to the browser as a
  // download. Nothing is sent anywhere.
  function handleCalendar() {
    const blob = new Blob([buildIcs(assignment)], {
      type: 'text/calendar;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = icsFileName(assignment.name)
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function handlePlan() {
    const result = planDays(assignment.subtasks, days)
    setPlanNotice(result.notice)
    if (result.notice === '') {
      onUpdateAssignment(assignment.id, { subtasks: result.subtasks })
    }
  }

  function handleOutline(e) {
    e.preventDefault()
    const result = organizeOutline(
      outlineText,
      assignment.subtasks.map((s) => s.text)
    )

    if (result.steps.length === 0) {
      setOutlineMessage(
        result.duplicates > 0 ? 'Those steps are already in the list.' : ''
      )
      return
    }

    onAddSubtasks(assignment.id, result.steps)
    setOutlineText(result.leftover.join('\n'))

    const notes = [
      `Added ${result.steps.length} step${result.steps.length === 1 ? '' : 's'}`,
    ]
    if (result.duplicates > 0) {
      notes.push(
        `skipped ${result.duplicates} duplicate${result.duplicates === 1 ? '' : 's'}`
      )
    }
    if (result.leftover.length > 0) {
      notes.push(`${result.leftover.length} more left in the box`)
    }
    setOutlineMessage(notes.join(', ') + '.')
  }

  function startEdit() {
    setEditName(assignment.name)
    setEditDeadline(assignment.deadline)
    setEditDescription(assignment.description || '')
    setIsEditing(true)
  }

  function saveEdit(e) {
    e.preventDefault()
    const cleanName = cleanText(editName)
    if (cleanName === '' || editDeadline === '') return
    onUpdateAssignment(assignment.id, {
      name: cleanName,
      deadline: editDeadline,
      description: editDescription.trim(),
    })
    setPlanNotice('')
    setIsEditing(false)
  }

  function startStepEdit(step) {
    setEditingStepId(step.id)
    setEditStepText(step.text)
  }

  function saveStepEdit(e) {
    e.preventDefault()
    if (editStepText.trim() === '') return
    onEditSubtask(assignment.id, editingStepId, editStepText)
    setEditingStepId(null)
  }

  function handleStepKey(e) {
    if (e.key === 'Escape') setEditingStepId(null)
  }

  return (
    <li className={isComplete ? 'card complete' : 'card'}>
      {isEditing ? (
        <form className="edit-form" onSubmit={saveEdit}>
          <input
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
          />
          <input
            type="date"
            value={editDeadline}
            onChange={(e) => setEditDeadline(e.target.value)}
          />
          <textarea
            aria-label="Description"
            placeholder="Description (optional)"
            value={editDescription}
            onChange={(e) => setEditDescription(e.target.value)}
          />
          <button type="submit">Save</button>
          <button
            type="button"
            className="secondary"
            onClick={() => setIsEditing(false)}
          >
            Cancel
          </button>
        </form>
      ) : (
        <div className="card-header">
          <strong>{assignment.name}</strong>
          <div className="card-actions">
            <span className="due">Due {prettyDate(assignment.deadline)}</span>
            <span className={badgeClass}>{status.text}</span>
            <button
              type="button"
              className="icon-button"
              aria-label="Edit assignment"
              onClick={startEdit}
            >
              ✎
            </button>
            <button
              type="button"
              className="icon-button"
              aria-label="Delete assignment"
              onClick={() => onDeleteAssignment(assignment.id)}
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {!isEditing && assignment.description && (
        <p className="description">{assignment.description}</p>
      )}

      <div className="progress">
        <div className="progress-bar" style={{ width: `${percent}%` }} />
      </div>
      <p className="progress-text">
        {total === 0 ? 'No steps yet' : `${doneCount} of ${total} step${total === 1 ? '' : 's'} done`}
      </p>

      {cheer && (
        <p
          key={cheer.id}
          className={cheer.big ? 'cheer big' : 'cheer'}
          role="status"
        >
          {cheer.text}
        </p>
      )}

      <div className="card-tools">
        {total > 0 && !isComplete && (
          <button type="button" className="secondary" onClick={handlePlan}>
            {planned ? 'Re-plan my days' : 'Plan my days'}
          </button>
        )}
        <button type="button" className="secondary" onClick={handleCalendar}>
          Add to calendar
        </button>
      </div>

      {planNotice && (
        <p className="notice" role="status">
          {planNotice}
        </p>
      )}

      <ul className="subtasks">
        {assignment.subtasks.map((s) =>
          editingStepId === s.id ? (
            <li key={s.id} className="subtask">
              <form className="step-edit-form" onSubmit={saveStepEdit}>
                <input
                  aria-label="Step text"
                  value={editStepText}
                  onChange={(e) => setEditStepText(e.target.value)}
                  onKeyDown={handleStepKey}
                  autoFocus
                />
                <button type="submit">Save</button>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => setEditingStepId(null)}
                >
                  Cancel
                </button>
              </form>
            </li>
          ) : (
            <li key={s.id} className="subtask">
              <label className={s.done ? 'subtask-label done' : 'subtask-label'}>
                <input
                  type="checkbox"
                  checked={s.done}
                  onChange={() => handleToggle(s)}
                />
                {s.text}
              </label>
              {s.doBy ? (
                <span className="do-by">Do by {prettyDate(s.doBy)}</span>
              ) : (
                planned &&
                !s.done && <span className="do-by no-date">No date yet</span>
              )}
              <button
                type="button"
                className="icon-button"
                aria-label="Edit step"
                onClick={() => startStepEdit(s)}
              >
                ✎
              </button>
              <button
                type="button"
                className="icon-button"
                aria-label="Delete step"
                onClick={() => onDeleteSubtask(assignment.id, s.id)}
              >
                ✕
              </button>
            </li>
          )
        )}
      </ul>

      <form className="subtask-form" onSubmit={handleAdd}>
        <input
          placeholder="Add a small step..."
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button type="submit">Add step</button>
      </form>

      <details className="outline">
        <summary>Paste an outline</summary>
        <form onSubmit={handleOutline}>
          <textarea
            placeholder="Paste one step per line..."
            value={outlineText}
            onChange={(e) => setOutlineText(e.target.value)}
          />
          <button type="submit">Turn into steps</button>
        </form>
        {outlineMessage && <p className="outline-message">{outlineMessage}</p>}
      </details>
    </li>
  )
}

export default AssignmentCard