import { describe, it, expect } from 'vitest'
import {
  HOLIDAY_TYPE_OPTIONS,
  buildHolidayDeleteMessage,
  buildHolidayRows,
  getHolidayTypeLabel,
} from '@/utils/holidayDisplay.js'

describe('holidayDisplay', () => {
  it('mirrors the four holiday types', () => {
    expect(HOLIDAY_TYPE_OPTIONS.map((option) => option.value)).toEqual([
      'regular',
      'special_non_working',
      'special_working',
      'school_declared_no_class',
    ])
  })

  it('labels a type and falls back for an unknown one', () => {
    expect(getHolidayTypeLabel('regular')).toBe('Regular holiday')
    expect(getHolidayTypeLabel('x')).toBe('—')
  })

  it('builds rows with a weekday date and Yes / No', () => {
    const [payRow, noPayRow] = buildHolidayRows([
      { id: 1, date: '2030-09-13', name: 'Fiesta', type: 'regular', is_pay_holiday: true },
      { id: 2, date: '2030-09-14', name: 'Class off', type: 'school_declared_no_class', is_pay_holiday: false },
    ])
    expect(payRow).toMatchObject({ dateText: 'Fri, Sep 13, 2030', payText: 'Yes', typeText: 'Regular holiday' })
    expect(noPayRow.payText).toBe('No')
    expect(buildHolidayRows(null)).toEqual([])
  })

  it('builds the delete message', () => {
    expect(buildHolidayDeleteMessage({ name: 'Fiesta', date: '2030-09-13' })).toContain('Fiesta')
  })
})
