import { describe, it, expect } from 'vitest'
import { buildInterviewDeleteMessage, buildInterviewRows, formatScheduleText } from '@/utils/interviewDisplay.js'

describe('interviewDisplay', () => {
  it('formats the schedule with a 12-hour clock and keeps malformed text raw', () => {
    expect(formatScheduleText('2026-12-28 09:30')).toBe('Dec 28, 2026 9:30 AM')
    expect(formatScheduleText('2026-12-28 00:05')).toBe('Dec 28, 2026 12:05 AM')
    expect(formatScheduleText('2026-12-28 13:00')).toBe('Dec 28, 2026 1:00 PM')
    expect(formatScheduleText('soon')).toBe('soon')
  })

  it('builds rows with the rating as n / 5 and dashes for blanks', () => {
    const interviewRows = buildInterviewRows([
      { id: 1, scheduled_at: '2026-12-28 09:30', interviewers: 'HR', rating: 4, recommendation: 'Hire', notes: null },
      { id: 2, scheduled_at: '2026-12-29 14:00', interviewers: 'Head', rating: null, recommendation: null, notes: 'ok' },
    ])
    expect(interviewRows[0]).toEqual({
      id: 1,
      schedule: 'Dec 28, 2026 9:30 AM',
      interviewers: 'HR',
      rating: '4 / 5',
      recommendation: 'Hire',
      notes: '—',
    })
    expect(interviewRows[1].rating).toBe('—')
    expect(buildInterviewRows(undefined)).toEqual([])
  })

  it('names the schedule in the delete message', () => {
    expect(buildInterviewDeleteMessage({ scheduled_at: '2026-12-28 09:30' })).toBe(
      'Delete the interview on Dec 28, 2026 9:30 AM?',
    )
  })
})
