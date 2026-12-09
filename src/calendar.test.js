import { describe, it, expect } from 'vitest'
import { buildIcs, escapeIcsText, foldIcsLine, icsFileName } from './calendar'

const assignment = {
  id: 42,
  name: 'History essay; Rome, part 2',
  description: 'At least 4 sources.\nMLA format.',
  deadline: '2026-12-31',
  subtasks: [],
}

describe('buildIcs', () => {
  const ics = buildIcs(assignment, new Date(Date.UTC(2026, 11, 9, 10, 15, 0)))
  const lines = ics.split('\r\n')

  it('is a calendar with one all-day event on the deadline', () => {
    expect(lines[0]).toBe('BEGIN:VCALENDAR')
    expect(lines).toContain('DTSTART;VALUE=DATE:20261231')
    expect(lines).toContain('DTEND;VALUE=DATE:20270101') // ends the next day, across a new year
    expect(lines).toContain('DTSTAMP:20261209T101500Z')
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true)
  })

  it('escapes special characters in the title and description', () => {
    expect(lines).toContain(String.raw`SUMMARY:Due: History essay\; Rome\, part 2`)
    expect(ics).toContain('At least 4 sources.\\nMLA format.')
  })

  it('uses Windows line endings and no line longer than 75 bytes', () => {
    expect(ics.split('\n').every((l) => l === '' || l.endsWith('\r'))).toBe(true)
    const encoder = new TextEncoder()
    expect(lines.every((l) => encoder.encode(l).length <= 75)).toBe(true)
  })
})

describe('helpers', () => {
  it('escapeIcsText escapes backslashes, semicolons, commas and new lines', () => {
    // Input: a\b;c,d + new line + e. Each special character gains a backslash.
    expect(escapeIcsText('a\\b;c,d\ne')).toBe(String.raw`a\\b\;c\,d\ne`)
  })

  it('foldIcsLine splits long lines and keeps the text', () => {
    const long = 'DESCRIPTION:' + 'é'.repeat(80)
    const folded = foldIcsLine(long)
    expect(folded).toContain('\r\n ')
    expect(folded.replace(/\r\n /g, '')).toBe(long)
  })

  it('icsFileName makes a safe file name', () => {
    expect(icsFileName('History essay: Rome!')).toBe('history-essay-rome.ics')
    expect(icsFileName('???')).toBe('assignment.ics')
  })
})
