import { useState, useEffect } from 'react'
import AssignmentCard from './AssignmentCard'
import DueSoonBanner from './DueSoonBanner'
import SyllabusImport from './SyllabusImport'
import {
  parseSavedAssignments,
  cleanText,
  TEMPLATES,
  getTemplateSteps,
  addImportedAssignments,
} from './rules'

function App() {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [deadline, setDeadline] = useState('')
  const [template, setTemplate] = useState('')
  const [assignments, setAssignments] = useState(() =>
    parseSavedAssignments(localStorage.getItem('assignments'))
  )

  useEffect(() => {
    localStorage.setItem('assignments', JSON.stringify(assignments))
  }, [assignments])

  function handleSubmit(e) {
    e.preventDefault()
    const cleanName = cleanText(name)
    if (cleanName === '' || deadline === '') return

    const newAssignment = {
      id: Date.now(),
      name: cleanName,
      description: description.trim(),
      deadline: deadline,
      subtasks: getTemplateSteps(template).map((text, i) => ({
        id: Date.now() + i + 1,
        text,
        done: false,
      })),
    }

    setAssignments([...assignments, newAssignment])
    setName('')
    setDescription('')
    setDeadline('')
    setTemplate('')
  }

  // Adds the rows chosen on the syllabus review screen, skipping duplicates.
  // Returns the counts so the review screen can report them.
  function importAssignments(items) {
    const result = addImportedAssignments(assignments, items, Date.now())
    setAssignments(result.assignments)
    return { added: result.added, skipped: result.skipped }
  }

  function addSubtask(assignmentId, text) {
    const cleaned = cleanText(text)
    if (cleaned === '') return
    const newSubtask = { id: Date.now(), text: cleaned, done: false }

    setAssignments(
      assignments.map((a) =>
        a.id === assignmentId
          ? { ...a, subtasks: [...a.subtasks, newSubtask] }
          : a
      )
    )
  }

  function addSubtasks(assignmentId, texts) {
    const newSubtasks = texts
      .map(cleanText)
      .filter((t) => t !== '')
      .map((t, i) => ({
        id: Date.now() + i,
        text: t,
        done: false,
      }))

    setAssignments(
      assignments.map((a) =>
        a.id === assignmentId
          ? { ...a, subtasks: [...a.subtasks, ...newSubtasks] }
          : a
      )
    )
  }

  function toggleSubtask(assignmentId, subtaskId) {
    setAssignments(
      assignments.map((a) =>
        a.id === assignmentId
          ? {
              ...a,
              subtasks: a.subtasks.map((s) =>
                s.id === subtaskId ? { ...s, done: !s.done } : s
              ),
            }
          : a
      )
    )
  }

  function editSubtask(assignmentId, subtaskId, text) {
    const cleaned = cleanText(text)
    if (cleaned === '') return
    setAssignments(
      assignments.map((a) =>
        a.id === assignmentId
          ? {
              ...a,
              subtasks: a.subtasks.map((s) =>
                s.id === subtaskId ? { ...s, text: cleaned } : s
              ),
            }
          : a
      )
    )
  }

  function deleteSubtask(assignmentId, subtaskId) {
    setAssignments(
      assignments.map((a) =>
        a.id === assignmentId
          ? { ...a, subtasks: a.subtasks.filter((s) => s.id !== subtaskId) }
          : a
      )
    )
  }

  function deleteAssignment(assignmentId) {
    if (!window.confirm('Delete this assignment and all its steps?')) return
    setAssignments(assignments.filter((a) => a.id !== assignmentId))
  }

  function updateAssignment(assignmentId, changes) {
    setAssignments(
      assignments.map((a) =>
        a.id === assignmentId ? { ...a, ...changes } : a
      )
    )
  }

  const sortedAssignments = [...assignments].sort((a, b) =>
    a.deadline.localeCompare(b.deadline)
  )

  return (
    <main>
      <h1>Assignment Breakdown</h1>
      <p>Turn big assignments into small, doable steps.</p>

      <DueSoonBanner assignments={assignments} />

      <form onSubmit={handleSubmit}>
        <label>
          Assignment name
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </label>

        <label>
          Description
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>

        <label>
          Deadline
          <input
            type="date"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
          />
        </label>

        <label>
          Start from a template (optional)
          <select value={template} onChange={(e) => setTemplate(e.target.value)}>
            <option value="">No template</option>
            {Object.entries(TEMPLATES).map(([key, t]) => (
              <option key={key} value={key}>
                {t.label}
              </option>
            ))}
          </select>
        </label>

        <button type="submit">Add assignment</button>
      </form>

      <SyllabusImport onAddAssignments={importAssignments} />

      <h2>Your assignments</h2>
      {assignments.length === 0 ? (
        <p>Nothing here yet. <br /> Add your first assignment above.</p>
      ) : (
        <ul>
          {sortedAssignments.map((a) => (
            <AssignmentCard
              key={a.id}
              assignment={a}
              onAddSubtask={addSubtask}
              onToggleSubtask={toggleSubtask}
              onEditSubtask={editSubtask}
              onDeleteSubtask={deleteSubtask}
              onDeleteAssignment={deleteAssignment}
              onUpdateAssignment={updateAssignment}
              onAddSubtasks={addSubtasks}
            />
          ))}
        </ul>
      )}
    </main>
  )
}

export default App