import { describe, it, expect } from 'vitest'
import {
  hasDueWord,
  isRealDate,
  inferYear,
  findDates,
  extractTitle,
  looksLikeScheduleItem,
  findDueDates,
  toIso,
} from './syllabus'

// A made-up syllabus. "Today" in these tests is Aug 20, 2026.
const TODAY = new Date(2026, 7, 20)

const SAMPLE = `
INTRO TO ENVIRONMENTAL SCIENCE (ENVS 101) — Fall 2026
Instructor: Dr. A. Example   Office hours: Tue 2-4pm

Grading
Homework 20%
Midterm exam 25%
Late assignments lose 10% per day unless you have an extension.

Schedule
Week 1  Sep 8   Introduction and course overview
Week 2  Sept. 15th  Reading: Chapter 2. Quiz 1 in class
Week 3  9/22  Homework 1 due by 11:59 pm
Week 5  October 6, 2026  Lab report 1 due
Week 7  Tue, Oct 20  Midterm exam (in class)
Week 8  Oct 27  Fall break, no class
- Research paper proposal due 2026-11-03
Week 13  12/1  Group presentation
Final project due: Friday, December 18 at 5pm
Jan 15  Reflection essay due
Peer review assignment — date TBA
`

describe('findDueDates on a sample syllabus', () => {
  const { dated, undated } = findDueDates(SAMPLE, TODAY)
  const pairs = dated.map((r) => [r.title, r.date])

  it('finds deadlines written in many date formats', () => {
    expect(pairs).toEqual([
      ['Quiz 1 in class', '2026-09-15'], // "Sept. 15th"
      ['Homework 1', '2026-09-22'], // "9/22"
      ['Lab report 1', '2026-10-06'], // "October 6, 2026"
      ['Midterm exam (in class)', '2026-10-20'], // "Tue, Oct 20"
      ['Research paper proposal', '2026-11-03'], // "2026-11-03"
      ['Group presentation', '2026-12-01'], // "12/1"
      ['Final project', '2026-12-18'], // "Friday, December 18 at 5pm"
      ['Reflection essay', '2027-01-15'], // "Jan 15", no year: next January
    ])
  })

  it('ignores lines with a date but no due-date word', () => {
    const titles = dated.map((r) => r.title.toLowerCase())
    expect(titles.some((t) => t.includes('introduction'))).toBe(false) // Sep 8
    expect(titles.some((t) => t.includes('fall break'))).toBe(false) // Oct 27
  })

  it('lists a due line with no date separately', () => {
    expect(undated.map((r) => r.title)).toEqual(['Peer review assignment'])
    expect(undated[0].date).toBe('')
  })

  it('skips grading percentages and policy sentences', () => {
    const all = [...dated, ...undated].map((r) => r.line)
    expect(all.some((l) => l.includes('%'))).toBe(false)
  })

  it('returns nothing for empty or date-free text', () => {
    expect(findDueDates('', TODAY)).toEqual({ dated: [], undated: [] })
    expect(findDueDates(null, TODAY)).toEqual({ dated: [], undated: [] })
  })

  it('does not list the same deadline twice', () => {
    const result = findDueDates('Essay due Dec 15\nEssay due December 15', TODAY)
    expect(result.dated).toHaveLength(1)
  })
})

describe('hasDueWord', () => {
  it('matches whole due-date words in any case', () => {
    expect(hasDueWord('MIDTERM in class')).toBe(true)
    expect(hasDueWord('Paper 2 due')).toBe(true)
    expect(hasDueWord('Final project')).toBe(true)
  })

  it('does not match parts of other words', () => {
    expect(hasDueWord('Residue lecture')).toBe(false) // "due" inside "residue"
    expect(hasDueWord('Contest week')).toBe(false) // "test" inside "contest"
  })
})

