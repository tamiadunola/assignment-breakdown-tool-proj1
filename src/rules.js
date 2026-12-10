export function splitOutline(text) {
  return text
    .split('\n')
    .map((line) => line.replace(/^\s*(\d+[.)]|[-*•])\s*/, '').trim())
    .filter((line) => line !== '')
}

const STAGES = [
  { rank: 1, words: ['read', 'research', 'review', 'gather', 'find', 'brainstorm'] },
  { rank: 2, words: ['plan', 'outline', 'organize', 'structure'] },
  { rank: 3, words: ['write', 'draft', 'create', 'build', 'design', 'solve'] },
  { rank: 4, words: ['revise', 'edit', 'improve', 'refine', 'rewrite', 'fix'] },
  { rank: 5, words: ['proofread', 'check', 'format', 'cite'] },
  { rank: 6, words: ['submit', 'upload'] },
]

// Word forms that don't follow the usual -ing / -ed / -s pattern.
const IRREGULAR = {
  wrote: 'write',
  written: 'write',
  rewrote: 'rewrite',
  rewritten: 'rewrite',
  built: 'build',
  found: 'find',
  revision: 'revise',
  revisions: 'revise',
  citation: 'cite',
  citations: 'cite',
  submission: 'submit',
}

// Returns the possible base forms of a word, so 'drafted' can match 'draft'
// and 'writing' can match 'write'. It guesses a few spellings and lets the
// stage word lists decide which guess is real.
export function wordForms(word) {
  const w = word.toLowerCase()
  const forms = new Set([w])
  if (IRREGULAR[w]) forms.add(IRREGULAR[w])

  for (const ending of ['ing', 'ed', 'es', 's']) {
    if (w.length > ending.length + 2 && w.endsWith(ending)) {
      const stem = w.slice(0, -ending.length)
      forms.add(stem) // drafted -> draft
      forms.add(stem + 'e') // writing -> write
      if (stem.at(-1) === stem.at(-2)) forms.add(stem.slice(0, -1)) // planning -> plan
    }
  }
  return [...forms]
}

export function findRank(step) {
  const words = step.toLowerCase().split(/[^a-z]+/).filter(Boolean)
  for (const word of words) {
    const forms = wordForms(word)
    for (const stage of STAGES) {
      if (forms.some((f) => stage.words.includes(f))) return stage.rank
    }
  }
  return null
}

export function organizeOutline(text, existingSteps = [], maxSteps = 8) {
  const lines = splitOutline(text)

  const seen = new Set(existingSteps.map((s) => s.toLowerCase()))
  const unique = []
  let duplicates = 0

  for (const line of lines) {
    const key = line.toLowerCase()
    if (seen.has(key)) {
      duplicates++
      continue
    }
    seen.add(key)
    unique.push(line.charAt(0).toUpperCase() + line.slice(1))
  }

  const chosen = unique.slice(0, maxSteps)
  const leftover = unique.slice(maxSteps)

  let lastRank = 1
  const ranked = chosen.map((text) => {
    const rank = findRank(text)
    if (rank !== null) lastRank = rank
    return { text, rank: lastRank }
  })

  ranked.sort((a, b) => a.rank - b.rank)

  return {
    steps: ranked.map((r) => r.text),
    leftover,
    duplicates,
  }
}

