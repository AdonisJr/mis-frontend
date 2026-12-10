import { describe, it, expect } from 'vitest'
import {
  buildFormFromPayee,
  buildPayeePayload,
  createEmptyPayeeForm,
  findPayeeFormErrors,
  listDefaultExpenseAccountOptions,
} from '@/utils/payeeForm.js'

const COMPLETE_FORM = Object.freeze({
  name: ' Meralco ',
  tin: '123-456',
  address: '',
  contactNo: ' 0917 ',
  email: 'bills@meralco.example',
  defaultExpenseAccountId: '5',
})

describe('payee form shape', () => {
  it('starts empty and reads a payee, turning nulls into blanks', () => {
    expect(createEmptyPayeeForm()).toEqual({
      name: '',
      tin: '',
      address: '',
      contactNo: '',
      email: '',
      defaultExpenseAccountId: '',
    })
    const payee = { name: 'Meralco', tin: null, address: null, contact_no: '0917', email: null, default_expense_account: { id: 5 } }
    expect(buildFormFromPayee(payee)).toEqual({
      name: 'Meralco',
      tin: '',
      address: '',
      contactNo: '0917',
      email: '',
      defaultExpenseAccountId: '5',
    })
    expect(buildFormFromPayee(null)).toEqual(createEmptyPayeeForm())
  })
})

describe('findPayeeFormErrors', () => {
  it('requires the name and checks the email only when given', () => {
    expect(findPayeeFormErrors({ name: '  ', email: '' })).toEqual({ name: ['Enter the payee name.'] })
    expect(findPayeeFormErrors({ name: 'A', email: 'not-an-email' })).toEqual({ email: ['Enter a valid email address.'] })
    expect(findPayeeFormErrors(COMPLETE_FORM)).toEqual({})
  })
})

describe('buildPayeePayload', () => {
  it('trims, sends blanks as null, converts the account id and never sends is_active', () => {
    const payeePayload = buildPayeePayload(COMPLETE_FORM)
    expect(payeePayload).toEqual({
      name: 'Meralco',
      tin: '123-456',
      address: null,
      contact_no: '0917',
      email: 'bills@meralco.example',
      default_expense_account_id: 5,
    })
    expect(payeePayload).not.toHaveProperty('is_active')
    expect(buildPayeePayload({ ...COMPLETE_FORM, defaultExpenseAccountId: '' }).default_expense_account_id).toBeNull()
  })
})

describe('listDefaultExpenseAccountOptions', () => {
  it('keeps a stale inactive current account selectable with the inactive suffix', () => {
    const activeAccounts = [{ id: 7, code: '5020', name: 'Supplies', is_active: true }]
    const currentAccount = { id: 5, code: '5010', name: 'Utilities', is_active: false }
    expect(listDefaultExpenseAccountOptions(activeAccounts, currentAccount)).toEqual([
      { value: '5', label: '5010 Utilities (inactive)' },
      { value: '7', label: '5020 Supplies' },
    ])
    expect(listDefaultExpenseAccountOptions(activeAccounts, null)).toHaveLength(1)
  })
})
