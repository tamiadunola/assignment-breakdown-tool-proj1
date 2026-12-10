import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import {
  splitOutline,
  organizeOutline,
  wordForms,
  findRank,
  spreadDates,
  planDays,
  hasPlan,
  OVERDUE_PLAN_NOTICE,
  TEMPLATES,
  getTemplateSteps,
  parseSavedAssignments,
  cleanText,
  pickMessage,
  cheerFor,
  STEP_MESSAGES,
  COMPLETE_MESSAGES,
  daysUntil,
  dueStatus,
  dueSoonList,
  addImportedAssignments,
  newId,
  diffAssignments,
  hasChanges,
  shouldOfferImport,
} from './rules'

describe('splitOutline', () => {
  it('removes bullets, numbers and blank lines', () => {
    const text = '1. Research\n- Draft\n\n  * Edit  \n• Submit\n2) Cite'
    expect(splitOutline(text)).toEqual(['Research', 'Draft', 'Edit', 'Submit', 'Cite'])
  })
})

describe('wordForms and findRank', () => {
  it('finds base forms of common endings', () => {
    expect(wordForms('drafted')).toContain('draft')
    expect(wordForms('writing')).toContain('write')
    expect(wordForms('planning')).toContain('plan')
    expect(wordForms('wrote')).toContain('write')
  })

  it('ranks word forms the same as the base word', () => {
    expect(findRank('Writing the intro')).toBe(findRank('Write the intro'))
    expect(findRank('Drafted the body')).toBe(findRank('Draft the body'))
    expect(findRank('Researching sources')).toBe(1)
    expect(findRank('Submitted it')).toBe(6)
  })

  it('returns null when no stage word is found', () => {
    expect(findRank('Buy snacks')).toBeNull()
  })
})

describe('organizeOutline', () => {
  it('sorts steps into a sensible order', () => {
    const result = organizeOutline(
      'Submit the essay\nProofreading\nWriting the draft\nResearch sources'
    )
    expect(result.steps).toEqual([
      'Research sources',
      'Writing the draft',
      'Proofreading',
      'Submit the essay',
    ])
  })

  it('skips duplicates, including ones already on the card', () => {
    const result = organizeOutline('Draft\ndraft\nEdit', ['edit'])
    expect(result.steps).toEqual(['Draft'])
    expect(result.duplicates).toBe(2)
  })

  it('keeps steps past the limit as leftovers', () => {
    const lines = Array.from({ length: 10 }, (_, i) => `Step ${i + 1}`).join('\n')
    const result = organizeOutline(lines, [], 8)
    expect(result.steps).toHaveLength(8)
    expect(result.leftover).toEqual(['Step 9', 'Step 10'])
  })
})

describe('dates and planning', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 9, 10, 0)) // Dec 9, 2026
  })
  afterEach(() => vi.useRealTimers())

  const steps = [
    { id: 1, text: 'A', done: false },
    { id: 2, text: 'B', done: true },
    { id: 3, text: 'C', done: false },
  ]

  it('spreadDates spreads open steps from today to the day before the deadline', () => {
    const result = spreadDates(steps, 5)
    expect(result[0].doBy).toBe('2026-12-09')
    expect(result[1].doBy).toBeUndefined() // done steps are left alone
    expect(result[2].doBy).toBe('2026-12-13')
  })

  it('planDays gives dates when there is time left', () => {
    const result = planDays(steps, 5)
    expect(result.notice).toBe('')
    expect(result.subtasks[0].doBy).toBe('2026-12-09')
  })

  it('planDays refuses to plan an overdue assignment and returns a notice', () => {
    const result = planDays(steps, -2)
    expect(result.notice).toBe(OVERDUE_PLAN_NOTICE)
    expect(result.subtasks).toBe(steps) // unchanged
  })

  it('hasPlan is true only once a step has a date', () => {
    expect(hasPlan(steps)).toBe(false)
    expect(hasPlan(spreadDates(steps, 5))).toBe(true)
  })
})

describe('templates', () => {
  it('returns the steps for a known template', () => {
    expect(getTemplateSteps('essay')).toEqual(TEMPLATES.essay.steps)
  })

  it('returns an empty list for no template or an unknown one', () => {
    expect(getTemplateSteps('')).toEqual([])
    expect(getTemplateSteps('nope')).toEqual([])
  })
})

