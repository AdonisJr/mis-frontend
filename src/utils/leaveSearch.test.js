import { describe, it, expect } from 'vitest'
import {
  applyLeaveFilterChange,
  buildLeaveBalanceParams,
  buildLeaveCalendarParams,
  buildLeaveRequestParams,
  createLeaveBalanceFilters,
  createLeaveRequestFilters,
} from '@/utils/leaveSearch.js'

describe('leaveSearch', () => {
  it('defaults the request filters to pending', () => {
    expect(createLeaveRequestFilters()).toEqual({
      status: 'pending',
      employeeId: '',
      leaveTypeId: '',
      dateFrom: '',
      dateTo: '',
      page: 1,
    })
    expect(buildLeaveRequestParams(createLeaveRequestFilters())).toEqual({ page: 1, status: 'pending' })
  })

  it('builds request params, keeping cancelled and dropping unknown or bad values', () => {
    expect(
      buildLeaveRequestParams({
        status: 'cancelled',
        employeeId: '4',
        leaveTypeId: '2',
        dateFrom: '2031-03-01',
        dateTo: '2031-03-31',
        page: 3,
      }),
    ).toEqual({ page: 3, status: 'cancelled', employee_id: 4, leave_type_id: 2, date_from: '2031-03-01', date_to: '2031-03-31' })
    expect(buildLeaveRequestParams({ status: 'weird', employeeId: 'x', dateFrom: '2031-02-30', page: 0 })).toEqual({ page: 1 })
    expect(buildLeaveRequestParams({ status: '' })).toEqual({ page: 1 })
  })

  it('builds balance params with the year as a number and a normalized search', () => {
    expect(createLeaveBalanceFilters('2031')).toEqual({ year: '2031', leaveTypeId: '', departmentId: '', search: '', page: 1 })
    expect(
      buildLeaveBalanceParams({ year: '2031', leaveTypeId: '3', departmentId: '5', search: '  ana   cruz ', page: 2 }),
    ).toEqual({ page: 2, year: 2031, leave_type_id: 3, department_id: 5, search: 'ana cruz' })
    expect(buildLeaveBalanceParams({ year: 'abc', search: '   ' })).toEqual({ page: 1 })
  })

  it('resets the page when a filter changes and ignores unknown keys', () => {
    const changedFilters = applyLeaveFilterChange({ ...createLeaveRequestFilters(), page: 4 }, { key: 'status', value: 'approved' })
    expect(changedFilters).toMatchObject({ status: 'approved', page: 1 })
    const requestFilters = createLeaveRequestFilters()
    expect(applyLeaveFilterChange(requestFilters, { key: 'bogus', value: 'x' })).toBe(requestFilters)
  })

  it('builds the calendar params from the padded range and department', () => {
    expect(buildLeaveCalendarParams('2031-03', '')).toEqual({ date_from: '2031-02-24', date_to: '2031-04-06' })
    expect(buildLeaveCalendarParams('2027-02', '5')).toEqual({ date_from: '2027-02-01', date_to: '2027-02-28', department_id: 5 })
    expect(buildLeaveCalendarParams('bad', '5')).toBeNull()
  })
})
