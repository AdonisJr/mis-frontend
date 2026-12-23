import { describe, it, expect } from 'vitest'
import { listPayeeOptions } from '@/utils/payeeDisplay.js'
import {
  appendVoucherLine,
  applyDefaultSourceAccount,
  applyPayeeChange,
  applyPaymentMethodChange,
  applySourceAccountPick,
  buildFormFromVoucher,
  buildVoucherPayload,
  createEmptyVoucherForm,
  findDefaultSourceAccountId,
  findRemittanceTagErrors,
  findVoucherFormErrors,
  listLineAccounts,
  listSourceAccountOptions,
  listSourceAccounts,
  removeVoucherLineAt,
} from '@/utils/disbursementVoucherForm.js'

const TODAY = '2026-12-10'
const MAPPINGS = [
  { purpose: 'cash_in_bank', account: { id: 2 } },
  { purpose: 'cash_cash', account: { id: 1 } },
]
const VALID_FORM = Object.freeze({
  ...createEmptyVoucherForm(TODAY),
  payeeId: '3',
  particulars: ' Power bill ',
  sourceAccountId: '2',
  withholdingAmount: '',
  lines: [{ account_id: '5', description: '', amount: ' 1500 ' }],
})

describe('voucher form shape', () => {
  it('starts with today, check and one blank line, and reads a stored voucher', () => {
    expect(createEmptyVoucherForm(TODAY)).toMatchObject({
      payeeId: '',
      voucherDate: TODAY,
      paymentMethod: 'check',
      isSourceAccountTouched: false,
      lines: [{ account_id: '', description: '', amount: '', remittance_agency: '', remittance_month: '' }],
    })
    const voucher = {
      payee: { id: 3 },
      voucher_date: '2026-12-01',
      particulars: 'Bill',
      reference_no: null,
      payment_method: 'cash',
      source_account: { id: 1 },
      withholding_tax_amount: '40.00',
      atc_code: null,
      lines: [{ account: { id: 5 }, description: null, amount: '1500.00' }],
    }
    expect(buildFormFromVoucher(voucher)).toMatchObject({
      payeeId: '3',
      sourceAccountId: '1',
      isSourceAccountTouched: true,
      withholdingAmount: '40.00',
      referenceNo: '',
      atcCode: '',
      lines: [{ account_id: '5', description: '', amount: '1500.00' }],
    })
  })
})

describe('applyPayeeChange', () => {
  const payee = { id: 3, default_expense_account: { id: 5, is_active: true } }

  it('fills only a blank first line', () => {
    expect(applyPayeeChange(createEmptyVoucherForm(TODAY), payee).lines[0].account_id).toBe('5')
    const filledForm = { ...createEmptyVoucherForm(TODAY), lines: [{ account_id: '9', description: '', amount: '' }] }
    expect(applyPayeeChange(filledForm, payee)).toMatchObject({ payeeId: '3', lines: [{ account_id: '9' }] })
  })

  it('skips an inactive or missing default and clears the payee on null', () => {
    const emptyForm = createEmptyVoucherForm(TODAY)
    expect(applyPayeeChange(emptyForm, { id: 3, default_expense_account: { id: 5, is_active: false } }).lines[0].account_id).toBe('')
    expect(applyPayeeChange(emptyForm, { id: 3, default_expense_account: null }).lines[0].account_id).toBe('')
    expect(applyPayeeChange({ ...emptyForm, payeeId: '3' }, null).payeeId).toBe('')
  })
})

describe('source account defaults', () => {
  it('finds the mapped account for the method', () => {
    expect(findDefaultSourceAccountId(MAPPINGS, 'check')).toBe(2)
    expect(findDefaultSourceAccountId(MAPPINGS, 'bank_transfer')).toBe(2)
    expect(findDefaultSourceAccountId(MAPPINGS, 'cash')).toBe(1)
    expect(findDefaultSourceAccountId([], 'cash')).toBeNull()
  })

  it('swaps the default on a method change only while the user has not picked an account', () => {
    const checkForm = applyDefaultSourceAccount(createEmptyVoucherForm(TODAY), 2)
    expect(checkForm.sourceAccountId).toBe('2')
    const cashForm = applyDefaultSourceAccount(applyPaymentMethodChange(checkForm, 'cash'), 1)
    expect(cashForm).toMatchObject({ paymentMethod: 'cash', sourceAccountId: '1' })
    const pickedForm = applySourceAccountPick(cashForm, '7')
    expect(pickedForm.isSourceAccountTouched).toBe(true)
    expect(applyDefaultSourceAccount(applyPaymentMethodChange(pickedForm, 'check'), 2).sourceAccountId).toBe('7')
  })
})

