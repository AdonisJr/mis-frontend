import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import * as performanceService from '@/services/performanceService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

const PAYLOAD = { note: 'ok' }
const ID_TAKING_CALLS = [
  'updateReviewTemplate',
  'deleteReviewTemplate',
  'copyReviewTemplate',
  'deactivateReviewTemplate',
  'reactivateReviewTemplate',
  'fetchReviewCycle',
  'updateReviewCycle',
  'deleteReviewCycle',
  'openReviewCycle',
  'closeReviewCycle',
  'fetchEmployeePerformanceReviews',
  'reassignReviewer',
  'reopenReview',
  'acknowledgeReview',
  'fetchReview',
  'saveReviewScores',
  'replaceReviewGoals',
  'submitReview',
  'createReviewObservation',
  'updateReviewObservation',
  'deleteReviewObservation',
]

const CALL_CASES = [
  ['fetchReviewTemplates', [], 'get', ['/hr/review-templates', undefined]],
  ['createReviewTemplate', [PAYLOAD], 'post', ['/hr/review-templates', PAYLOAD]],
  ['updateReviewTemplate', [4, PAYLOAD], 'put', ['/hr/review-templates/4', PAYLOAD]],
  ['deleteReviewTemplate', [4], 'delete', ['/hr/review-templates/4']],
  ['copyReviewTemplate', [4, 'Copy of A'], 'post', ['/hr/review-templates/4/copy', { name: 'Copy of A' }]],
  ['deactivateReviewTemplate', [4], 'put', ['/hr/review-templates/4/deactivate']],
  ['reactivateReviewTemplate', [4], 'put', ['/hr/review-templates/4/reactivate']],
  ['fetchReviewCycles', [{ page: 2 }], 'get', ['/hr/review-cycles', { params: { page: 2 } }]],
  ['fetchReviewCycle', [6], 'get', ['/hr/review-cycles/6', undefined]],
  ['createReviewCycle', [PAYLOAD], 'post', ['/hr/review-cycles', PAYLOAD]],
  ['updateReviewCycle', [6, PAYLOAD], 'put', ['/hr/review-cycles/6', PAYLOAD]],
  ['deleteReviewCycle', [6], 'delete', ['/hr/review-cycles/6']],
  ['openReviewCycle', [6], 'put', ['/hr/review-cycles/6/open']],
  ['closeReviewCycle', [6], 'put', ['/hr/review-cycles/6/close']],
  ['fetchPerformanceReviews', [{ review_cycle_id: 6 }], 'get', ['/hr/performance-reviews', { params: { review_cycle_id: 6 } }]],
  ['fetchEmployeePerformanceReviews', [9], 'get', ['/hr/employees/9/performance-reviews', undefined]],
  ['reassignReviewer', [3, 12], 'put', ['/hr/performance-reviews/3/reviewer', { reviewer_employee_id: 12 }]],
  ['reopenReview', [3, PAYLOAD], 'put', ['/hr/performance-reviews/3/reopen', PAYLOAD]],
  ['acknowledgeReview', [3, PAYLOAD], 'put', ['/hr/performance-reviews/3/acknowledge', PAYLOAD]],
  ['fetchReview', [3], 'get', ['/hr/performance-reviews/3', undefined]],
  ['saveReviewScores', [3, PAYLOAD], 'put', ['/hr/performance-reviews/3/scores', PAYLOAD]],
  ['replaceReviewGoals', [3, PAYLOAD], 'put', ['/hr/performance-reviews/3/goals', PAYLOAD]],
  ['submitReview', [3, PAYLOAD], 'put', ['/hr/performance-reviews/3/submit', PAYLOAD]],
  ['createReviewObservation', [3, PAYLOAD], 'post', ['/hr/performance-reviews/3/observations', PAYLOAD]],
  ['updateReviewObservation', [5, PAYLOAD], 'put', ['/hr/review-observations/5', PAYLOAD]],
  ['deleteReviewObservation', [5], 'delete', ['/hr/review-observations/5']],
]

beforeEach(() => {
  vi.clearAllMocks()
  http.get.mockResolvedValue({ data: { ok: true } })
  http.post.mockResolvedValue({ data: { ok: true } })
  http.put.mockResolvedValue({ data: { ok: true } })
  http.delete.mockResolvedValue({ data: { ok: true } })
})

describe('performanceService', () => {
  it.each(CALL_CASES)('%s calls the right endpoint', async (callName, callArgs, httpMethod, expectedArgs) => {
    await expect(performanceService[callName](...callArgs)).resolves.toEqual({ ok: true })
    expect(http[httpMethod]).toHaveBeenCalledWith(...expectedArgs)
  })

  it('rejects a bad id before any request', async () => {
    for (const callName of ID_TAKING_CALLS) {
      for (const badId of [0, -1, '5']) {
        await expect(performanceService[callName](badId, PAYLOAD)).rejects.toThrow('A valid record id is required.')
      }
    }
    expect(http.get).not.toHaveBeenCalled()
    expect(http.put).not.toHaveBeenCalled()
    expect(http.post).not.toHaveBeenCalled()
    expect(http.delete).not.toHaveBeenCalled()
  })
})
