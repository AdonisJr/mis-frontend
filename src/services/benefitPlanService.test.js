import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import {
  createBenefitPlan,
  createBenefitPlanRate,
  deactivateBenefitPlan,
  deleteBenefitPlan,
  fetchBenefitPlan,
  fetchBenefitPlans,
  reactivateBenefitPlan,
  updateBenefitPlan,
} from '@/services/benefitPlanService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

beforeEach(() => {
  vi.clearAllMocks()
})

describe('benefitPlanService', () => {
  it('lists the plans with the given params', async () => {
    http.get.mockResolvedValue({ data: { ok: true } })
    await expect(fetchBenefitPlans({ is_active: 1 })).resolves.toEqual({ ok: true })
    expect(http.get).toHaveBeenCalledWith('/hr/benefit-plans', { params: { is_active: 1 } })
  })

  it('fetches one plan', async () => {
    http.get.mockResolvedValue({ data: { ok: true } })
    await expect(fetchBenefitPlan(4)).resolves.toEqual({ ok: true })
    expect(http.get).toHaveBeenCalledWith('/hr/benefit-plans/4')
  })

  it('creates a plan', async () => {
    http.post.mockResolvedValue({ data: { ok: true } })
    await expect(createBenefitPlan({ name: 'Gold' })).resolves.toEqual({ ok: true })
    expect(http.post).toHaveBeenCalledWith('/hr/benefit-plans', { name: 'Gold' })
  })

  it('updates a plan', async () => {
    http.put.mockResolvedValue({ data: { ok: true } })
    await expect(updateBenefitPlan(4, { name: 'Gold' })).resolves.toEqual({ ok: true })
    expect(http.put).toHaveBeenCalledWith('/hr/benefit-plans/4', { name: 'Gold' })
  })

  it('deletes a plan', async () => {
    http.delete.mockResolvedValue({ data: { ok: true } })
    await expect(deleteBenefitPlan(4)).resolves.toEqual({ ok: true })
    expect(http.delete).toHaveBeenCalledWith('/hr/benefit-plans/4')
  })

  it('deactivates a plan', async () => {
    http.put.mockResolvedValue({ data: { ok: true } })
    await expect(deactivateBenefitPlan(4)).resolves.toEqual({ ok: true })
    expect(http.put).toHaveBeenCalledWith('/hr/benefit-plans/4/deactivate')
  })

  it('reactivates a plan', async () => {
    http.put.mockResolvedValue({ data: { ok: true } })
    await expect(reactivateBenefitPlan(4)).resolves.toEqual({ ok: true })
    expect(http.put).toHaveBeenCalledWith('/hr/benefit-plans/4/reactivate')
  })

  it('adds a rate to a plan', async () => {
    http.post.mockResolvedValue({ data: { ok: true } })
    await expect(createBenefitPlanRate(4, { effective_from: '2026-01-01' })).resolves.toEqual({ ok: true })
    expect(http.post).toHaveBeenCalledWith('/hr/benefit-plans/4/rates', { effective_from: '2026-01-01' })
  })

  it('refuses an invalid plan id before any request', async () => {
    for (const badId of [0, -1, '5']) {
      await expect(fetchBenefitPlan(badId)).rejects.toThrow()
      await expect(updateBenefitPlan(badId, {})).rejects.toThrow()
      await expect(deleteBenefitPlan(badId)).rejects.toThrow()
      await expect(deactivateBenefitPlan(badId)).rejects.toThrow()
      await expect(reactivateBenefitPlan(badId)).rejects.toThrow()
      await expect(createBenefitPlanRate(badId, {})).rejects.toThrow()
    }
    for (const verb of [http.get, http.post, http.put, http.delete]) expect(verb).not.toHaveBeenCalled()
  })
})
