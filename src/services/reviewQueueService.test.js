import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import * as reviewQueueService from '@/services/reviewQueueService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

const PAYLOAD = { note: 'ok' }
const ID_TAKING_CALLS = [
  'fetchReview',
  'saveReviewScores',
  'replaceReviewGoals',
  'submitReview',
  'createReviewObservation',
  'updateReviewObservation',
  'deleteReviewObservation',
]

const CALL_CASES = [
  ['fetchQueueReviews', [{ page: 2 }], 'get', ['/me/review-queue', { params: { page: 2 } }]],
  ['fetchReview', [3], 'get', ['/me/review-queue/3', undefined]],
  ['saveReviewScores', [3, PAYLOAD], 'put', ['/me/review-queue/3/scores', PAYLOAD]],
  ['replaceReviewGoals', [3, PAYLOAD], 'put', ['/me/review-queue/3/goals', PAYLOAD]],
  ['submitReview', [3, PAYLOAD], 'put', ['/me/review-queue/3/submit', PAYLOAD]],
  ['createReviewObservation', [3, PAYLOAD], 'post', ['/me/review-queue/3/observations', PAYLOAD]],
  ['updateReviewObservation', [5, PAYLOAD], 'put', ['/me/review-queue/observations/5', PAYLOAD]],
  ['deleteReviewObservation', [5], 'delete', ['/me/review-queue/observations/5']],
]

beforeEach(() => {
  vi.clearAllMocks()
  http.get.mockResolvedValue({ data: { ok: true } })
  http.post.mockResolvedValue({ data: { ok: true } })
  http.put.mockResolvedValue({ data: { ok: true } })
  http.delete.mockResolvedValue({ data: { ok: true } })
})

describe('reviewQueueService', () => {
  it.each(CALL_CASES)('%s calls the right endpoint', async (callName, callArgs, httpMethod, expectedArgs) => {
    await expect(reviewQueueService[callName](...callArgs)).resolves.toEqual({ ok: true })
    expect(http[httpMethod]).toHaveBeenCalledWith(...expectedArgs)
  })

  it('rejects a bad id before any request', async () => {
    for (const callName of ID_TAKING_CALLS) {
      for (const badId of [0, -1, '5']) {
        await expect(reviewQueueService[callName](badId, PAYLOAD)).rejects.toThrow('A valid record id is required.')
      }
    }
    expect(http.get).not.toHaveBeenCalled()
    expect(http.put).not.toHaveBeenCalled()
    expect(http.post).not.toHaveBeenCalled()
    expect(http.delete).not.toHaveBeenCalled()
  })
})
