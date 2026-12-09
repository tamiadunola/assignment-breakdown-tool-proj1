// Finds due dates in the text of a course syllabus, using simple rules.
// No screen code and no AI: plain text in, a list of possible deadlines out.

// ---------- Words that suggest a deadline ----------

// A line must contain at least one of these (as a whole word) to count.
export const DUE_WORDS = [
  'due',
  'deadline',
  'exam',
  'midterm',
  'quiz',
  'test',
  'assignment',
  'homework',
  'project',
  'paper',
  'essay',
  'report',
  'presentation',
  'final',
  'submit',
  'submission',
]

const DUE_WORD_PATTERN = new RegExp(`\\b(${DUE_WORDS.join('|')})\\b`, 'i')

export function hasDueWord(line) {
  return DUE_WORD_PATTERN.test(line)
}

// ---------- Dates ----------

const MONTHS = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12,
}

const MONTH_NAMES = Object.keys(MONTHS)
  .sort((a, b) => b.length - a.length) // try 'september' before 'sep'
  .join('|')

// "Dec 15", "Dec. 15th", "December 15, 2026", "Dec 14-18" (a range: first day used)
const MONTH_FIRST = new RegExp(
  `\\b(${MONTH_NAMES})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?:\\s*[-–]\\s*\\d{1,2}(?:st|nd|rd|th)?\\b)?(?:,?\\s+(\\d{4})\\b)?`,
  'gi'
)
// "15 Dec", "15 December 2026"
const DAY_FIRST = new RegExp(
  `\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(${MONTH_NAMES})\\b\\.?(?:,?\\s+(\\d{4})\\b)?`,
  'gi'
)
// "2026-12-15"
const ISO = /\b(\d{4})-(\d{1,2})-(\d{1,2})\b/g
// "12/15", "12/15/2026", "12/15/26"
const SLASH = /(?<![\d/])(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d{2}))?(?![\d/])/g

function pad(n) {
  return String(n).padStart(2, '0')
}

export function toIso(year, month, day) {
  return `${year}-${pad(month)}-${pad(day)}`
}

// True if the day exists in that month (so Feb 30 is rejected).
export function isRealDate(year, month, day) {
  if (month < 1 || month > 12 || day < 1) return false
  const date = new Date(year, month - 1, day)
  return date.getMonth() === month - 1 && date.getDate() === day
}

// When a syllabus says "Dec 15" with no year, use the next Dec 15 that hasn't
// passed yet (today counts as not passed).
export function inferYear(month, day, today = new Date()) {
  const start = new Date(today)
  start.setHours(0, 0, 0, 0)
  for (let year = start.getFullYear(); year <= start.getFullYear() + 4; year++) {
    if (!isRealDate(year, month, day)) continue // e.g. Feb 29 in a non-leap year
    if (new Date(year, month - 1, day) >= start) return year
  }
  return null
}

function fullYear(text) {
  if (!text) return null
  const n = Number(text)
  return text.length === 2 ? 2000 + n : n
}

// Turns the pieces of a date into 'YYYY-MM-DD', or null if it isn't real.
function buildDate(year, month, day, today) {
  const y = year ?? inferYear(month, day, today)
  if (y === null || !isRealDate(y, month, day)) return null
  return toIso(y, month, day)
}

// Finds every date in a line. Returns them in reading order, each with the
// exact text matched so it can be removed from the title.
export function findDates(line, today = new Date()) {
  const found = []
  const add = (match, date) => {
    if (!date) return
    // Skip a match that overlaps one already found (e.g. inside an ISO date).
    const start = match.index
    const end = start + match[0].length
    if (found.some((f) => start < f.end && end > f.start)) return
    found.push({ date, text: match[0], start, end })
  }

  for (const m of line.matchAll(ISO)) {
    add(m, buildDate(Number(m[1]), Number(m[2]), Number(m[3]), today))
  }
  for (const m of line.matchAll(MONTH_FIRST)) {
    add(m, buildDate(fullYear(m[3]), MONTHS[m[1].toLowerCase()], Number(m[2]), today))
  }
  for (const m of line.matchAll(DAY_FIRST)) {
    add(m, buildDate(fullYear(m[3]), MONTHS[m[2].toLowerCase()], Number(m[1]), today))
  }
  for (const m of line.matchAll(SLASH)) {
    let month = Number(m[1])
    let day = Number(m[2])
    // US style (month/day) unless the first number can't be a month.
    if (month > 12 && day <= 12) [month, day] = [day, month]
    add(m, buildDate(fullYear(m[3]), month, day, today))
  }

  return found.sort((a, b) => a.start - b.start)
}

// ---------- Titles ----------

const WEEKDAYS =
  /\b(mon|tue|tues|wed|thu|thur|thurs|fri|sat|sun)(day|nesday|sday|urday)?\b\.?,?/gi