describe('voucher lines', () => {
  it('stops adding at 50 lines and removing at 1', () => {
    const fiftyLines = Array.from({ length: 50 }, () => ({ account_id: '', description: '', amount: '' }))
    expect(appendVoucherLine(fiftyLines)).toBe(fiftyLines)
    expect(appendVoucherLine(fiftyLines.slice(0, 49))).toHaveLength(50)
    const oneLine = [{ account_id: '1', description: '', amount: '' }]
    expect(removeVoucherLineAt(oneLine, 0)).toBe(oneLine)
    expect(removeVoucherLineAt([...oneLine, ...oneLine], 5)).toHaveLength(2)
    expect(removeVoucherLineAt([...oneLine, ...oneLine], 0)).toHaveLength(1)
  })
})

describe('account filters', () => {
  const accounts = [
    { id: 1, type: 'asset', is_contra: false },
    { id: 2, type: 'asset', is_contra: true },
    { id: 3, type: 'expense' },
    { id: 4, type: 'revenue' },
    { id: 5, type: 'liability' },
    { id: 6, type: 'equity' },
  ]

  it('keeps expense, asset and liability lines without contras, and asset sources', () => {
    expect(listLineAccounts(accounts).map((account) => account.id)).toEqual([1, 3, 5])
    expect(listSourceAccounts(accounts).map((account) => account.id)).toEqual([1])
  })

  it('keeps a stale inactive source account selectable on edit', () => {
    const staleSource = { id: 8, code: '1030', name: 'Old Bank', is_active: false }
    const options = listSourceAccountOptions([{ id: 2, code: '1020', name: 'Bank', is_active: true }], staleSource)
    expect(options).toEqual([
      { value: '2', label: '1020 Bank' },
      { value: '8', label: '1030 Old Bank (inactive)' },
    ])
  })

  it('keeps a stale inactive payee selectable on edit', () => {
    const stalePayee = { id: 9, name: 'Old Supplier', tin: null, is_active: false }
    expect(listPayeeOptions([{ id: 3, name: 'Meralco', is_active: true }], stalePayee)).toContainEqual({
      value: '9',
      label: 'Old Supplier (inactive)',
    })
  })
})

describe('findVoucherFormErrors header', () => {
  it('accepts a complete form and today, and refuses tomorrow', () => {
    expect(findVoucherFormErrors(VALID_FORM, TODAY)).toEqual({})
    expect(findVoucherFormErrors({ ...VALID_FORM, voucherDate: '2026-12-11' }, TODAY).voucher_date).toEqual([
      'The voucher date cannot be in the future.',
    ])
    expect(findVoucherFormErrors({ ...VALID_FORM, voucherDate: 'x' }, TODAY).voucher_date).toEqual(['Enter a valid date.'])
  })

  it('requires payee, particulars and a known method and caps the text lengths', () => {
    const errors = findVoucherFormErrors(
      { ...VALID_FORM, payeeId: '', particulars: ' ', paymentMethod: 'gcash', referenceNo: 'R'.repeat(51), atcCode: 'A'.repeat(11) },
      TODAY,
    )
    expect(errors.payee_id).toEqual(['Choose a payee.'])
    expect(errors.particulars).toEqual(['Enter the particulars.'])
    expect(errors.payment_method).toEqual(['Choose a payment method.'])
    expect(errors.reference_no).toEqual(['Reference no. must be at most 50 characters.'])
    expect(errors.atc_code).toEqual(['The ATC code must be at most 10 characters.'])
    expect(findVoucherFormErrors({ ...VALID_FORM, particulars: 'P'.repeat(501) }, TODAY).particulars).toEqual([
      'Particulars must be at most 500 characters.',
    ])
  })

  it('refuses withholding equal to gross', () => {
    expect(findVoucherFormErrors({ ...VALID_FORM, withholdingAmount: '1500' }, TODAY).withholding_tax_amount).toHaveLength(1)
    expect(findVoucherFormErrors({ ...VALID_FORM, withholdingAmount: '1499.99' }, TODAY)).toEqual({})
  })
})

