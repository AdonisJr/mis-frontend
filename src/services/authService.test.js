import { describe, it, expect, vi } from 'vitest'
import http from '@/services/http.js'
import { changeStaffPassword } from '@/services/authService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn() },
}))

describe('authService', () => {
  it('changes the staff password with the payload', async () => {
    const passwordPayload = { current_password: 'old', password: 'newpassword', password_confirmation: 'newpassword' }
    http.put.mockResolvedValue({ data: { user: { id: 1, must_change_password: false } } })
    await expect(changeStaffPassword(passwordPayload)).resolves.toEqual({ user: { id: 1, must_change_password: false } })
    expect(http.put).toHaveBeenCalledWith('/password', passwordPayload)
  })
})