const TIMES =
  /\b(at\s+|by\s+)?\d{1,2}(:\d{2})?\s*(am|pm|a\.m\.|p\.m\.)(?=\W|$)|\b(at\s+|by\s+)?\d{1,2}:\d{2}\b|\b(at\s+|by\s+)?(midnight|noon)\b/gi
const DUE_PHRASE = /\b(due date|due|deadline)\b(\s*(on|by|at|is|:))?/gi
const EDGE_JUNK = /^[\s\-–—:|,;.@()[\]*•>]+|[\s\-–—:|,;@([\]*•>]+$/g

export const UNTITLED = 'Untitled deadline'

// Builds a readable title from a line by removing the dates, weekdays, times
// and "due"/"deadline" words, then tidying punctuation.
export function extractTitle(line, dates = []) {
  let title = line
  // Remove dates from the end backwards so earlier positions stay correct.
  for (const d of [...dates].sort((a, b) => b.start - a.start)) {
    title = title.slice(0, d.start) + ' ' + title.slice(d.end)
  }

  // If the line has several parts (table columns, or more than one sentence),
  // keep only the parts that mention a due word:
  // "2 | Plankton | Quiz 1" -> "Quiz 1", "Reading: Ch. 2. Quiz 1" -> "Quiz 1".
  const parts = title
    .split(/(?<=\.)\s+(?=[A-Z])|\s*[|•·]\s*/)
    .filter((p) => p.trim() !== '')
  const useful = parts.filter((p) => hasDueWord(p))
  if (parts.length > 1 && useful.length > 0) title = useful.join(' ')

  title = title
    .replace(/\s*[|•·]\s*/g, ' ') // any column marks that are left
    .replace(/^\s*(\d+[.)]|[-*•–])\s+/, '') // leading bullet or list number
    .replace(/^\s*(week|wk)\.?\s*\d+\b[\s:\-–—]*/i, '') // "Week 3" label
    .replace(/[\s,(\-–—]*\b(date\s+)?(tba|tbd|to be (announced|determined))\b\)?/gi, ' ')
    .replace(WEEKDAYS, ' ')
    .replace(TIMES, ' ')
    .replace(DUE_PHRASE, ' ')
    .replace(/\(\s*\)|\[\s*\]/g, ' ') // brackets left empty
    .replace(/\s+([,;:.])/g, '$1')
    .replace(/[,;:]+(?=\s*[,;:])/g, '') // "exam:, Room" -> "exam, Room"
    .replace(/\s+/g, ' ')
    .replace(EDGE_JUNK, '')
    .replace(/^(for|on|by)\s+/i, '')
    .replace(/\s+(on|by|at|for)$/i, '')
    .replace(EDGE_JUNK, '')
    .replace(/\.$/, '')
    .trim()

  if (title === '') return UNTITLED
  return title.charAt(0).toUpperCase() + title.slice(1)
}

// ---------- Putting it together ----------


// Lines with a due word but no date are only kept when they look like a
// schedule item, not a sentence from the course policies.
export function looksLikeScheduleItem(line) {
  const words = line.trim().split(/\s+/)
  if (words.length > 12) return false
  if (line.includes('%')) return false // grading breakdowns, e.g. "Midterm 25%"
  if (/[.?!]$/.test(line.trim())) return false // full sentences
  return true
}

// Reads a whole syllabus and returns:
// - dated:   rows that have a due word and a date
// - undated: rows that have a due word, look like schedule items, but no date
// Lines with a date but no due word (like "Dec 1 - No class") are ignored.
export function findDueDates(text, today = new Date()) {
  const dated = []
  const undated = []
  const seen = new Set()

  const lines = String(text ?? '')
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => l !== '')

  lines.forEach((line, index) => {
    if (!hasDueWord(line)) return

    const dates = findDates(line, today)
    const title = extractTitle(line, dates)

    if (dates.length > 0) {
      const date = dates[0].date
      const key = `${title.toLowerCase()}|${date}`
      if (seen.has(key)) return
      seen.add(key)
      dated.push({ id: `d${index}`, title, date, line })
    } else if (looksLikeScheduleItem(line) && title !== UNTITLED) {
      const key = `${title.toLowerCase()}|`
      if (seen.has(key)) return
      seen.add(key)
      undated.push({ id: `u${index}`, title, date: '', line })
    }
  })

  // A heading like "Final exam" with no date is dropped when the same title
  // also appears with a date elsewhere.
  const datedTitles = dated.map((r) => r.title.toLowerCase())
  const extra = undated.filter((r) => {
    const t = r.title.toLowerCase()
    return !datedTitles.some((d) => d === t || d.startsWith(`${t},`) || d.startsWith(`${t} `))
  })

  dated.sort((a, b) => a.date.localeCompare(b.date))
  return { dated, undated: extra }
}
