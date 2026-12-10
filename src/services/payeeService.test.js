import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import {
  createPayee,
  deactivatePayee,
  deletePayee,
  fetchAllPayees,
  fetchPayees,
  reactivatePayee,
  updatePayee,
} from '@/services/payeeService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

const PAYEE_PAYLOAD = { name: 'Meralco', tin: null, address: null, contact_no: null, email: null, default_expense_account_id: 5 }
const ID_MESSAGE = 'A valid payee id is required.'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('payee reads', () => {
  it('gets /payees with the params and returns the response data', async () => {
    http.get.mockResolvedValue({ data: { payees: [] } })
    await expect(fetchPayees({ status: 'active', page: 2 })).resolves.toEqual({ payees: [] })
    expect(http.get).toHaveBeenCalledWith('/payees', { params: { status: 'active', page: 2 } })
  })

  it('merges every page and keeps the filters on each call', async () => {
    http.get
      .mockResolvedValueOnce({ data: { payees: [{ id: 1 }], meta: { last_page: 3 } } })
      .mockResolvedValueOnce({ data: { payees: [{ id: 2 }], meta: { last_page: 3 } } })
      .mockResolvedValueOnce({ data: { payees: [{ id: 3 }], meta: { last_page: 3 } } })
    await expect(fetchAllPayees({ status: 'active' })).resolves.toEqual({ payees: [{ id: 1 }, { id: 2 }, { id: 3 }] })
    expect(http.get).toHaveBeenCalledTimes(3)
    expect(http.get).toHaveBeenNthCalledWith(1, '/payees', { params: { status: 'active', page: 1 } })
    expect(http.get).toHaveBeenNthCalledWith(3, '/payees', { params: { status: 'active', page: 3 } })
  })
})

describe('payee writes', () => {
  it('posts to /payees', async () => {
    http.post.mockResolvedValue({ data: { payee: { id: 1 } } })
    await expect(createPayee(PAYEE_PAYLOAD)).resolves.toEqual({ payee: { id: 1 } })
    expect(http.post).toHaveBeenCalledWith('/payees', PAYEE_PAYLOAD)
  })

  it('puts to /payees/{id}', async () => {
    http.put.mockResolvedValue({ data: { payee: { id: 4 } } })
    await expect(updatePayee(4, PAYEE_PAYLOAD)).resolves.toEqual({ payee: { id: 4 } })
    expect(http.put).toHaveBeenCalledWith('/payees/4', PAYEE_PAYLOAD)
  })

  it('puts the body-less deactivate call', async () => {
    http.put.mockResolvedValue({ data: { payee: { id: 4, is_active: false } } })
    await deactivatePayee(4)
    expect(http.put).toHaveBeenCalledWith('/payees/4/deactivate')
  })

  it('puts the body-less reactivate call', async () => {
    http.put.mockResolvedValue({ data: { payee: { id: 4, is_active: true } } })
    await reactivatePayee(4)
    expect(http.put).toHaveBeenCalledWith('/payees/4/reactivate')
  })

  it('deletes /payees/{id}', async () => {
    http.delete.mockResolvedValue({ data: '' })
    await expect(deletePayee(4)).resolves.toBe('')
    expect(http.delete).toHaveBeenCalledWith('/payees/4')
  })

  it('lets a rejected 422 error pass through unchanged', async () => {
    const validationError = { response: { status: 422, data: { errors: { name: ['x'] } } } }
    http.post.mockRejectedValue(validationError)
    await expect(createPayee({})).rejects.toBe(validationError)
  })

  it('throws before any request when the id is not a positive integer', async () => {
    await expect(updatePayee('4', {})).rejects.toThrow(ID_MESSAGE)
    await expect(deletePayee(0)).rejects.toThrow(ID_MESSAGE)
    expect(http.put).not.toHaveBeenCalled()
    expect(http.delete).not.toHaveBeenCalled()
  })
})
