import { describe, it, expect } from 'vitest'
import {
  applyBankDepositDateFromChange,
  applyBankDepositDateToChange,
  applyBankDepositSearchChange,
  applyBankDepositStatusChange,
  buildBankDepositListParams,
  createBankDepositFilters,
} from '@/utils/bankDepositSearch.js'

describe('createBankDepositFilters', () => {
  it('starts blank on page 1', () => {
    expect(createBankDepositFilters()).toEqual({ dateFrom: '', dateTo: '', status: '', search: '', page: 1 })
  })
})

describe('buildBankDepositListParams', () => {
  it('sends valid or voided, drops unknown statuses and trims the search', () => {
    const depositFilters = { ...createBankDepositFilters(), page: 2 }
    expect(buildBankDepositListParams({ ...depositFilters, status: 'voided', search: '  DS-0001 ' })).toEqual({
      page: 2,
      status: 'voided',
      search: 'DS-0001',
    })
    expect(buildBankDepositListParams({ ...depositFilters, status: 'valid' })).toEqual({ page: 2, status: 'valid' })
    expect(buildBankDepositListParams({ ...depositFilters, status: 'void' })).toEqual({ page: 2 })
  })

  it('allows a one-sided range and refuses an inverted one', () => {
    const depositFilters = createBankDepositFilters()
    expect(buildBankDepositListParams({ ...depositFilters, dateTo: '2026-12-04' })).toEqual({ page: 1, date_to: '2026-12-04' })
    expect(buildBankDepositListParams({ ...depositFilters, dateFrom: '2026-12-05', dateTo: '2026-12-04' })).toBeNull()
  })
})

describe('apply changes', () => {
  it('sets the field and resets the page', () => {
    const depositFilters = { ...createBankDepositFilters(), page: 4 }
    expect(applyBankDepositDateFromChange(depositFilters, '2026-12-01')).toMatchObject({ dateFrom: '2026-12-01', page: 1 })
    expect(applyBankDepositDateToChange(depositFilters, '2026-12-04')).toMatchObject({ dateTo: '2026-12-04', page: 1 })
    expect(applyBankDepositStatusChange(depositFilters, 'valid')).toMatchObject({ status: 'valid', page: 1 })
    expect(applyBankDepositSearchChange(depositFilters, '  slip   9 ')).toMatchObject({ search: 'slip 9', page: 1 })
  })
})
