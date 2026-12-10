import { useState } from 'react'
import AssignmentCard from './AssignmentCard'
import DueSoonBanner from './DueSoonBanner'
import SyllabusImport from './SyllabusImport'
import AccountBar from './AccountBar'
import AuthPanel from './AuthPanel'
import { useAuth } from './supabase/useAuth'
import { logOut } from './supabase/auth'
import ImportOffer from './ImportOffer'
import { useAssignmentStore, readGuestAssignments } from './useAssignmentStore'
import {
  cleanText,
  TEMPLATES,
  getTemplateSteps,
  addImportedAssignments,
  newId,
  shouldOfferImport,
} from './rules'

// Remembers, per account and per browser, whether the import offer was answered.
const importAnswerKey = (userId) => `importOffer:${userId}`

function App() {
  const { user, ready, cloudEnabled } = useAuth()
  const [authPanel, setAuthPanel] = useState(null) // null | 'login' | 'signup'
  const [accountError, setAccountError] = useState('')
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [deadline, setDeadline] = useState('')
  const [template, setTemplate] = useState('')
  const store = useAssignmentStore(user, ready)
  const { assignments, setAssignments } = store
  const [importAnswers, setImportAnswers] = useState({})
  const [importMessage, setImportMessage] = useState('')

  const guestAssignments = store.isCloud ? readGuestAssignments() : []
  const importAnswer =
    user &&
    (importAnswers[user.id] ?? localStorage.getItem(importAnswerKey(user.id)))
  const offerImport =
    store.isCloud &&
    store.status === 'ready' &&
    shouldOfferImport(guestAssignments, importAnswer)

  function answerImport(answer) {
    localStorage.setItem(importAnswerKey(user.id), answer)
    setImportAnswers((current) => ({ ...current, [user.id]: answer }))
  }

  function handleImportGuest() {
    const result = addImportedAssignments(assignments, guestAssignments)
    setAssignments(result.assignments)
    answerImport('imported')
    const parts = [`Imported ${result.added} assignment${result.added === 1 ? '' : 's'}`]
    if (result.skipped > 0) {
      parts.push(`skipped ${result.skipped} you already had`)
    }
    setImportMessage(parts.join(', ') + '.')
  }

  function handleSkipImport() {
    answerImport('declined')
    setImportMessage('')
  }

  async function handleLogOut() {
    if (
      store.hasUnsavedChanges &&
      !window.confirm(
        'Some changes haven’t been saved to your account yet. Log out anyway and lose them?'
      )
    ) {
      return
    }
    setAccountError('')
    setImportMessage('')
    const result = await logOut()
    if (result.error) setAccountError(result.error)
  }

  function handleSubmit(e) {
    e.preventDefault()
    const cleanName = cleanText(name)
    if (cleanName === '' || deadline === '') return

    const newAssignment = {
      id: newId(),
      name: cleanName,
      description: description.trim(),
      deadline: deadline,
      subtasks: getTemplateSteps(template).map((text) => ({
        id: newId(),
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
    const result = addImportedAssignments(assignments, items)
    setAssignments(result.assignments)
    return { added: result.added, skipped: result.skipped }
  }

  function addSubtask(assignmentId, text) {
    const cleaned = cleanText(text)
    if (cleaned === '') return
    const newSubtask = { id: newId(), text: cleaned, done: false }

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
      .map((t) => ({
        id: newId(),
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

      {cloudEnabled && (
        <AccountBar
          user={user}
          ready={ready}
          onLogIn={() => setAuthPanel('login')}
          onSignUp={() => setAuthPanel('signup')}
          onLogOut={handleLogOut}
          saveState={store.status === 'loading' ? 'loading' : store.saveState}
        />
      )}
      {accountError && (
        <p className="notice" role="alert">
          {accountError}
        </p>
      )}
      {authPanel && !user && (
        <AuthPanel
          key={authPanel}
          initialMode={authPanel}
          onClose={() => setAuthPanel(null)}
        />
      )}

      {store.saveState === 'error' && (
        <div className="save-error pinned" role="alert">
          <p>
            <strong>Couldn’t save your latest changes.</strong> They’re still here on
            screen. {store.error}
          </p>
          <button type="button" onClick={store.retry}>
            Try again
          </button>
        </div>
      )}

      {!ready || store.status === 'loading' ? (
        <p className="loading" role="status">
          {ready ? 'Loading your assignments…' : 'Loading…'}
        </p>
      ) : store.status === 'load-error' ? (
        <div className="save-error" role="alert">
          <p>
            <strong>Couldn’t load your assignments.</strong> {store.error}
          </p>
          <button type="button" onClick={store.retry}>
            Try again
          </button>
        </div>
      ) : (
        <>
          {offerImport && (
            <ImportOffer
              count={guestAssignments.length}
              onImport={handleImportGuest}
              onSkip={handleSkipImport}
            />
          )}
          {importMessage && (
            <p className="outline-message import-done" role="status">
              {importMessage}
            </p>
          )}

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
        </>
      )}
    </main>
  )
}

export default App