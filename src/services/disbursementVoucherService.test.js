import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import {
  approveDisbursementVoucher,
  cancelDisbursementVoucher,
  createDisbursementVoucher,
  fetchDisbursementVoucher,
  fetchDisbursementVouchers,
  releaseDisbursementVoucher,
  updateDisbursementVoucher,
  voidDisbursementVoucher,
} from '@/services/disbursementVoucherService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn() },
}))

const VOUCHER_PAYLOAD = { payee_id: 3, lines: [{ account_id: 5, amount: '1500.00' }] }
const ID_MESSAGE = 'A valid disbursement voucher id is required.'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('disbursement voucher reads', () => {
  it('gets the list with the params', async () => {
    http.get.mockResolvedValue({ data: { disbursement_vouchers: [] } })
    await expect(fetchDisbursementVouchers({ status: 'draft', page: 2 })).resolves.toEqual({ disbursement_vouchers: [] })
    expect(http.get).toHaveBeenCalledWith('/disbursement-vouchers', { params: { status: 'draft', page: 2 } })
  })

  it('gets one voucher', async () => {
    http.get.mockResolvedValue({ data: { disbursement_voucher: { id: 7 } } })
    await expect(fetchDisbursementVoucher(7)).resolves.toEqual({ disbursement_voucher: { id: 7 } })
    expect(http.get).toHaveBeenCalledWith('/disbursement-vouchers/7')
  })
})

describe('disbursement voucher writes', () => {
  it('posts a new voucher', async () => {
    http.post.mockResolvedValue({ data: { disbursement_voucher: { id: 1 } } })
    await createDisbursementVoucher(VOUCHER_PAYLOAD)
    expect(http.post).toHaveBeenCalledWith('/disbursement-vouchers', VOUCHER_PAYLOAD)
  })

  it('puts the full voucher body on update', async () => {
    http.put.mockResolvedValue({ data: { disbursement_voucher: { id: 7 } } })
    await updateDisbursementVoucher(7, VOUCHER_PAYLOAD)
    expect(http.put).toHaveBeenCalledWith('/disbursement-vouchers/7', VOUCHER_PAYLOAD)
  })

  it('approves with a body-less put', async () => {
    http.put.mockResolvedValue({ data: { disbursement_voucher: { id: 7 } } })
    await approveDisbursementVoucher(7)
    expect(http.put).toHaveBeenCalledWith('/disbursement-vouchers/7/approve')
  })

  it('releases with the release body', async () => {
    http.put.mockResolvedValue({ data: { disbursement_voucher: { id: 7 } } })
    const releasePayload = { release_date: '2026-12-10', bank_reference: 'BT-889' }
    await releaseDisbursementVoucher(7, releasePayload)
    expect(http.put).toHaveBeenCalledWith('/disbursement-vouchers/7/release', releasePayload)
  })

  it('cancels with a body-less put', async () => {
    http.put.mockResolvedValue({ data: { disbursement_voucher: { id: 7 } } })
    await cancelDisbursementVoucher(7)
    expect(http.put).toHaveBeenCalledWith('/disbursement-vouchers/7/cancel')
  })

  it('voids with the reason and lets a 422 pass through unchanged', async () => {
    http.put.mockResolvedValue({ data: { disbursement_voucher: { id: 7 } } })
    await voidDisbursementVoucher(7, { void_reason: 'Wrong payee' })
    expect(http.put).toHaveBeenCalledWith('/disbursement-vouchers/7/void', { void_reason: 'Wrong payee' })
    const validationError = { response: { status: 422, data: { errors: { void_reason: ['x'] } } } }
    http.put.mockRejectedValue(validationError)
    await expect(voidDisbursementVoucher(7, {})).rejects.toBe(validationError)
  })

  it('throws before any request when the id is not a positive integer', async () => {
    await expect(fetchDisbursementVoucher('7')).rejects.toThrow(ID_MESSAGE)
    await expect(voidDisbursementVoucher(-1, {})).rejects.toThrow(ID_MESSAGE)
    expect(http.get).not.toHaveBeenCalled()
    expect(http.put).not.toHaveBeenCalled()
  })
})
