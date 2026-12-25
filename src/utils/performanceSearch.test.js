import { describe, it, expect } from 'vitest'
import {
  buildCycleListParams,
  buildCycleReviewListParams,
  buildQueueListParams,
  createCycleFilters,
  createCycleReviewFilters,
  createQueueFilters,
} from '@/utils/performanceSearch.js'

describe('performanceSearch', () => {
  it('builds cycle params and drops blank or unknown filters', () => {
    expect(buildCycleListParams(createCycleFilters())).toEqual({ page: 1 })
    expect(buildCycleListParams({ school_year_id: '3', status: 'open', page: 2 })).toEqual({ page: 2, school_year_id: 3, status: 'open' })
    expect(buildCycleListParams({ school_year_id: 'abc', status: 'bogus', page: 0 })).toEqual({ page: 1 })
  })

  it('always sends the cycle id and sends needs_reviewer as 1 only when checked', () => {
    expect(buildCycleReviewListParams(createCycleReviewFilters(), 6)).toEqual({ review_cycle_id: 6, page: 1 })
    const checkedFilters = { department_id: '2', status: 'submitted', needs_reviewer: true, page: 3 }
    expect(buildCycleReviewListParams(checkedFilters, 6)).toEqual({
      review_cycle_id: 6,
      page: 3,
      department_id: 2,
      status: 'submitted',
      needs_reviewer: 1,
    })
    expect(buildCycleReviewListParams({ ...checkedFilters, needs_reviewer: 'true' }, 6).needs_reviewer).toBeUndefined()
  })

  it('builds queue params with the status filter', () => {
    expect(buildQueueListParams(createQueueFilters())).toEqual({ page: 1 })
    expect(buildQueueListParams({ status: 'in_review', page: 2 })).toEqual({ page: 2, status: 'in_review' })
  })

  it('starts the filters on the first page', () => {
    expect(createCycleFilters().page).toBe(1)
    expect(createCycleReviewFilters().needs_reviewer).toBe(false)
    expect(createQueueFilters().status).toBe('')
  })
})
