import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import { fetchEmployerProfile, updateEmployerProfile } from '@/services/employerProfileService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), put: vi.fn() },
}))

beforeEach(() => {
  vi.clearAllMocks()
})

describe('employerProfileService', () => {
  it('fetches the profile path', async () => {
    http.get.mockResolvedValue({ data: { employer_profile: { tin: null } } })
    await expect(fetchEmployerProfile()).resolves.toEqual({ employer_profile: { tin: null } })
    expect(http.get).toHaveBeenCalledWith('/employer-profile')
  })

  it('puts the payload and returns the data', async () => {
    const profilePayload = { registered_name: 'SRPHS' }
    http.put.mockResolvedValue({ data: { employer_profile: profilePayload } })
    await expect(updateEmployerProfile(profilePayload)).resolves.toEqual({ employer_profile: profilePayload })
    expect(http.put).toHaveBeenCalledWith('/employer-profile', profilePayload)
  })

  it('lets a 422 pass through unchanged', async () => {
    const validationError = { response: { status: 422, data: { errors: { tin: ['x'] } } } }
    http.put.mockRejectedValue(validationError)
    await expect(updateEmployerProfile({})).rejects.toBe(validationError)
  })
})
