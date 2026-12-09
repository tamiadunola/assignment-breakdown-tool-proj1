// Builds .ics calendar files (the standard format Google Calendar, Apple
// Calendar and Outlook all import). Pure text building, no screen code.

// Calendar text must escape these characters.
export function escapeIcsText(text) {
  return String(text ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n')
}

// The standard says lines longer than 75 bytes must be split, with the
// continuation lines starting with a space.
export function foldIcsLine(line) {
  const encoder = new TextEncoder()
  const parts = []
  let current = ''
  let bytes = 0
  const limit = () => (parts.length === 0 ? 75 : 74) // later lines lose 1 byte to the space

  for (const char of line) {
    const size = encoder.encode(char).length
    if (bytes + size > limit()) {
      parts.push(current)
      current = ''
      bytes = 0
    }
    current += char
    bytes += size
  }
  parts.push(current)
  return parts.join('\r\n ')
}

// '2026-12-15' -> '20261215'
function icsDate(dateString) {
  return dateString.replace(/-/g, '')
}

// The day after a 'YYYY-MM-DD' date, as 'YYYYMMDD'. All-day events end on the
// next day in the calendar format.
function nextDay(dateString) {
  const [y, m, d] = dateString.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d + 1))
  return date.toISOString().slice(0, 10).replace(/-/g, '')
}

// Current time in UTC, like 20261209T101500Z.
function icsTimestamp(now) {
  return now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
}

// Builds the whole .ics file text for one assignment's deadline as an
// all-day event, with a reminder the day before.
export function buildIcs(assignment, now = new Date()) {
  const description = assignment.description
    ? `${assignment.description}\n\nAdded from Assignment Breakdown.`
    : 'Added from Assignment Breakdown.'

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Assignment Breakdown//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:assignment-${assignment.id}-${icsDate(assignment.deadline)}@assignment-breakdown`,
    `DTSTAMP:${icsTimestamp(now)}`,
    `DTSTART;VALUE=DATE:${icsDate(assignment.deadline)}`,
    `DTEND;VALUE=DATE:${nextDay(assignment.deadline)}`,
    `SUMMARY:${escapeIcsText(`Due: ${assignment.name}`)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(`${assignment.name} is due tomorrow`)}`,
    'TRIGGER:-P1D',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ]

  // The standard uses Windows-style line endings.
  return lines.map(foldIcsLine).join('\r\n') + '\r\n'
}

// A safe file name, e.g. 'History essay: Rome!' -> 'history-essay-rome.ics'
export function icsFileName(name) {
  const slug = String(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
  return `${slug || 'assignment'}.ics`
}