describe('findVoucherFormErrors lines', () => {
  const lineErrorsFor = (line) => findVoucherFormErrors({ ...VALID_FORM, lines: [line] }, TODAY)

  it('keys line errors by row index', () => {
    const errors = findVoucherFormErrors(
      { ...VALID_FORM, lines: [VALID_FORM.lines[0], { account_id: '', description: 'D'.repeat(256), amount: '0' }] },
      TODAY,
    )
    expect(errors).toEqual({
      'lines.1.account_id': ['Choose an account.'],
      'lines.1.amount': ['Enter an amount greater than zero with up to 2 decimals.'],
      'lines.1.description': ['The description must be at most 255 characters.'],
    })
  })

  it('accepts a trimmed or one-decimal amount and refuses zero, negative, three decimals and the maximum plus one cent', () => {
    expect(lineErrorsFor({ account_id: '5', description: '', amount: ' 1500 ' })).toEqual({})
    expect(lineErrorsFor({ account_id: '5', description: '', amount: '1500.5' })).toEqual({})
    for (const badAmount of ['0', '-5', '', '10.005']) {
      expect(lineErrorsFor({ account_id: '5', description: '', amount: badAmount })['lines.0.amount']).toBeDefined()
    }
    expect(lineErrorsFor({ account_id: '5', description: '', amount: '1000000000.00' })['lines.0.amount']).toEqual([
      'The amount must be at most 999,999,999.99.',
    ])
  })

  it('needs at least one line', () => {
    expect(findVoucherFormErrors({ ...VALID_FORM, lines: [] }, TODAY).lines).toEqual(['A voucher needs 1 to 50 lines.'])
  })
})

describe('buildVoucherPayload', () => {
  it('sends numbers, two-decimal amounts, a 0.00 withholding and null blanks', () => {
    expect(buildVoucherPayload(VALID_FORM)).toEqual({
      payee_id: 3,
      voucher_date: TODAY,
      particulars: 'Power bill',
      reference_no: null,
      payment_method: 'check',
      withholding_tax_amount: '0.00',
      atc_code: null,
      lines: [{ account_id: 5, description: null, amount: '1500.00', remittance_agency: null, remittance_month: null }],
      source_account_id: 2,
    })
  })

  it('round-trips the remittance tags through the form and the payload', () => {
    const taggedVoucher = {
      ...VALID_FORM,
      lines: [{ account: { id: 5 }, description: null, amount: '10.00', remittance_agency: 'sss', remittance_month: '2030-09' }],
    }
    const taggedForm = { ...VALID_FORM, lines: buildFormFromVoucher(taggedVoucher).lines }
    expect(taggedForm.lines[0]).toMatchObject({ remittance_agency: 'sss', remittance_month: '2030-09' })
    expect(buildVoucherPayload(taggedForm).lines[0]).toMatchObject({ remittance_agency: 'sss', remittance_month: '2030-09' })
    expect(buildFormFromVoucher({ lines: [{ account: { id: 5 }, remittance_agency: null, remittance_month: null }] }).lines[0]).toMatchObject({
      remittance_agency: '',
      remittance_month: '',
    })
  })

  it('leaves out a blank source account', () => {
    expect(buildVoucherPayload({ ...VALID_FORM, sourceAccountId: '' })).not.toHaveProperty('source_account_id')
  })
})

describe('findRemittanceTagErrors', () => {
  it('accepts an untagged line and a complete tag (C12)', () => {
    expect(findRemittanceTagErrors({ remittance_agency: '', remittance_month: '' })).toEqual({ remittance_agency: '', remittance_month: '' })
    expect(findRemittanceTagErrors({ remittance_agency: 'bir', remittance_month: '2030-09' })).toEqual({ remittance_agency: '', remittance_month: '' })
    expect(findRemittanceTagErrors(undefined)).toEqual({ remittance_agency: '', remittance_month: '' })
  })

  it('refuses a half tag, a bad month and an unknown agency', () => {
    expect(findRemittanceTagErrors({ remittance_agency: 'sss', remittance_month: '' })).toEqual({
      remittance_agency: '',
      remittance_month: 'Enter the month this line remits, as YYYY-MM.',
    })
    expect(findRemittanceTagErrors({ remittance_agency: '', remittance_month: '2030-09' })).toEqual({
      remittance_agency: 'Choose the agency this line remits.',
      remittance_month: '',
    })
    expect(findRemittanceTagErrors({ remittance_agency: 'sss', remittance_month: '2030-13' }).remittance_month).toBe('Enter the month as YYYY-MM.')
    expect(findRemittanceTagErrors({ remittance_agency: 'tax', remittance_month: '2030-09' }).remittance_agency).toBe(
      'Choose the agency this line remits.',
    )
  })

  it('puts the line tag errors under the lines.N keys', () => {
    const taggedForm = { ...VALID_FORM, lines: [{ ...VALID_FORM.lines[0], remittance_agency: 'sss', remittance_month: '' }] }
    expect(findVoucherFormErrors(taggedForm, TODAY)['lines.0.remittance_month']).toEqual(['Enter the month this line remits, as YYYY-MM.'])
  })
})
