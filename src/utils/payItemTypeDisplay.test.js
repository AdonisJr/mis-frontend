import { describe, it, expect } from 'vitest'
import {
  buildPayItemTypeDeleteMessage,
  buildPayItemTypeListParams,
  buildPayItemTypeOptionLabel,
  canDeletePayItemType,
  formatAccountLabel,
  formatContributionBases,
  getKindLabel,
  getTaxableLabel,
  listAccountOptionsForKind,
  listLoanTypeOptions,
  listRecurringTypeOptions,
} from '@/utils/payItemTypeDisplay.js'

const ACCOUNTS = [
  { id: 1, code: '5010', name: 'Salaries and Wages', type: 'expense' },
  { id: 2, code: '1150', name: 'Advances to Employees', type: 'asset' },
  { id: 3, code: '2150', name: 'Loans Payable', type: 'liability' },
  { id: 4, code: '4000', name: 'Tuition', type: 'revenue' },
]

describe('labels', () => {
  it('maps kinds and taxable values, unknown to a dash', () => {
    expect(getKindLabel('earning')).toBe('Earning')
    expect(getKindLabel('deduction')).toBe('Deduction')
    expect(getTaxableLabel('de_minimis')).toBe('De minimis')
    expect(getTaxableLabel('no')).toBe('Non-taxable')
    expect(getKindLabel('x')).toBe('—')
    expect(getTaxableLabel(null)).toBe('—')
  })
})

describe('listAccountOptionsForKind', () => {
  it('keeps expense accounts for earnings and asset plus liability for deductions', () => {
    expect(listAccountOptionsForKind(ACCOUNTS, 'earning')).toEqual([{ value: '1', label: '5010 · Salaries and Wages' }])
    expect(listAccountOptionsForKind(ACCOUNTS, 'deduction').map((option) => option.value)).toEqual(['2', '3'])
    expect(listAccountOptionsForKind(ACCOUNTS, 'other')).toEqual([])
    expect(listAccountOptionsForKind(null, 'earning')).toEqual([])
  })
})

describe('formatters', () => {
  it('shows all, some or no contribution bases', () => {
    expect(formatContributionBases({ is_sss_base: true, is_philhealth_base: true, is_pagibig_base: true })).toBe('SSS · PhilHealth · Pag-IBIG')
    expect(formatContributionBases({ is_sss_base: true, is_pagibig_base: true })).toBe('SSS · Pag-IBIG')
    expect(formatContributionBases({})).toBe('—')
  })

  it('formats the account label', () => {
    expect(formatAccountLabel(ACCOUNTS[0])).toBe('5010 · Salaries and Wages')
    expect(formatAccountLabel(null)).toBe('—')
  })

  it('builds the option label and the delete message', () => {
    expect(buildPayItemTypeOptionLabel({ kind: 'earning', name: 'Rice allowance' })).toBe('Earning · Rice allowance')
    expect(buildPayItemTypeDeleteMessage({ name: 'Rice allowance' })).toBe('Delete Rice allowance? This cannot be undone.')
  })
})

describe('canDeletePayItemType', () => {
  it('hides delete for system and used types', () => {
    expect(canDeletePayItemType({ is_system: true, is_used: false })).toBe(false)
    expect(canDeletePayItemType({ is_system: false, is_used: true })).toBe(false)
    expect(canDeletePayItemType({ is_system: false, is_used: false })).toBe(true)
    expect(canDeletePayItemType({ is_system: false })).toBe(false)
  })
})

describe('picker lists', () => {
  const types = [
    { id: 1, name: 'Basic pay', is_system: true, is_loan_eligible: false },
    { id: 2, name: 'Absences', is_system: true, is_loan_eligible: false },
    { id: 3, name: 'Cash advance', is_system: false, is_loan_eligible: true },
    { id: 4, name: 'Rice allowance', is_system: false, is_loan_eligible: false },
    { id: 5, name: 'SSS loan', is_system: true, is_loan_eligible: true },
  ]

  it('keeps only loan-eligible types for loans', () => {
    expect(listLoanTypeOptions(types).map((type) => type.id)).toEqual([3, 5])
    expect(listLoanTypeOptions(undefined)).toEqual([])
  })

  it('drops system types for recurring items', () => {
    expect(listRecurringTypeOptions(types).map((type) => type.id)).toEqual([3, 4])
    expect(listRecurringTypeOptions(null)).toEqual([])
  })
})

describe('buildPayItemTypeListParams', () => {
  it('sends a normalized search and a known kind only', () => {
    expect(buildPayItemTypeListParams({ search: ' rice  ', kind: 'earning' })).toEqual({ search: 'rice', kind: 'earning' })
    expect(buildPayItemTypeListParams({ search: '', kind: 'x' })).toEqual({})
  })
})
