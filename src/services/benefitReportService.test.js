import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import {
  fetchCoverageGaps,
  fetchEnrollmentReport,
  fetchPremiumSummary,
} from '@/services/benefitReportService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

beforeEach(() => {
  vi.clearAllMocks()
})

describe('benefitReportService', () => {
  it('fetches the enrollment report', async () => {
    http.get.mockResolvedValue({ data: { ok: true } })
    await expect(fetchEnrollmentReport({ benefit_plan_id: 4, as_of: '2026-12-25' })).resolves.toEqual({ ok: true })
    expect(http.get).toHaveBeenCalledWith('/hr/benefit-reports/enrollments', { params: { benefit_plan_id: 4, as_of: '2026-12-25' } })
  })

  it('fetches the premium summary', async () => {
    http.get.mockResolvedValue({ data: { ok: true } })
    await expect(fetchPremiumSummary({ year: 2026, month: 12 })).resolves.toEqual({ ok: true })
    expect(http.get).toHaveBeenCalledWith('/hr/benefit-reports/premium-summary', { params: { year: 2026, month: 12 } })
  })

  it('fetches the coverage gaps', async () => {
    http.get.mockResolvedValue({ data: { ok: true } })
    await expect(fetchCoverageGaps({ benefit_plan_id: 4 })).resolves.toEqual({ ok: true })
    expect(http.get).toHaveBeenCalledWith('/hr/benefit-reports/coverage-gaps', { params: { benefit_plan_id: 4 } })
  })
})