describe('parseSavedAssignments', () => {
  it('returns an empty list for missing or broken data', () => {
    expect(parseSavedAssignments(null)).toEqual([])
    expect(parseSavedAssignments('{broken')).toEqual([])
    expect(parseSavedAssignments('"just a string"')).toEqual([])
  })

  it('keeps good assignments and drops bad ones', () => {
    const saved = JSON.stringify([
      { id: 1, name: 'Essay', deadline: '2026-12-20', subtasks: [{ id: 1, text: 'Draft', done: false }] },
      { id: 2, name: 'No deadline' },
      null,
      { id: 3, name: 'Lab', deadline: '2026-12-21' },
    ])
    const result = parseSavedAssignments(saved)
    expect(result.map((a) => a.name)).toEqual(['Essay', 'Lab'])
    expect(result[1].subtasks).toEqual([]) // missing list is filled in
    expect(result[1].description).toBe('')
  })
})

describe('cleanText', () => {
  it('trims ends and squeezes extra spaces', () => {
    expect(cleanText('   History    essay  ')).toBe('History essay')
    expect(cleanText('   ')).toBe('')
  })
})

describe('encouragement', () => {
  it('pickMessage picks using the random number it is given', () => {
    expect(pickMessage(['a', 'b', 'c'], () => 0)).toBe('a')
    expect(pickMessage(['a', 'b', 'c'], () => 0.99)).toBe('c')
    expect(pickMessage([], () => 0)).toBe('')
  })

  it('cheerFor gives a small cheer for a step and a big one at 100%', () => {
    const small = cheerFor(false, 1, 3, () => 0)
    expect(small).toEqual({ text: STEP_MESSAGES[0], big: false })

    const big = cheerFor(false, 3, 3, () => 0)
    expect(big).toEqual({ text: COMPLETE_MESSAGES[0], big: true })
  })

  it('cheerFor says nothing when a step is un-ticked', () => {
    expect(cheerFor(true, 0, 3)).toBeNull()
  })
})

describe('deadlines', () => {
  const today = new Date(2026, 11, 9, 15, 30) // Dec 9, 2026, mid-afternoon

  it('daysUntil counts whole days, ignoring the time of day', () => {
    expect(daysUntil('2026-12-09', today)).toBe(0)
    expect(daysUntil('2026-12-12', today)).toBe(3)
    expect(daysUntil('2026-12-07', today)).toBe(-2)
  })

  it('dueStatus uses the badge wording', () => {
    expect(dueStatus('2026-12-06', false, today)).toMatchObject({ text: 'Overdue by 3 days', tone: 'overdue' })
    expect(dueStatus('2026-12-08', false, today).text).toBe('Overdue by 1 day')
    expect(dueStatus('2026-12-09', false, today).text).toBe('Due today')
    expect(dueStatus('2026-12-10', false, today).text).toBe('Due tomorrow')
    expect(dueStatus('2026-12-12', false, today)).toMatchObject({ text: '3 days left', tone: 'soon' })
    expect(dueStatus('2026-12-20', false, today)).toMatchObject({ text: '11 days left', tone: '' })
    expect(dueStatus('2026-12-01', true, today)).toMatchObject({ text: 'Complete ✓', tone: 'complete' })
  })

  it('dueSoonList keeps overdue and next-3-days work, most urgent first, skipping finished work', () => {
    const make = (id, deadline, done = false) => ({
      id,
      name: `A${id}`,
      deadline,
      subtasks: [{ id: 1, text: 'x', done }],
    })
    const list = dueSoonList(
      [
        make(1, '2026-12-12'), // 3 days: in
        make(2, '2026-12-13'), // 4 days: out
        make(3, '2026-12-05'), // overdue: in
        make(4, '2026-12-10', true), // finished: out
        make(5, '2026-12-09'), // today: in
      ],
      today
    )
    expect(list.map((i) => i.assignment.id)).toEqual([3, 5, 1])
  })
})

// Gives 100, 101, 102... so IDs in tests are predictable.
const counter = (start) => {
  let n = start
  return () => n++
}

