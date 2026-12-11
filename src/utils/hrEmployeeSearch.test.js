import { describe, it, expect } from 'vitest'
import {
  applyHrDepartmentChange,
  applyHrEmploymentTypeChange,
  applyHrPositionChange,
  applyHrStatusChange,
  buildHrEmployeeListParams,
  createHrEmployeeFilters,
} from '@/utils/hrEmployeeSearch.js'

describe('createHrEmployeeFilters', () => {
  it('starts blank on page 1', () => {
    expect(createHrEmployeeFilters()).toEqual({
      search: '',
      department_id: '',
      position_id: '',
      status: '',
      employment_type: '',
      page: 1,
    })
  })
})

describe('buildHrEmployeeListParams', () => {
  it('sends only the page for blank filters (the backend then lists active and on leave)', () => {
    expect(buildHrEmployeeListParams(createHrEmployeeFilters())).toEqual({ page: 1 })
  })

  it('turns string ids into numbers and normalises the search', () => {
    const employeeFilters = { ...createHrEmployeeFilters(), search: '  juan   cruz ', department_id: '3', position_id: '5' }
    expect(buildHrEmployeeListParams(employeeFilters)).toEqual({
      page: 1,
      search: 'juan cruz',
      department_id: 3,
      position_id: 5,
    })
  })

  it('drops an unknown status or type', () => {
    const employeeFilters = { ...createHrEmployeeFilters(), status: 'fired', employment_type: 'casual' }
    expect(buildHrEmployeeListParams(employeeFilters)).toEqual({ page: 1 })
    const knownFilters = { ...createHrEmployeeFilters(), status: 'separated', employment_type: 'part_time', page: 4 }
    expect(buildHrEmployeeListParams(knownFilters)).toEqual({ page: 4, status: 'separated', employment_type: 'part_time' })
  })
})

describe('filter change helpers', () => {
  it('reset the page to 1', () => {
    const onPageThree = { ...createHrEmployeeFilters(), page: 3 }
    expect(applyHrDepartmentChange(onPageThree, '2')).toMatchObject({ department_id: '2', page: 1 })
    expect(applyHrPositionChange(onPageThree, '4')).toMatchObject({ position_id: '4', page: 1 })
    expect(applyHrStatusChange(onPageThree, 'on_leave')).toMatchObject({ status: 'on_leave', page: 1 })
    expect(applyHrEmploymentTypeChange(onPageThree, 'regular')).toMatchObject({ employment_type: 'regular', page: 1 })
  })
})
