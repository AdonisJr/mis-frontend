import { describe, it, expect } from 'vitest'
import {
  PAY_FREQUENCY_OPTIONS,
  PAY_WEEKDAY_OPTIONS,
  buildGenerateResultMessage,
  buildPayPeriodRows,
  buildPeriodDeleteMessage,
  findAssignmentOn,
  findCurrentAssignment,
  formatCutoffLabel,
  formatOrdinal,
  formatPayDate,
  formatPeriodRange,
  formatScheduleRule,
  getFrequencyLabel,
  getPeriodStatusChip,
  isPayScheduleRuleLocked,
  listGenerateYearOptions,
} from '@/utils/payPeriodDisplay.js'

describe('frequency and weekday mirrors', () => {
  it('lists the three frequencies and seven weekdays', () => {
    expect(PAY_FREQUENCY_OPTIONS.map((option) => option.value)).toEqual(['semi_monthly', 'monthly', 'weekly'])
    expect(PAY_WEEKDAY_OPTIONS).toHaveLength(7)
    expect(PAY_WEEKDAY_OPTIONS[0]).toEqual({ value: '1', label: 'Monday' })
    expect(PAY_WEEKDAY_OPTIONS[6]).toEqual({ value: '7', label: 'Sunday' })
    expect(getFrequencyLabel('weekly')).toBe('Weekly')
    expect(getFrequencyLabel('daily')).toBe('—')
  })
})

describe('formatOrdinal', () => {
  it('adds the right suffix', () => {
    const expected = { 1: '1st', 2: '2nd', 3: '3rd', 4: '4th', 11: '11th', 12: '12th', 13: '13th', 21: '21st', 22: '22nd', 23: '23rd', 27: '27th' }
    for (const [dayNumber, text] of Object.entries(expected)) {
      expect(formatOrdinal(Number(dayNumber))).toBe(text)
    }
  })
})

describe('formatScheduleRule', () => {
  it('describes each frequency', () => {
    expect(formatScheduleRule({ frequency: 'semi_monthly', first_cutoff_end_day: 15 })).toBe('1–15 paid on the 15th · 16–end paid on the last day')
    expect(formatScheduleRule({ frequency: 'semi_monthly', first_cutoff_end_day: 10 })).toBe('1–10 paid on the 10th · 11–end paid on the last day')
    expect(formatScheduleRule({ frequency: 'monthly' })).toBe('1st–last day, paid on the last day')
    expect(formatScheduleRule({ frequency: 'weekly', pay_weekday: '5' })).toBe('7 days ending Friday, paid Friday')
    expect(formatScheduleRule({ frequency: 'weekly', pay_weekday: 5 })).toBe('7 days ending Friday, paid Friday')
    expect(formatScheduleRule({ frequency: 'daily' })).toBe('—')
    expect(formatScheduleRule(null)).toBe('—')
  })
})

describe('formatCutoffLabel', () => {
  it('labels each frequency', () => {
    expect(formatCutoffLabel({ cutoff_index: 1 }, 'semi_monthly')).toBe('1st cut-off')
    expect(formatCutoffLabel({ cutoff_index: 2 }, 'semi_monthly')).toBe('2nd cut-off')
    expect(formatCutoffLabel({ cutoff_index: 1 }, 'monthly')).toBe('Monthly')
    expect(formatCutoffLabel({ cutoff_index: 3 }, 'weekly')).toBe('Week 3')
    expect(formatCutoffLabel({ cutoff_index: 3 }, 'other')).toBe('—')
  })
})

describe('date and period formatting', () => {
  it('shows the pay date with its weekday', () => {
    expect(formatPayDate('2027-01-15')).toBe('Fri, Jan 15, 2027')
    expect(formatPayDate('2028-02-29')).toBe('Tue, Feb 29, 2028')
    expect(formatPayDate('2027-02-29')).toBe('—')
    expect(formatPayDate('bad')).toBe('—')
    expect(formatPayDate(null)).toBe('—')
  })

  it('formats a period range and the status chips', () => {
    expect(formatPeriodRange({ start_date: '2027-01-01', end_date: '2027-01-15' })).toBe('Jan 1, 2027 – Jan 15, 2027')
    expect(getPeriodStatusChip('open').label).toBe('Open')
    expect(getPeriodStatusChip('in_payroll').label).toBe('In payroll')
    expect(getPeriodStatusChip('paid').label).toBe('Paid')
    expect(getPeriodStatusChip('x').label).toBe('—')
  })
})

describe('buildPayPeriodRows', () => {
  it('lets only open periods be deleted', () => {
    const rows = buildPayPeriodRows(
      [
        { id: 1, start_date: '2027-01-01', end_date: '2027-01-15', pay_date: '2027-01-15', cutoff_index: 1, status: 'open' },
        { id: 2, start_date: '2027-01-16', end_date: '2027-01-31', pay_date: '2027-01-29', cutoff_index: 2, status: 'paid' },
      ],
      'semi_monthly',
    )
    expect(rows.map((row) => row.canDelete)).toEqual([true, false])
    expect(rows[0]).toMatchObject({ key: 'period-1', id: 1, cutoffText: '1st cut-off', payDateText: 'Fri, Jan 15, 2027' })
    expect(buildPayPeriodRows(null, 'monthly')).toEqual([])
  })
})

describe('generate helpers', () => {
  it('offers the previous, current and next year as strings', () => {
    expect(listGenerateYearOptions(2027)).toEqual(['2026', '2027', '2028'])
  })

  it('words the result singular and plural', () => {
    expect(buildGenerateResultMessage({ created_count: 24, skipped_count: 0 })).toBe('24 periods generated, 0 already existed.')
    expect(buildGenerateResultMessage({ created_count: 0, skipped_count: 24 })).toBe('0 periods generated, 24 already existed.')
    expect(buildGenerateResultMessage({ created_count: 1, skipped_count: 0 })).toBe('1 period generated, 0 already existed.')
  })

  it('words the delete message', () => {
    expect(buildPeriodDeleteMessage({ start_date: '2027-01-01', end_date: '2027-01-15' })).toContain('Jan 1, 2027 – Jan 15, 2027')
  })
})

describe('assignments', () => {
  const assignments = [
    { id: 3, effective_from: '2027-06-01' },
    { id: 1, effective_from: '2027-01-01' },
    { id: 2, effective_from: '2027-01-01' },
  ]

  it('reads the current assignment', () => {
    expect(findCurrentAssignment({ current_assignment: { id: 3 } })).toEqual({ id: 3 })
    expect(findCurrentAssignment({ current_assignment: null })).toBeNull()
    expect(findCurrentAssignment(undefined)).toBeNull()
    expect(findCurrentAssignment({ current_assignment: 'x' })).toBeNull()
  })

  it('finds the assignment in effect on a date', () => {
    expect(findAssignmentOn(assignments, '2026-12-31')).toBeNull()
    expect(findAssignmentOn(assignments, '2027-01-01').id).toBe(2)
    expect(findAssignmentOn(assignments, '2027-03-01').id).toBe(2)
    expect(findAssignmentOn(assignments, '2027-06-01').id).toBe(3)
    expect(findAssignmentOn(null, '2027-06-01')).toBeNull()
  })

  it('locks the rules once periods exist', () => {
    expect(isPayScheduleRuleLocked({ has_periods: true })).toBe(true)
    expect(isPayScheduleRuleLocked({ has_periods: false })).toBe(false)
    expect(isPayScheduleRuleLocked(null)).toBe(false)
  })
})