function toDateString(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function spreadDates(subtasks, daysLeft) {
  const lastDay = Math.max(daysLeft - 1, 0)
  const openCount = subtasks.filter((s) => !s.done).length
  let openIndex = 0

  return subtasks.map((s) => {
    if (s.done) return s

    const offset =
      openCount === 1
        ? lastDay
        : Math.round((openIndex * lastDay) / (openCount - 1))
    openIndex++

    const date = new Date()
    date.setHours(0, 0, 0, 0)
    date.setDate(date.getDate() + offset)

    return { ...s, doBy: toDateString(date) }
  })
}

export const OVERDUE_PLAN_NOTICE =
  'This assignment is overdue. Change the deadline first, then plan your days.'

// Decides what "Plan my days" should do. Overdue assignments are left alone
// and get a notice instead, so we never pretend every step can happen today.
export function planDays(subtasks, daysLeft) {
  if (daysLeft < 0) {
    return { subtasks, notice: OVERDUE_PLAN_NOTICE }
  }
  return { subtasks: spreadDates(subtasks, daysLeft), notice: '' }
}

// True once "Plan my days" has given at least one step a date.
export function hasPlan(subtasks) {
  return subtasks.some((s) => Boolean(s.doBy))
}

export const TEMPLATES = {
  essay: {
    label: 'Essay',
    steps: [
      'Read the assignment instructions',
      'Research and gather sources',
      'Make an outline',
      'Write the first draft',
      'Revise and improve the draft',
      'Proofread and check citations',
      'Submit the final version',
    ],
  },
  lab: {
    label: 'Lab report',
    steps: [
      'Read the lab instructions',
      'Collect and organize your data',
      'Make your graphs and tables',
      'Write the methods and results',
      'Write the introduction and discussion',
      'Proofread and check units',
      'Submit the report',
    ],
  },
  presentation: {
    label: 'Presentation',
    steps: [
      'Understand the topic and requirements',
      'Research the key points',
      'Outline your main message',
      'Build the slides',
      'Practice out loud',
      'Revise based on your practice run',
      'Submit or present',
    ],
  },
  coding: {
    label: 'Coding project',
    steps: [
      'Read the requirements',
      'Plan the features and break them down',
      'Set up the project',
      'Build the core feature',
      'Test and fix bugs',
      'Clean up and comment the code',
      'Submit the project',
    ],
  },
}

export function getTemplateSteps(key) {
  return TEMPLATES[key] ? TEMPLATES[key].steps : []
}

// Turns the text saved in the browser back into a list of assignments.
// If the text is missing, broken, or the wrong shape, returns an empty list
// instead of crashing. Assignments missing key fields are dropped.
export function parseSavedAssignments(text) {
  if (!text) return []

  let data
  try {
    data = JSON.parse(text)
  } catch {
    return []
  }

  if (!Array.isArray(data)) return []

  return data
    .filter(
      (a) =>
        a &&
        typeof a === 'object' &&
        typeof a.name === 'string' &&
        typeof a.deadline === 'string'
    )
    .map((a) => ({
      ...a,
      description: typeof a.description === 'string' ? a.description : '',
      subtasks: Array.isArray(a.subtasks)
        ? a.subtasks.filter((s) => s && typeof s.text === 'string')
        : [],
    }))
}

// Removes spaces at the ends and squeezes runs of spaces into one.
export function cleanText(text) {
  return String(text ?? '').trim().replace(/\s+/g, ' ')
}


// Encouragement messages. Edit these lists to change what the app says.
export const STEP_MESSAGES = [
  'Nice one! One step closer.',
  'Done! Keep the momentum going.',
  'Great work, that’s progress.',
  'Ticked off. You’ve got this.',
  'Small step, real progress.',
]

export const COMPLETE_MESSAGES = [
  'Assignment complete! You broke it down and got it done. 🎉',
  'All steps done! Take a moment to be proud of that. 🎉',
  '100%! That big assignment didn’t stand a chance. 🎉',
]

// Picks one message from a list. `random` can be passed in for tests.
export function pickMessage(list, random = Math.random) {
  if (list.length === 0) return ''
  const index = Math.floor(random() * list.length)
  return list[Math.min(index, list.length - 1)]
}

// Decides which cheer (if any) to show after a step is ticked or unticked.
// Returns null when there's nothing to celebrate (for example un-ticking).
export function cheerFor(wasDone, doneAfter, total, random = Math.random) {
  if (wasDone) return null
  if (total > 0 && doneAfter === total) {
    return { text: pickMessage(COMPLETE_MESSAGES, random), big: true }
  }
  return { text: pickMessage(STEP_MESSAGES, random), big: false }
}


// ---------- Deadlines ----------

// Whole days from today until a 'YYYY-MM-DD' deadline. Negative means overdue.
export function daysUntil(deadline, today = new Date()) {
  const [year, month, day] = deadline.split('-').map(Number)
  const due = new Date(year, month - 1, day)
  const start = new Date(today)
  start.setHours(0, 0, 0, 0)
  return Math.round((due - start) / (1000 * 60 * 60 * 24))
}

// Turns '2026-12-15' into 'Dec 15'. Adds the year only when it isn't this year.
export function prettyDate(dateString, today = new Date()) {
  const [year, month, day] = dateString.split('-').map(Number)
  const options = { month: 'short', day: 'numeric' }
  if (year !== today.getFullYear()) options.year = 'numeric'
  return new Date(year, month - 1, day).toLocaleDateString(undefined, options)
}

// How many days count as "due soon".
export const SOON_DAYS = 3

// The wording and colour for a deadline. Used by both the card badge and the
// due-soon banner, so they always say the same thing.
// tone is one of: 'complete', 'overdue', 'soon', or '' (nothing urgent).
export function dueStatus(deadline, isComplete = false, today = new Date()) {
  const days = daysUntil(deadline, today)
  if (isComplete) return { days, text: 'Complete ✓', tone: 'complete' }
  if (days < 0) {
    const n = Math.abs(days)
    return { days, text: `Overdue by ${n} day${n === 1 ? '' : 's'}`, tone: 'overdue' }
  }
  if (days === 0) return { days, text: 'Due today', tone: 'soon' }
  if (days === 1) return { days, text: 'Due tomorrow', tone: 'soon' }
  return {
    days,
    text: `${days} days left`,
    tone: days <= SOON_DAYS ? 'soon' : '',
  }
}

// True when every step of an assignment is ticked (and there is at least one).
export function isAssignmentComplete(assignment) {
  const steps = assignment.subtasks
  return steps.length > 0 && steps.every((s) => s.done)
}

// The assignments the banner should mention: unfinished ones that are overdue
// or due within SOON_DAYS, most urgent first.
export function dueSoonList(assignments, today = new Date()) {
  return assignments
    .filter((a) => !isAssignmentComplete(a))
    .map((a) => ({ assignment: a, status: dueStatus(a.deadline, false, today) }))
    .filter((item) => item.status.days <= SOON_DAYS)
    .sort((x, y) => x.status.days - y.status.days)
}


// ---------- Adding many assignments at once (syllabus import) ----------

function sameAssignment(a, name, deadline) {
  return a.deadline === deadline && cleanText(a.name).toLowerCase() === cleanText(name).toLowerCase()
}

// Adds new assignments from a list of { name, deadline, description, subtasks? } items,
// skipping any that already exist with the same name (ignoring capitals and
// extra spaces) and the same deadline, and repeats within the list itself.
// Returns the new full list and how many were added and skipped.
export function addImportedAssignments(existing, items, makeId = newId) {
  const result = [...existing]
  let added = 0
  let skipped = 0

  for (const item of items) {
    const name = cleanText(item.name)
    if (name === '' || !item.deadline) continue
    if (result.some((a) => sameAssignment(a, name, item.deadline))) {
      skipped++
      continue
    }
    result.push({
      id: makeId(),
      name,
      description: (item.description ?? '').trim(),
      deadline: item.deadline,
      // Steps come along when importing from this browser into an account.
      subtasks: (item.subtasks ?? []).map((s) => ({ ...s, id: makeId() })),
    })
    added++
  }

  return { assignments: result, added, skipped }
}


// ---------- IDs and saving changes ----------

// A random unique ID (a UUID), the kind the cloud database uses. Works even
// where crypto.randomUUID isn't available (e.g. a phone testing over plain http).
export function newId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID()
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40 // version 4
  bytes[8] = (bytes[8] & 0x3f) | 0x80 // variant
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

function flatSteps(assignments) {
  const map = new Map()
  for (const a of assignments) {
    a.subtasks.forEach((s, position) => {
      map.set(s.id, {
        id: s.id,
        assignmentId: a.id,
        text: s.text,
        done: Boolean(s.done),
        doBy: s.doBy ?? null,
        position,
      })
    })
  }
  return map
}

function sameStep(x, y) {
  return (
    x.assignmentId === y.assignmentId &&
    x.text === y.text &&
    x.done === y.done &&
    x.doBy === y.doBy &&
    x.position === y.position
  )
}

// Compares the last saved list with the current one and returns only what
// changed, so a save sends a few rows instead of everything:
// { upsertAssignments, upsertSteps, deleteStepIds, deleteAssignmentIds }
export function diffAssignments(saved, current) {
  const savedById = new Map(saved.map((a) => [a.id, a]))
  const currentIds = new Set(current.map((a) => a.id))

  const upsertAssignments = current.filter((a) => {
    const old = savedById.get(a.id)
    return (
      !old ||
      old.name !== a.name ||
      (old.description ?? '') !== (a.description ?? '') ||
      old.deadline !== a.deadline
    )
  })
  const deleteAssignmentIds = saved
    .filter((a) => !currentIds.has(a.id))
    .map((a) => a.id)

  const savedSteps = flatSteps(saved)
  const currentSteps = flatSteps(current)
  const upsertSteps = [...currentSteps.values()].filter((s) => {
    const old = savedSteps.get(s.id)
    return !old || !sameStep(old, s)
  })
  // Steps of a deleted assignment are removed by the database automatically.
  const deleted = new Set(deleteAssignmentIds)
  const deleteStepIds = [...savedSteps.values()]
    .filter((s) => !currentSteps.has(s.id) && !deleted.has(s.assignmentId))
    .map((s) => s.id)

  return { upsertAssignments, upsertSteps, deleteStepIds, deleteAssignmentIds }
}

export function hasChanges(diff) {
  return (
    diff.upsertAssignments.length +
      diff.upsertSteps.length +
      diff.deleteStepIds.length +
      diff.deleteAssignmentIds.length >
    0
  )
}

// Whether to offer importing this browser's guest assignments into an
// account: only if there are some, and only if this account hasn't answered.
export function shouldOfferImport(guestAssignments, previousAnswer) {
  return guestAssignments.length > 0 && !previousAnswer
}
