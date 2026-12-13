import { describe, it, expect } from 'vitest'
import {
  applyRequestFilterChange,
  buildDtrParams,
  buildRequestParams,
  createDtrFilters,
  createRequestFilters,
  pickDefaultSchedule,
} from '@/utils/timekeepingSearch.js'

describe('DTR filters', () => {
  it('starts empty on page 1', () => {
    expect(createDtrFilters()).toEqual({ payPeriodId: '', departmentId: '', search: '', page: 1 })
  })

  it('builds params with numbers, omitting blanks, and null without a period', () => {
    const dtrFilters = { payPeriodId: '9', departmentId: '', search: '  Ana   Cruz ', page: 2 }
    expect(buildDtrParams(dtrFilters)).toEqual({ pay_period_id: 9, page: 2, search: 'Ana Cruz' })
    expect(buildDtrParams({ ...dtrFilters, departmentId: '3' })).toMatchObject({ department_id: 3 })
    expect(buildDtrParams({ ...dtrFilters, payPeriodId: '' })).toBeNull()
  })
})

describe('request filters', () => {
  it('defaults to the pending queue', () => {
    expect(createRequestFilters()).toEqual({ status: 'pending', employeeId: '', dateFrom: '', dateTo: '', page: 1 })
  })

  it('builds params, dropping an unknown status and an invalid date', () => {
    const requestFilters = { status: 'approved', employeeId: '4', dateFrom: '2030-09-01', dateTo: '2030-02-30', page: 3 }
    expect(buildRequestParams(requestFilters)).toEqual({ page: 3, status: 'approved', employee_id: 4, date_from: '2030-09-01' })
    expect(buildRequestParams({ ...createRequestFilters(), status: 'bogus' })).toEqual({ page: 1 })
  })

  it('resets the page when a filter changes', () => {
    const changed = applyRequestFilterChange({ ...createRequestFilters(), page: 4 }, { key: 'status', value: 'approved' })
    expect(changed).toMatchObject({ status: 'approved', page: 1 })
  })
})

describe('pickDefaultSchedule', () => {
  it('prefers the default, then the first, then null', () => {
    expect(pickDefaultSchedule([{ id: 1 }, { id: 2, is_default: true }]).id).toBe(2)
    expect(pickDefaultSchedule([{ id: 1 }, { id: 2 }]).id).toBe(1)
    expect(pickDefaultSchedule([])).toBeNull()
  })

  it('skips an inactive default and falls back to an active schedule', () => {
    const schedules = [
      { id: 1, is_active: false, is_default: true },
      { id: 2, is_active: true },
    ]
    expect(pickDefaultSchedule(schedules).id).toBe(2)
  })
})
