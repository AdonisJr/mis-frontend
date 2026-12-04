import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import {
  createBankDeposit,
  fetchBankDeposit,
  fetchBankDeposits,
  fetchUndepositedCollections,
  voidBankDeposit,
} from '@/services/bankDepositService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

const ID_MESSAGE = 'A valid bank deposit id is required.'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('bankDepositService', () => {
  it('fetchBankDeposits sends the filter params', async () => {
    const listBody = { bank_deposits: [], meta: {} }
    http.get.mockResolvedValue({ data: listBody })
    const result = await fetchBankDeposits({ status: 'valid', page: 1 })
    expect(http.get).toHaveBeenCalledWith('/bank-deposits', { params: { status: 'valid', page: 1 } })
    expect(result).toEqual(listBody)
  })

  it('fetchBankDeposit gets one deposit', async () => {
    const depositBody = { bank_deposit: { id: 3 } }
    http.get.mockResolvedValue({ data: depositBody })
    const result = await fetchBankDeposit(3)
    expect(http.get).toHaveBeenCalledWith('/bank-deposits/3')
    expect(result).toEqual(depositBody)
  })

  it('createBankDeposit posts the payload', async () => {
    const depositPayload = { deposit_date: '2026-12-04', slip_reference: 'SLIP-1', closeouts: [] }
    const depositBody = { bank_deposit: { id: 1 } }
    http.post.mockResolvedValue({ data: depositBody })
    const result = await createBankDeposit(depositPayload)
    expect(http.post).toHaveBeenCalledWith('/bank-deposits', depositPayload)
    expect(result).toEqual(depositBody)
  })

  it('voidBankDeposit puts the void reason', async () => {
    const depositBody = { bank_deposit: { id: 3 } }
    http.put.mockResolvedValue({ data: depositBody })
    const result = await voidBankDeposit(3, { void_reason: 'Wrong slip' })
    expect(http.put).toHaveBeenCalledWith('/bank-deposits/3/void', { void_reason: 'Wrong slip' })
    expect(result).toEqual(depositBody)
  })

  it('fetchUndepositedCollections gets the panel data', async () => {
    const panelBody = { undeposited_closeouts: [], undeposited_total: '0.00' }
    http.get.mockResolvedValue({ data: panelBody })
    const result = await fetchUndepositedCollections()
    expect(http.get).toHaveBeenCalledWith('/bank-deposits/undeposited')
    expect(result).toEqual(panelBody)
  })

  it('rejects an invalid id before any request', async () => {
    await expect(fetchBankDeposit(0)).rejects.toThrow(ID_MESSAGE)
    await expect(voidBankDeposit('3', {})).rejects.toThrow(ID_MESSAGE)
    expect(http.get).not.toHaveBeenCalled()
    expect(http.put).not.toHaveBeenCalled()
  })
})
