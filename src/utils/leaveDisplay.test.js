import { describe, it, expect } from 'vitest'
import {
  HALF_DAY_PORTION_OPTIONS,
  LEAVE_REQUEST_STATUS_OPTIONS,
  formatDaysByYear,
  formatLeaveDayNumber,
  formatLeaveDays,
  formatLeaveRange,
  formatSignedLeaveDays,
  getHalfDayPortionShortLabel,
  getLeaveRequestStatusChip,
  getPaidChip,
} from '@/utils/leaveDisplay.js'

describe('leaveDisplay', () => {
  it('formats day numbers exactly, from strings and numbers', () => {
    expect(formatLeaveDayNumber('1.00')).toBe('1')
    expect(formatLeaveDayNumber('0.50')).toBe('0.5')
    expect(formatLeaveDayNumber('1.25')).toBe('1.25')
    expect(formatLeaveDayNumber('15.00')).toBe('15')
    expect(formatLeaveDayNumber('-2.50')).toBe('-2.5')
    expect(formatLeaveDayNumber('-0.50')).toBe('-0.5')
    expect(formatLeaveDayNumber('0.00')).toBe('0')
    expect(formatLeaveDayNumber(2)).toBe('2')
    expect(formatLeaveDayNumber(1.5)).toBe('1.5')
    expect(formatLeaveDayNumber('abc')).toBe('—')
    expect(formatLeaveDayNumber(null)).toBe('—')
  })

  it('uses day only for exactly one', () => {
    expect(formatLeaveDays('1.00')).toBe('1 day')
    expect(formatLeaveDays('0.50')).toBe('0.5 days')
    expect(formatLeaveDays(1.5)).toBe('1.5 days')
    expect(formatLeaveDays('0.00')).toBe('0 days')
    expect(formatLeaveDays(undefined)).toBe('—')
  })

  it('signs adjustments', () => {
    expect(formatSignedLeaveDays('1.25')).toBe('+1.25')
    expect(formatSignedLeaveDays('-2.00')).toBe('-2')
    expect(formatSignedLeaveDays('0.00')).toBe('0')
    expect(formatSignedLeaveDays('x')).toBe('—')
  })

  it('shows days by year only across two or more years, ascending', () => {
    expect(formatDaysByYear({ 2031: '1.00' })).toBe('')
    expect(formatDaysByYear(null)).toBe('')
    expect(formatDaysByYear({ 2031: '1.00', 2030: '2.00' })).toBe('2030: 2 days · 2031: 1 day')
  })

  it('formats a leave range with an optional portion', () => {
    expect(formatLeaveRange({ start_date: '2031-03-03', end_date: '2031-03-03' })).toBe('Mar 3, 2031')
    expect(formatLeaveRange({ start_date: '2031-03-03', end_date: '2031-03-03', half_day_portion: 'am' })).toBe('Mar 3, 2031 · AM')
    expect(formatLeaveRange({ start_date: '2031-03-03', end_date: '2031-03-05' })).toBe('Mar 3, 2031 – Mar 5, 2031')
    expect(formatLeaveRange({ start_date: '2031-03-03' })).toBe('—')
  })

  it('lists the portions with short labels', () => {
    expect(HALF_DAY_PORTION_OPTIONS.map((option) => option.label)).toEqual(['Morning (AM)', 'Afternoon (PM)'])
    expect(getHalfDayPortionShortLabel('pm')).toBe('PM')
    expect(getHalfDayPortionShortLabel('')).toBe('')
  })

  it('maps statuses to chips with words', () => {
    expect(LEAVE_REQUEST_STATUS_OPTIONS.map((option) => option.value)).toEqual(['pending', 'approved', 'rejected', 'cancelled'])
    expect(getLeaveRequestStatusChip('pending').colorClass).toBe('bg-warning-soft text-warning')
    expect(getLeaveRequestStatusChip('approved').colorClass).toBe('bg-success-soft text-success')
    expect(getLeaveRequestStatusChip('rejected').colorClass).toBe('bg-danger-soft text-danger')
    expect(getLeaveRequestStatusChip('cancelled').label).toBe('Cancelled')
    expect(getLeaveRequestStatusChip('weird')).toEqual({ label: '—', colorClass: 'bg-neutral-soft text-neutral' })
    expect(getPaidChip(true).label).toBe('Paid')
    expect(getPaidChip(false).label).toBe('Unpaid')
  })
})
