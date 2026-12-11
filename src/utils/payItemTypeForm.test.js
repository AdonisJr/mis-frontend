import { describe, it, expect } from 'vitest'
import {
  applyKindChange,
  buildFormFromPayItemType,
  buildPayItemTypePayload,
  createEmptyPayItemTypeForm,
  findPayItemTypeFormErrors,
} from '@/utils/payItemTypeForm.js'

function buildForm(overrides) {
  return { ...createEmptyPayItemTypeForm(), code: 'RICE', name: 'Rice allowance', account_id: '1', ...overrides }
}

describe('pay item type form', () => {
  it('starts as a taxable earning with no flags', () => {
    expect(createEmptyPayItemTypeForm()).toEqual({
      kind: 'earning',
      code: '',
      name: '',
      taxable: 'yes',
      is_thirteenth_month_basic: false,
      is_sss_base: false,
      is_philhealth_base: false,
      is_pagibig_base: false,
      account_id: '',
    })
  })

  it('builds from a record with the account id as a string', () => {
    const typeForm = buildFormFromPayItemType({
      kind: 'deduction',
      code: 'SSS_LOAN',
      name: 'SSS loan',
      taxable: 'no',
      is_sss_base: true,
      account: { id: 7 },
    })
    expect(typeForm).toMatchObject({ kind: 'deduction', account_id: '7', is_sss_base: true, is_pagibig_base: false })
    expect(buildFormFromPayItemType(null)).toEqual(createEmptyPayItemTypeForm())
  })

  it('checks the code', () => {
    expect(findPayItemTypeFormErrors(buildForm({ code: '' })).code).toBeDefined()
    expect(findPayItemTypeFormErrors(buildForm({ code: 'RICE_2' })).code).toBeUndefined()
    expect(findPayItemTypeFormErrors(buildForm({ code: 'RICE-2' })).code).toBeDefined()
    expect(findPayItemTypeFormErrors(buildForm({ code: 'RI CE' })).code).toBeDefined()
    expect(findPayItemTypeFormErrors(buildForm({ code: 'A'.repeat(20) })).code).toBeUndefined()
    expect(findPayItemTypeFormErrors(buildForm({ code: 'A'.repeat(21) })).code).toBeDefined()
  })

  it('checks the name', () => {
    expect(findPayItemTypeFormErrors(buildForm({ name: '' })).name).toBeDefined()
    expect(findPayItemTypeFormErrors(buildForm({ name: 'a'.repeat(100) })).name).toBeUndefined()
    expect(findPayItemTypeFormErrors(buildForm({ name: 'a'.repeat(101) })).name).toBeDefined()
  })

  it('refuses an unknown kind or taxable value and needs an account', () => {
    expect(findPayItemTypeFormErrors(buildForm({ kind: 'bonus' })).kind).toBeDefined()
    expect(findPayItemTypeFormErrors(buildForm({ taxable: 'maybe' })).taxable).toBeDefined()
    expect(findPayItemTypeFormErrors(buildForm({ account_id: '' })).account_id).toBeDefined()
    expect(findPayItemTypeFormErrors(buildForm())).toEqual({})
  })
})

describe('applyKindChange', () => {
  const options = [{ value: '2', label: 'A' }]

  it('keeps an account that still fits and clears one that does not', () => {
    expect(applyKindChange(buildForm({ account_id: '2' }), options).account_id).toBe('2')
    expect(applyKindChange(buildForm({ account_id: '1' }), options).account_id).toBe('')
  })
})

describe('buildPayItemTypePayload', () => {
  it('sends the exact keys with an upper-cased code and an integer account', () => {
    expect(buildPayItemTypePayload(buildForm({ code: ' rice ', account_id: '12', is_sss_base: true }))).toEqual({
      kind: 'earning',
      code: 'RICE',
      name: 'Rice allowance',
      taxable: 'yes',
      is_thirteenth_month_basic: false,
      is_sss_base: true,
      is_philhealth_base: false,
      is_pagibig_base: false,
      account_id: 12,
    })
  })
})