describe('findDates', () => {
  const dates = (line) => findDates(line, TODAY).map((d) => d.date)

  it('reads month names, short or long, with or without a year', () => {
    expect(dates('Dec 15')).toEqual(['2026-12-15'])
    expect(dates('Dec. 15th')).toEqual(['2026-12-15'])
    expect(dates('December 15, 2027')).toEqual(['2027-12-15'])
    expect(dates('15 December 2026')).toEqual(['2026-12-15'])
  })

  it('reads ISO and slash dates', () => {
    expect(dates('2026-12-15')).toEqual(['2026-12-15'])
    expect(dates('12/15')).toEqual(['2026-12-15'])
    expect(dates('12/15/2026')).toEqual(['2026-12-15'])
    expect(dates('12/15/26')).toEqual(['2026-12-15'])
  })

  it('treats slash dates as month/day unless the first number cannot be a month', () => {
    expect(dates('05/06')).toEqual(['2027-05-06']) // May 6 (next one is in 2027)
    expect(dates('15/12')).toEqual(['2026-12-15']) // 15 can't be a month
  })

  it('uses the first day of a range', () => {
    expect(dates('Dec 14-18 Final exams')).toEqual(['2026-12-14'])
  })

  it('ignores impossible dates and plain numbers', () => {
    expect(dates('Feb 30')).toEqual([])
    expect(dates('13/13')).toEqual([])
    expect(dates('Chapter 12 and 2026 budget')).toEqual([])
  })

  it('finds several dates in reading order', () => {
    expect(dates('Draft 11/2, final Dec 1')).toEqual(['2026-11-02', '2026-12-01'])
  })
})

describe('inferYear', () => {
  it('uses this year if the date is today or later', () => {
    expect(inferYear(8, 20, TODAY)).toBe(2026) // today
    expect(inferYear(12, 15, TODAY)).toBe(2026)
  })

  it('uses next year if the date has already passed', () => {
    expect(inferYear(8, 19, TODAY)).toBe(2027)
    expect(inferYear(1, 15, TODAY)).toBe(2027)
  })

  it('skips to a leap year for Feb 29', () => {
    expect(inferYear(2, 29, TODAY)).toBe(2028)
  })
})

describe('small helpers', () => {
  it('isRealDate rejects days that do not exist', () => {
    expect(isRealDate(2026, 2, 28)).toBe(true)
    expect(isRealDate(2026, 2, 29)).toBe(false)
    expect(isRealDate(2026, 13, 1)).toBe(false)
  })

  it('toIso pads months and days', () => {
    expect(toIso(2026, 3, 7)).toBe('2026-03-07')
  })

  it('extractTitle removes dates, weekdays, times and "due"', () => {
    const line = 'Week 9 - Fri, Nov 6: Essay 2 due at 11:59pm'
    expect(extractTitle(line, findDates(line, TODAY))).toBe('Essay 2')
    expect(extractTitle('Due Dec 1', findDates('Due Dec 1', TODAY))).toBe('Untitled deadline')
  })

  it('looksLikeScheduleItem rejects long sentences and percentages', () => {
    expect(looksLikeScheduleItem('Final presentation — date TBA')).toBe(true)
    expect(looksLikeScheduleItem('Final project 30%')).toBe(false)
    expect(looksLikeScheduleItem('All assignments must be submitted on time.')).toBe(false)
  })
})

describe('table rows from a PDF', () => {
  // How a schedule table looks after pdfText.js marks the columns with " | ".
  const TABLE = [
    'Week | Date | Topic | Due',
    '2 | Jan 19 | Plankton and food webs | Quiz 1',
    '3 | 1/26 | Kelp forests | Lab report 1 due',
    '9 | Mar 9 | Spring break, no class',
    'Final exam',
    'Final exam: Tuesday, May 4 at 9am, Room 101',
  ].join('\n')
  const today = new Date(2026, 11, 9)
  const { dated, undated } = findDueDates(TABLE, today)

  it('keeps only the column with the due word as the title', () => {
    expect(dated.map((r) => [r.title, r.date])).toEqual([
      ['Quiz 1', '2027-01-19'],
      ['Lab report 1', '2027-01-26'],
      ['Final exam, Room 101', '2027-05-04'],
    ])
  })

  it('drops the header row and a heading that repeats a dated row', () => {
    expect(undated).toEqual([])
  })
})
