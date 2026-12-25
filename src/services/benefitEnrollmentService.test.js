import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import {
  createBenefitEnrollment,
  deleteBenefitEnrollment,
  endBenefitEnrollment,
  fetchEmployeeEnrollments,
  fetchPlanEnrollments,
} from '@/services/benefitEnrollmentService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

beforeEach(() => {
  vi.clearAllMocks()
})

describe('benefitEnrollmentService', () => {
  it('lists the enrollments of a plan', async () => {
    http.get.mockResolvedValue({ data: { ok: true } })
    await expect(fetchPlanEnrollments(4, { status: 'active', page: 2 })).resolves.toEqual({ ok: true })
    expect(http.get).toHaveBeenCalledWith('/hr/benefit-plans/4/enrollments', { params: { status: 'active', page: 2 } })
  })

  it('lists the enrollments of an employee', async () => {
    http.get.mockResolvedValue({ data: { ok: true } })
    await expect(fetchEmployeeEnrollments(3)).resolves.toEqual({ ok: true })
    expect(http.get).toHaveBeenCalledWith('/hr/employees/3/benefit-enrollments')
  })

  it('enrolls an employee', async () => {
    http.post.mockResolvedValue({ data: { ok: true } })
    await expect(createBenefitEnrollment(3, { benefit_plan_id: 4 })).resolves.toEqual({ ok: true })
    expect(http.post).toHaveBeenCalledWith('/hr/employees/3/benefit-enrollments', { benefit_plan_id: 4 })
  })

  it('ends an enrollment', async () => {
    http.put.mockResolvedValue({ data: { ok: true } })
    await expect(endBenefitEnrollment(9, { end_date: '2026-12-31' })).resolves.toEqual({ ok: true })
    expect(http.put).toHaveBeenCalledWith('/hr/benefit-enrollments/9/end', { end_date: '2026-12-31' })
  })

  it('deletes an enrollment', async () => {
    http.delete.mockResolvedValue({ data: { ok: true } })
    await expect(deleteBenefitEnrollment(9)).resolves.toEqual({ ok: true })
    expect(http.delete).toHaveBeenCalledWith('/hr/benefit-enrollments/9')
  })

  it('refuses an invalid id before any request', async () => {
    for (const badId of [0, -1, '5']) {
      await expect(fetchPlanEnrollments(badId, {})).rejects.toThrow()
      await expect(fetchEmployeeEnrollments(badId)).rejects.toThrow()
      await expect(createBenefitEnrollment(badId, {})).rejects.toThrow()
      await expect(endBenefitEnrollment(badId, {})).rejects.toThrow()
      await expect(deleteBenefitEnrollment(badId)).rejects.toThrow()
    }
    for (const verb of [http.get, http.post, http.put, http.delete]) expect(verb).not.toHaveBeenCalled()
  })
})
