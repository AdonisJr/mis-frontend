import { describe, it, expect } from 'vitest'
import { applyVoucherFilterChange, buildVoucherListParams, createVoucherFilters } from '@/utils/disbursementVoucherSearch.js'

describe('createVoucherFilters', () => {
  it('starts on page 1 with no filters', () => {
    expect(createVoucherFilters()).toEqual({ status: '', payeeId: '', dateFrom: '', dateTo: '', paymentMethod: '', page: 1 })
  })
})

describe('buildVoucherListParams', () => {
  it('converts the payee id string and drops blanks and unknown values', () => {
    const voucherFilters = { ...createVoucherFilters(), status: 'approved', payeeId: '4', paymentMethod: 'check', dateFrom: '2026-12-01', page: 2 }
    expect(buildVoucherListParams(voucherFilters)).toEqual({
      page: 2,
      status: 'approved',
      payee_id: 4,
      payment_method: 'check',
      date_from: '2026-12-01',
    })
    expect(buildVoucherListParams({ ...createVoucherFilters(), status: 'pending', paymentMethod: 'gcash', payeeId: 'x' })).toEqual({ page: 1 })
  })

  it('returns null for a reversed range and allows equal dates', () => {
    expect(buildVoucherListParams({ ...createVoucherFilters(), dateFrom: '2026-12-10', dateTo: '2026-12-01' })).toBeNull()
    expect(buildVoucherListParams({ ...createVoucherFilters(), dateFrom: '2026-12-10', dateTo: '2026-12-10' })).toEqual({
      page: 1,
      date_from: '2026-12-10',
      date_to: '2026-12-10',
    })
  })
})

describe('applyVoucherFilterChange', () => {
  it('sets the one key, resets the page and ignores unknown keys', () => {
    const voucherFilters = { ...createVoucherFilters(), page: 5 }
    expect(applyVoucherFilterChange(voucherFilters, { key: 'status', value: 'draft' })).toMatchObject({ status: 'draft', page: 1 })
    expect(applyVoucherFilterChange(voucherFilters, { key: 'payeeId', value: 3 })).toMatchObject({ payeeId: '3', page: 1 })
    expect(applyVoucherFilterChange(voucherFilters, { key: 'page', value: 9 })).toBe(voucherFilters)
  })
})
