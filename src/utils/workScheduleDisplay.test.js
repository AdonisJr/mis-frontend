import { describe, it, expect } from 'vitest'
import {
  WORK_SCHEDULE_COLUMNS,
  buildScheduleDayLines,
  buildWorkScheduleDeleteMessage,
  buildWorkScheduleOptions,
  formatMinutesLabel,
  formatRestDays,
} from '@/utils/workScheduleDisplay.js'

function buildDay(weekday, endTime = '16:30') {
  return { weekday, start_time: '07:30', end_time: endTime }
}

describe('workScheduleDisplay', () => {
  it('lists the columns', () => {
    expect(WORK_SCHEDULE_COLUMNS.map((column) => column.key)).toEqual(['name', 'days', 'rest_days', 'break', 'grace', 'is_active'])
  })

  it('joins consecutive weekdays with equal times', () => {
    expect(buildScheduleDayLines({ days: [1, 2, 3, 4, 5].map((weekday) => buildDay(weekday)) })).toEqual([
      'Mon–Fri 7:30 AM – 4:30 PM',
    ])
  })

  it('splits a day with different times', () => {
    const days = [buildDay(1), buildDay(2), buildDay(3), buildDay(4), buildDay(5, '11:30')]
    expect(buildScheduleDayLines({ days })).toEqual(['Mon–Thu 7:30 AM – 4:30 PM', 'Fri 7:30 AM – 11:30 AM'])
  })

  it('keeps non-consecutive weekdays as singletons', () => {
    expect(buildScheduleDayLines({ days: [buildDay(1), buildDay(3)] })).toEqual([
      'Mon 7:30 AM – 4:30 PM',
      'Wed 7:30 AM – 4:30 PM',
    ])
    expect(buildScheduleDayLines({})).toEqual([])
  })

  it('formats rest days', () => {
    expect(formatRestDays({ rest_days: [6, 7] })).toBe('Sat, Sun')
    expect(formatRestDays({ rest_days: [] })).toBe('—')
  })

  it('formats minutes', () => {
    expect(formatMinutesLabel(15)).toBe('15 min')
    expect(formatMinutesLabel('60')).toBe('60 min')
    expect(formatMinutesLabel(null)).toBe('—')
  })

  it('offers active schedules only, with string values', () => {
    const schedules = [
      { id: 1, name: 'Regular', is_active: true },
      { id: 2, name: 'Old', is_active: false },
    ]
    expect(buildWorkScheduleOptions(schedules)).toEqual([{ value: '1', label: 'Regular' }])
  })

  it('builds the delete message', () => {
    expect(buildWorkScheduleDeleteMessage({ name: 'Half day' })).toBe('Delete Half day? This cannot be undone.')
  })
})
