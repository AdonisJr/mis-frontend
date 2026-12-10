import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import {
  closeAccountingPeriod,
  fetchAccountingYear,
  postYearEndClose,
  prepareYearEndClose,
  reopenAccountingPeriod,
  undoYearEndClose,
} from '@/services/accountingPeriodService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn() },
}))

beforeEach(() => {
  vi.clearAllMocks()
})

describe('accountingPeriodService', () => {
  it('fetches an accounting year with its params', async () => {
    const body = { accounting_year: { year: 2030 } }
    http.get.mockResolvedValue({ data: body })

    await expect(fetchAccountingYear({ year: 2030 })).resolves.toBe(body)
    expect(http.get).toHaveBeenCalledWith('/accounting-periods', { params: { year: 2030 } })
  })

  it('posts the close body', async () => {
    const body = { accounting_year: {} }
    http.post.mockResolvedValue({ data: body })

    await expect(closeAccountingPeriod({ year: 2030, month: 3 })).resolves.toBe(body)
    expect(http.post).toHaveBeenCalledWith('/accounting-periods/close', { year: 2030, month: 3 })
  })

  it('posts the reopen body', async () => {
    const body = { accounting_year: {} }
    http.post.mockResolvedValue({ data: body })

    await expect(reopenAccountingPeriod({ year: 2030, month: 3, reason: 'Fix' })).resolves.toBe(body)
    expect(http.post).toHaveBeenCalledWith('/accounting-periods/reopen', { year: 2030, month: 3, reason: 'Fix' })
  })

  it('prepares a year-end close', async () => {
    const body = { accounting_year: {} }
    http.post.mockResolvedValue({ data: body })

    await expect(prepareYearEndClose({ year: 2030 })).resolves.toBe(body)
    expect(http.post).toHaveBeenCalledWith('/year-end-closes/prepare', { year: 2030 })
  })

  it('posts a year-end close', async () => {
    const body = { accounting_year: {} }
    http.post.mockResolvedValue({ data: body })

    await expect(postYearEndClose({ year: 2030 })).resolves.toBe(body)
    expect(http.post).toHaveBeenCalledWith('/year-end-closes/post', { year: 2030 })
  })

  it('undoes a year-end close with a reason', async () => {
    const body = { accounting_year: {} }
    http.post.mockResolvedValue({ data: body })

    await expect(undoYearEndClose({ year: 2030, reason: 'Wrong' })).resolves.toBe(body)
    expect(http.post).toHaveBeenCalledWith('/year-end-closes/undo', { year: 2030, reason: 'Wrong' })
  })

  it('passes a rejected 422 error through unchanged', async () => {
    const error = { response: { status: 422, data: { message: 'Invalid' } } }
    http.post.mockRejectedValue(error)

    await expect(closeAccountingPeriod({ year: 2030, month: 3 })).rejects.toBe(error)
  })
})