describe('addImportedAssignments', () => {
  const existing = [
    { id: 1, name: 'Quiz 1', description: '', deadline: '2027-01-19', subtasks: [] },
  ]

  it('adds new items and skips ones with the same name and deadline', () => {
    const result = addImportedAssignments(
      existing,
      [
        { name: '  quiz   1 ', deadline: '2027-01-19' }, // same as existing, different spacing and capitals
        { name: 'Quiz 1', deadline: '2027-02-19' }, // same name, different date: added
        { name: 'Lab report 1', deadline: '2027-01-26', description: 'From syllabus' },
        { name: 'Lab report 1', deadline: '2027-01-26' }, // repeated in the list
      ],
      counter(100)
    )
    expect(result.added).toBe(2)
    expect(result.skipped).toBe(2)
    expect(result.assignments.map((a) => [a.id, a.name, a.deadline])).toEqual([
      [1, 'Quiz 1', '2027-01-19'],
      [100, 'Quiz 1', '2027-02-19'],
      [101, 'Lab report 1', '2027-01-26'],
    ])
    expect(result.assignments[2]).toMatchObject({ description: 'From syllabus', subtasks: [] })
  })

  it('ignores items with no name or no date, and leaves the original list alone', () => {
    const result = addImportedAssignments(existing, [
      { name: '  ', deadline: '2027-01-01' },
      { name: 'Essay', deadline: '' },
    ])
    expect(result.added).toBe(0)
    expect(result.assignments).toEqual(existing)
    expect(result.assignments).not.toBe(existing)
  })
})

describe('addImportedAssignments with steps', () => {
  it('brings steps along with fresh ids, keeping their text and ticks', () => {
    const result = addImportedAssignments(
      [],
      [{ name: 'Essay', deadline: '2027-01-01', subtasks: [{ id: 7, text: 'Draft', done: true, doBy: '2026-12-20' }] }],
      counter(1)
    )
    expect(result.assignments[0]).toMatchObject({
      id: 1,
      subtasks: [{ id: 2, text: 'Draft', done: true, doBy: '2026-12-20' }],
    })
  })
})

describe('newId', () => {
  it('makes different UUIDs every time', () => {
    const a = newId()
    const b = newId()
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
    expect(a).not.toBe(b)
  })
})

describe('diffAssignments', () => {
  const step = (id, text, extra = {}) => ({ id, text, done: false, ...extra })
  const saved = [
    { id: 'a1', name: 'Essay', description: '', deadline: '2027-01-10', subtasks: [step('s1', 'Research'), step('s2', 'Draft')] },
    { id: 'a2', name: 'Lab', description: '', deadline: '2027-01-12', subtasks: [step('s3', 'Collect data')] },
  ]

  it('finds nothing when nothing changed', () => {
    const diff = diffAssignments(saved, structuredClone(saved))
    expect(hasChanges(diff)).toBe(false)
  })

  it('treats a missing do-by date and an empty one as the same', () => {
    const current = structuredClone(saved)
    current[0].subtasks[0].doBy = null
    expect(hasChanges(diffAssignments(saved, current))).toBe(false)
  })

  it('finds a new, a changed and a deleted assignment', () => {
    const current = [
      { ...saved[0], name: 'Essay v2' },
      { id: 'a3', name: 'Quiz', description: '', deadline: '2027-01-20', subtasks: [] },
    ]
    const diff = diffAssignments(saved, current)
    expect(diff.upsertAssignments.map((a) => a.id)).toEqual(['a1', 'a3'])
    expect(diff.deleteAssignmentIds).toEqual(['a2'])
    // a2's step is removed by the database along with a2, so it isn't listed.
    expect(diff.deleteStepIds).toEqual([])
  })

  it('finds ticked, edited, re-ordered, added and deleted steps', () => {
    const current = structuredClone(saved)
    current[0].subtasks = [
      step('s2', 'Draft', { done: true }), // ticked and moved to first place
      step('s4', 'Proofread'), // new
    ] // s1 deleted
    const diff = diffAssignments(saved, current)
    expect(diff.upsertAssignments).toEqual([])
    expect(diff.upsertSteps).toEqual([
      { id: 's2', assignmentId: 'a1', text: 'Draft', done: true, doBy: null, position: 0 },
      { id: 's4', assignmentId: 'a1', text: 'Proofread', done: false, doBy: null, position: 1 },
    ])
    expect(diff.deleteStepIds).toEqual(['s1'])
  })
})

describe('shouldOfferImport', () => {
  const guest = [{ id: 1, name: 'Essay', deadline: '2027-01-01', subtasks: [] }]
  it('offers only when there is guest data and no earlier answer', () => {
    expect(shouldOfferImport(guest, null)).toBe(true)
    expect(shouldOfferImport([], null)).toBe(false)
    expect(shouldOfferImport(guest, 'declined')).toBe(false)
    expect(shouldOfferImport(guest, 'imported')).toBe(false)
  })
})
