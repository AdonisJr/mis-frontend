import { describe, expect, it } from 'vitest'
import {
  buildWelcomeGreeting,
  formatBannerDate,
  formatLastUpdatedLabel,
  getTimeOfDayGreeting,
} from '@/utils/dashboardDisplay.js'

function atHour(hour, minute) {
  return new Date(2026, 11, 2, hour, minute)
}

describe('getTimeOfDayGreeting', () => {
  it('greets the morning from 00:00 to 11:59', () => {
    expect(getTimeOfDayGreeting(atHour(0, 0))).toBe('Good morning')
    expect(getTimeOfDayGreeting(atHour(11, 59))).toBe('Good morning')
  })

  it('greets the afternoon from 12:00 to 17:59', () => {
    expect(getTimeOfDayGreeting(atHour(12, 0))).toBe('Good afternoon')
    expect(getTimeOfDayGreeting(atHour(17, 59))).toBe('Good afternoon')
  })

  it('greets the evening from 18:00 to 23:59', () => {
    expect(getTimeOfDayGreeting(atHour(18, 0))).toBe('Good evening')
    expect(getTimeOfDayGreeting(atHour(23, 59))).toBe('Good evening')
  })
})

describe('buildWelcomeGreeting', () => {
  it('adds the first name', () => {
    expect(buildWelcomeGreeting('Dela Cruz, Juan', atHour(9, 0))).toBe('Good morning, Juan')
  })

  it('drops the name when it is empty', () => {
    expect(buildWelcomeGreeting('', atHour(19, 0))).toBe('Good evening')
  })
})

describe('formatBannerDate', () => {
  it('formats the weekday, month, day and year', () => {
    expect(formatBannerDate(new Date(2026, 11, 2, 9, 0))).toBe('Wednesday, December 2, 2026')
  })
})

describe('formatLastUpdatedLabel', () => {
  it('formats the Manila time of the refresh', () => {
    expect(formatLastUpdatedLabel(new Date('2026-12-10T01:05:00Z'))).toBe('Last updated 9:05 AM')
  })

  it('returns an empty label without a valid date', () => {
    expect(formatLastUpdatedLabel(null)).toBe('')
    expect(formatLastUpdatedLabel(new Date('x'))).toBe('')
  })
})
