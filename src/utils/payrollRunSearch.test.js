import { describe, it, expect } from 'vitest'
import { applyPayrollRunFilterChange, buildPayrollRunParams, createPayrollRunFilters } from '@/utils/payrollRunSearch.js'

describe('payroll run search', () => {
  it('starts empty on page 1 and sends only the page', () => {
    expect(createPayrollRunFilters()).toEqual({ status: '', type: '', purpose: '', dateFrom: '', dateTo: '', page: 1 })
    expect(buildPayrollRunParams(createPayrollRunFilters())).toEqual({ page: 1 })
  })

  it('sends every filled filter', () => {
    expect(
      buildPayrollRunParams({ status: 'computed', type: 'off_cycle', dateFrom: '2031-03-01', dateTo: '2031-03-31', page: 3 }),
    ).toEqual({ page: 3, status: 'computed', type: 'off_cycle', date_from: '2031-03-01', date_to: '2031-03-31' })
  })

  it('sends the purpose only for a known value', () => {
    expect(buildPayrollRunParams({ ...createPayrollRunFilters(), purpose: 'final_pay' })).toEqual({ page: 1, purpose: 'final_pay' })
    expect(buildPayrollRunParams({ ...createPayrollRunFilters(), purpose: 'bonus' })).toEqual({ page: 1 })
  })

  it('drops an unknown option and an unreal date', () => {
    expect(buildPayrollRunParams({ status: 'void', type: 'weekly', dateFrom: '2031-02-30', dateTo: '', page: 0 })).toEqual({ page: 1 })
  })

  it('resets the page on a change and ignores unknown keys and page', () => {
    const filters = { ...createPayrollRunFilters(), page: 4 }
    expect(applyPayrollRunFilterChange(filters, { key: 'status', value: 'draft' })).toMatchObject({ status: 'draft', page: 1 })
    expect(applyPayrollRunFilterChange(filters, { key: 'search', value: 'x' })).toBe(filters)
    expect(applyPayrollRunFilterChange(filters, { key: 'page', value: 9 })).toBe(filters)
  })
})
