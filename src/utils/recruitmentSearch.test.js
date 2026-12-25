import { describe, it, expect } from 'vitest'
import {
  applyFilterChange,
  buildApplicantListParams,
  buildChecklistListParams,
  buildOpeningListParams,
  createApplicantFilters,
  createChecklistFilters,
  createOpeningFilters,
} from '@/utils/recruitmentSearch.js'

describe('recruitmentSearch', () => {
  it('sends only the page for the default opening filters and drops an unknown status', () => {
    expect(buildOpeningListParams(createOpeningFilters())).toEqual({ page: 1 })
    expect(buildOpeningListParams({ status: 'open', page: 2 })).toEqual({ status: 'open', page: 2 })
    expect(buildOpeningListParams({ status: 'bogus', page: 0 })).toEqual({ page: 1 })
  })

  it('sends a normalized search and a known source for applicants', () => {
    const applicantParams = buildApplicantListParams({ search: '  ana   cruz ', source: 'referral', page: 3 })
    expect(applicantParams).toEqual({ page: 3, search: 'ana cruz', source: 'referral' })
    expect(buildApplicantListParams({ search: '', source: 'radio', page: 1 })).toEqual({ page: 1 })
  })

  it('shows pending checklists first and sends the complete status when chosen', () => {
    expect(createChecklistFilters()).toEqual({ search: '', status: 'pending', page: 1 })
    expect(buildChecklistListParams(createChecklistFilters())).toEqual({ page: 1, status: 'pending' })
    expect(buildChecklistListParams({ search: 'x', status: 'complete', page: 1 })).toEqual({
      page: 1,
      search: 'x',
      status: 'complete',
    })
    expect(buildChecklistListParams({ search: '', status: '', page: 1 })).toEqual({ page: 1 })
  })

  it('goes back to page 1 when a filter changes', () => {
    expect(applyFilterChange({ status: '', page: 4 }, { status: 'open' })).toEqual({ status: 'open', page: 1 })
    expect(applyFilterChange(createApplicantFilters(), { search: 'a' }).page).toBe(1)
  })

  it('creates empty applicant and opening filters on page 1', () => {
    expect(createApplicantFilters()).toEqual({ search: '', source: '', page: 1 })
    expect(createOpeningFilters()).toEqual({ status: '', page: 1 })
  })
})
