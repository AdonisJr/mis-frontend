import { describe, it, expect } from 'vitest'
import {
  applyClaimProgramChange,
  applyClaimSchoolYearChange,
  applyClaimStatusChange,
  buildGovernmentClaimListParams,
  createGovernmentClaimFilters,
} from '@/utils/governmentClaimSearch.js'

describe('createGovernmentClaimFilters', () => {
  it('starts blank on the first page', () => {
    expect(createGovernmentClaimFilters()).toEqual({ schoolYearId: '', programId: '', status: '', page: 1 })
  })
})

describe('buildGovernmentClaimListParams', () => {
  it('drops blank filters and converts select strings to numbers', () => {
    expect(buildGovernmentClaimListParams(createGovernmentClaimFilters())).toEqual({ page: 1 })
    const claimFilters = { schoolYearId: '2', programId: '12', status: 'submitted', page: 3 }
    expect(buildGovernmentClaimListParams(claimFilters)).toEqual({
      page: 3,
      school_year_id: 2,
      discount_type_id: 12,
      status: 'submitted',
    })
  })

  it('drops an unknown status and falls back to page one for a bad page', () => {
    expect(buildGovernmentClaimListParams({ schoolYearId: '', programId: '', status: 'paid', page: 0 })).toEqual({ page: 1 })
  })
})

describe('filter changes', () => {
  it('reset the page', () => {
    const claimFilters = { schoolYearId: '', programId: '', status: '', page: 4 }
    expect(applyClaimSchoolYearChange(claimFilters, '2')).toMatchObject({ schoolYearId: '2', page: 1 })
    expect(applyClaimProgramChange(claimFilters, '3')).toMatchObject({ programId: '3', page: 1 })
    expect(applyClaimStatusChange(claimFilters, 'draft')).toMatchObject({ status: 'draft', page: 1 })
    expect(applyClaimStatusChange(claimFilters, null)).toMatchObject({ status: '', page: 1 })
  })
})
