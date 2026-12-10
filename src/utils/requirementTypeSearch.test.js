import { describe, it, expect } from 'vitest'
import {
  applyRequirementTypeStatusChange,
  buildRequirementTypeListParams,
  createRequirementTypeFilters,
} from '@/utils/requirementTypeSearch.js'

describe('requirementTypeSearch', () => {
  it('starts with empty filters on page 1', () => {
    expect(createRequirementTypeFilters()).toEqual({ search: '', status: '', page: 1 })
  })

  it('omits empty search and status from the params', () => {
    expect(buildRequirementTypeListParams(createRequirementTypeFilters())).toEqual({ page: 1 })
  })

  it('drops an unknown status', () => {
    expect(buildRequirementTypeListParams({ search: '', status: 'archived', page: 2 })).toEqual({ page: 2 })
  })

  it('trims the search and keeps a known status', () => {
    const listParams = buildRequirementTypeListParams({ search: '  PSA ', status: 'active', page: 1 })
    expect(listParams).toEqual({ page: 1, search: 'PSA', status: 'active' })
  })

  it('resets the page on a status change', () => {
    const nextFilters = applyRequirementTypeStatusChange({ search: '', status: '', page: 4 }, 'inactive')
    expect(nextFilters).toEqual({ search: '', status: 'inactive', page: 1 })
  })
})
