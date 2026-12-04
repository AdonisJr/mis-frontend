import { describe, it, expect } from 'vitest'
import {
  applyCloseoutCashierChange,
  applyCloseoutDateFromChange,
  applyCloseoutDateToChange,
  applyCloseoutStatusChange,
  buildCloseoutListParams,
  createCloseoutFilters,
} from '@/utils/closeoutSearch.js'

describe('createCloseoutFilters', () => {
  it('starts on submitted closeouts with blank dates and cashier', () => {
    expect(createCloseoutFilters()).toEqual({ dateFrom: '', dateTo: '', cashierId: '', status: 'submitted', page: 1 })
  })
})

describe('buildCloseoutListParams', () => {
  it('drops blanks and turns the cashier id into a number', () => {
    const closeoutFilters = { ...createCloseoutFilters(), cashierId: '4', page: 3 }
    expect(buildCloseoutListParams(closeoutFilters)).toEqual({ page: 3, cashier_id: 4, status: 'submitted' })
    expect(buildCloseoutListParams({ ...closeoutFilters, status: '', cashierId: '' })).toEqual({ page: 3 })
    expect(buildCloseoutListParams({ ...closeoutFilters, status: 'void' })).toEqual({ page: 3, cashier_id: 4 })
  })

  it('allows a one-sided range and refuses an inverted one', () => {
    const closeoutFilters = createCloseoutFilters()
    expect(buildCloseoutListParams({ ...closeoutFilters, dateFrom: '2026-12-01' })).toEqual({
      page: 1,
      date_from: '2026-12-01',
      status: 'submitted',
    })
    expect(buildCloseoutListParams({ ...closeoutFilters, dateTo: '2026-12-04' })).toMatchObject({ date_to: '2026-12-04' })
    expect(buildCloseoutListParams({ ...closeoutFilters, dateFrom: '2026-12-05', dateTo: '2026-12-04' })).toBeNull()
  })
})

describe('apply changes', () => {
  it('sets the field and resets the page', () => {
    const closeoutFilters = { ...createCloseoutFilters(), page: 5 }
    expect(applyCloseoutDateFromChange(closeoutFilters, '2026-12-01')).toMatchObject({ dateFrom: '2026-12-01', page: 1 })
    expect(applyCloseoutDateToChange(closeoutFilters, '2026-12-04')).toMatchObject({ dateTo: '2026-12-04', page: 1 })
    expect(applyCloseoutCashierChange(closeoutFilters, '4')).toMatchObject({ cashierId: '4', page: 1 })
    expect(applyCloseoutStatusChange(closeoutFilters, null)).toMatchObject({ status: '', page: 1 })
  })
})
