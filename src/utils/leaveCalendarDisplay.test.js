import { describe, it, expect } from 'vitest'
import {
  CALENDAR_WEEKDAY_LABELS,
  buildCalendarGridRange,
  buildCalendarWeeks,
  formatMonthLabel,
  getManilaMonth,
  hasCalendarEntries,
  shiftMonth,
} from '@/utils/leaveCalendarDisplay.js'

function buildDays(dateFrom, dayCount, entriesByDate) {
  const startTimestamp = Date.parse(dateFrom)
  return Array.from({ length: dayCount }, (_unused, dayIndex) => {
    const dayDate = new Date(startTimestamp + dayIndex * 86400000).toISOString().slice(0, 10)
    return { date: dayDate, entries: entriesByDate[dayDate] ?? [] }
  })
}

describe('leaveCalendarDisplay', () => {
  it('finds the month and labels it', () => {
    expect(getManilaMonth('2031-03-15')).toBe('2031-03')
    expect(formatMonthLabel('2031-03')).toBe('March 2031')
    expect(formatMonthLabel('2031-13')).toBe('—')
    expect(formatMonthLabel('')).toBe('—')
    expect(CALENDAR_WEEKDAY_LABELS).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])
  })

  it('shifts across a year end both ways', () => {
    expect(shiftMonth('2031-01', -1)).toBe('2030-12')
    expect(shiftMonth('2031-12', 1)).toBe('2032-01')
    expect(shiftMonth('2031-05', 1)).toBe('2031-06')
    expect(shiftMonth('bad', 1)).toBe('')
  })

  it('pads the month to a Monday-first grid within 42 dates', () => {
    expect(buildCalendarGridRange('2031-03')).toEqual({ date_from: '2031-02-24', date_to: '2031-04-06' })
    expect(buildCalendarGridRange('2027-02')).toEqual({ date_from: '2027-02-01', date_to: '2027-02-28' })
    expect(buildCalendarGridRange('2032-02')).toEqual({ date_from: '2032-01-26', date_to: '2032-02-29' })
    expect(buildCalendarGridRange('2030-12')).toEqual({ date_from: '2030-11-25', date_to: '2031-01-05' })
    expect(buildCalendarGridRange('nope')).toBeNull()
  })

  it('chunks the days into weeks and writes entry texts', () => {
    const calendarResponse = {
      days: buildDays('2027-02-01', 28, {
        '2027-02-03': [
          {
            leave_request_id: 7,
            employee: { last_name: 'Cruz', first_name: 'Ana' },
            leave_type: { code: 'SIL' },
            half_day_portion: 'am',
          },
        ],
      }),
    }
    const calendarWeeks = buildCalendarWeeks('2027-02', calendarResponse)
    expect(calendarWeeks).toHaveLength(4)
    expect(calendarWeeks[0]).toHaveLength(7)
    expect(calendarWeeks[0][2]).toMatchObject({ date: '2027-02-03', dayNumber: 3, isInMonth: true })
    expect(calendarWeeks[0][2].entries).toEqual([{ key: 'entry-2027-02-03-7', text: 'Cruz, Ana · SIL · AM' }])
    expect(buildCalendarWeeks('2027-02', null)).toEqual([])
    const paddedWeeks = buildCalendarWeeks('2031-03', { days: buildDays('2031-02-24', 42, {}) })
    expect(paddedWeeks[0][0].isInMonth).toBe(false)
    expect(paddedWeeks[0][5].isInMonth).toBe(true)
    expect(hasCalendarEntries(calendarResponse, '2027-02')).toBe(true)
    expect(hasCalendarEntries({ days: buildDays('2027-02-01', 28, {}) }, '2027-02')).toBe(false)
    expect(hasCalendarEntries(null, '2027-02')).toBe(false)
  })
})
