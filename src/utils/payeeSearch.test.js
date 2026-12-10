import { describe, it, expect } from 'vitest'
import { applyPayeeSearchChange, applyPayeeStatusChange, buildPayeeListParams, createPayeeFilters } from '@/utils/payeeSearch.js'

describe('payee filters', () => {
  it('starts on page 1 with no filters', () => {
    expect(createPayeeFilters()).toEqual({ search: '', status: '', page: 1 })
  })

  it('drops blanks and an unknown status from the params', () => {
    expect(buildPayeeListParams({ search: '  mer ', status: 'inactive', page: 3 })).toEqual({ page: 3, search: 'mer', status: 'inactive' })
    expect(buildPayeeListParams({ search: '', status: 'deleted', page: 0 })).toEqual({ page: 1 })
  })

  it('resets the page when the search or status changes', () => {
    const filters = { search: '', status: '', page: 4 }
    expect(applyPayeeSearchChange(filters, ' abc ')).toEqual({ search: 'abc', status: '', page: 1 })
    expect(applyPayeeStatusChange(filters, 'active')).toEqual({ search: '', status: 'active', page: 1 })
  })
})
