import { describe, it, expect } from 'vitest'
import {
  BEFORE_SEPARATION_MESSAGE,
  PART_PERCENT_MESSAGE,
  buildAnnualizationRunPayload,
  buildFinalPayRunPayload,
  buildThirteenthMonthRunPayload,
  createYearEndRunForm,
  findFinalPayDateError,
  findYearEndRunErrors,
  listUsableOptionIds,
  parsePartPercent,
} from '@/utils/yearEndRunForm.js'

function buildForm(overrides) {
  return { ...createYearEndRunForm('2026-12-20'), employee_ids: ['3', '5'], ...overrides }
}

describe('yearEndRunForm', () => {
  it('starts with the pay date, no employees and no percent', () => {
    expect(createYearEndRunForm('2026-12-20')).toEqual({ pay_date: '2026-12-20', employee_ids: [], percent: '' })
  })

  it('reads a blank percent as the full amount and a whole 1 to 99 as a number', () => {
    expect(parsePartPercent('')).toBeNull()
    expect(parsePartPercent('  ')).toBeNull()
    expect(parsePartPercent('1')).toBe(1)
    expect(parsePartPercent('50')).toBe(50)
    expect(parsePartPercent('99')).toBe(99)
  })

  it('refuses 0, 100, a fraction and text as a percent', () => {
    for (const badPercent of ['0', '100', '50.5', 'abc', '-5']) {
      expect(parsePartPercent(badPercent)).toBeNaN()
    }
  })

  it('shows the percent message for 13th month only', () => {
    expect(findYearEndRunErrors(buildForm({ percent: '100' }), 'thirteenth_month')).toEqual({ percent: [PART_PERCENT_MESSAGE] })
    expect(findYearEndRunErrors(buildForm({ percent: '' }), 'thirteenth_month')).toEqual({})
  })

  it('checks the pay date, and the employees except for final pay', () => {
    expect(findYearEndRunErrors(buildForm({ pay_date: '2026-02-30' }), 'annualization')).toHaveProperty('pay_date')
    expect(findYearEndRunErrors(buildForm({ employee_ids: [] }), 'annualization')).toHaveProperty('employee_ids')
    expect(findYearEndRunErrors(buildForm({ employee_ids: [] }), 'final_pay')).toEqual({})
    expect(findYearEndRunErrors(buildForm({ percent: '100' }), 'annualization')).toEqual({})
  })

  it('accepts a final-pay date on the separation date or later', () => {
    expect(findFinalPayDateError(buildForm({ pay_date: '2026-12-01' }), '2026-12-01')).toBe('')
    expect(findFinalPayDateError(buildForm({ pay_date: '2026-12-05' }), '2026-12-01')).toBe('')
  })

  it('refuses a final-pay date the day before the separation date', () => {
    expect(findFinalPayDateError(buildForm({ pay_date: '2026-11-30' }), '2026-12-01')).toBe(BEFORE_SEPARATION_MESSAGE)
  })

  it('builds the 13th-month payload with a number or null percent', () => {
    expect(buildThirteenthMonthRunPayload(buildForm({ percent: '50' }))).toEqual({
      pay_date: '2026-12-20',
      percent: 50,
      employee_ids: [3, 5],
    })
    expect(buildThirteenthMonthRunPayload(buildForm()).percent).toBeNull()
  })

  it('builds the annualization and final-pay payloads with their own keys', () => {
    expect(buildAnnualizationRunPayload(buildForm({ percent: '50' }))).toEqual({ pay_date: '2026-12-20', employee_ids: [3, 5] })
    expect(buildFinalPayRunPayload(buildForm())).toEqual({ pay_date: '2026-12-20' })
  })

  it('lists only the usable option values', () => {
    const pickerOptions = [
      { value: '1', label: 'A', isUsable: true },
      { value: '2', label: 'B — nothing due', isUsable: false },
      { value: '3', label: 'C', isUsable: true },
    ]
    expect(listUsableOptionIds(pickerOptions)).toEqual(['1', '3'])
    expect(listUsableOptionIds(null)).toEqual([])
  })
})
