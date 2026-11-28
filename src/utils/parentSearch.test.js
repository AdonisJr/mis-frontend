import { describe, it, expect } from 'vitest'
import { PARENT_STATUS_OPTIONS, buildParentListParams, createParentFilters } from '@/utils/parentSearch.js'

describe('createParentFilters', () => {
  it('starts with no search, no status and page 1', () => {
    expect(createParentFilters()).toEqual({ search: '', status: '', page: 1 })
  })
})

describe('buildParentListParams', () => {
  it('sends only the page by default', () => {
    expect(buildParentListParams(createParentFilters())).toEqual({ page: 1 })
  })

  it('sends a normalised search and the status', () => {
    const parentFilters = { search: '  Maria  Cruz ', status: 'inactive', page: 2 }
    expect(buildParentListParams(parentFilters)).toEqual({ page: 2, search: 'Maria Cruz', status: 'inactive' })
  })

  it('sends a typed mobile number in the 09 form', () => {
    expect(buildParentListParams({ search: '0917 123 4567', page: 1 }).search).toBe('09171234567')
    expect(buildParentListParams({ search: '+63 917 123 4567', page: 1 }).search).toBe('09171234567')
    expect(buildParentListParams({ search: '0917', page: 1 }).search).toBe('0917')
  })

  it('falls back to page 1, drops a non-string status and lists the statuses', () => {
    expect(buildParentListParams({ search: '', status: 3, page: 0 })).toEqual({ page: 1 })
    expect(PARENT_STATUS_OPTIONS.map((option) => option.value)).toEqual(['active', 'must_change_password', 'inactive'])
  })
})
