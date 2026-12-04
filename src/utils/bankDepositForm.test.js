import { describe, it, expect } from 'vitest'
import {
  LINE_EMPTY_MESSAGE,
  applyLineCashChange,
  applyLineCheckChange,
  buildBankDepositPayload,
  buildLineErrorIndex,
  computeDepositTotals,
  createBankDepositForm,
  findDepositHeaderErrors,
  findDepositLineErrors,
  listSelectedLines,
  toggleCloseoutLine,
} from '@/utils/bankDepositForm.js'

const ROWS = [
  { id: 11, remaining_amount: '1500.00', remaining_cash_amount: '1000.00', remaining_check_amount: '500.00' },
  { id: 12, remaining_amount: '300.00', remaining_cash_amount: '300.00', remaining_check_amount: '0.00' },
  { id: 13, remaining_amount: '50.00', remaining_cash_amount: '50.00', remaining_check_amount: '0.00' },
]

function selectRows(rowIds) {
  let depositForm = createBankDepositForm('2026-12-04', 12)
  for (const row of ROWS.filter((candidate) => rowIds.includes(candidate.id))) {
    depositForm = toggleCloseoutLine(depositForm, row)
  }
  return depositForm
}

describe('createBankDepositForm', () => {
  it('starts on today with the default bank account as text and no lines', () => {
    expect(createBankDepositForm('2026-12-04', 12)).toEqual({
      deposit_date: '2026-12-04',
      bank_account_id: '12',
      slip_reference: '',
      remarks: '',
      lines: {},
    })
    expect(createBankDepositForm('2026-12-04', null).bank_account_id).toBe('')
  })
})

describe('toggleCloseoutLine', () => {
  it('prefills cash and check from the remaining split and removes on a second toggle', () => {
    const withLine = toggleCloseoutLine(createBankDepositForm('2026-12-04', null), ROWS[0])
    expect(withLine.lines[11]).toEqual({ cash: '1000.00', check: '500.00' })
    expect(toggleCloseoutLine(withLine, ROWS[0]).lines).toEqual({})
  })
})

describe('line edits and the error index', () => {
  it('returns new lines and indexes selected rows in list order', () => {
    const line = { cash: '1.00', check: '2.00' }
    expect(applyLineCashChange(line, '5')).toEqual({ cash: '5', check: '2.00' })
    expect(applyLineCheckChange(line, '7')).toEqual({ cash: '1.00', check: '7' })
    expect(line).toEqual({ cash: '1.00', check: '2.00' })
    const selectedLines = listSelectedLines(selectRows([13, 11]), ROWS)
    expect(selectedLines.map((selectedLine) => selectedLine.closeoutId)).toEqual([11, 13])
    expect(buildLineErrorIndex(selectedLines)).toEqual({ 11: 0, 13: 1 })
  })
})

describe('findDepositLineErrors cap', () => {
  function errorsFor(cashText, checkText) {
    const selectedLines = listSelectedLines(selectRows([12]), ROWS)
    return findDepositLineErrors([{ ...selectedLines[0], cash: cashText, check: checkText }])
  }

  it('accepts a deposit equal to the remaining amount and refuses one cent more or zero', () => {
    expect(errorsFor('300.00', '0.00')).toEqual({})
    expect(errorsFor('299.99', '0.01')).toEqual({})
    expect(errorsFor('300.00', '0.01')).toEqual({
      'closeouts.0.amount': ['At most ₱300.00 can be deposited from this day.'],
    })
    expect(errorsFor('0', '')).toEqual({ 'closeouts.0.amount': [LINE_EMPTY_MESSAGE] })
  })

  it('needs at least one and at most 20 rows', () => {
    expect(findDepositLineErrors([])).toEqual({ closeouts: ['Pick at least one verified day-end.'] })
    const manyLines = Array.from({ length: 21 }, (_, lineIndex) => ({
      closeoutId: lineIndex + 1,
      cash: '1.00',
      check: '',
      remainingCents: 100,
    }))
    expect(findDepositLineErrors(manyLines)).toEqual({ closeouts: ['Pick at most 20 days per deposit.'] })
    expect(findDepositLineErrors(manyLines.slice(0, 20))).toEqual({})
  })
})

describe('invalid amounts', () => {
  it('flags the cash or check field that is not a 2-decimal amount', () => {
    const lineErrors = findDepositLineErrors([
      { closeoutId: 11, cash: '1.234', check: '-2', remainingCents: 10000 },
    ])
    expect(lineErrors).toEqual({
      'closeouts.0.cash_amount': ['Enter an amount with up to 2 decimals.'],
      'closeouts.0.check_amount': ['Enter an amount with up to 2 decimals.'],
    })
  })
})

describe('findDepositHeaderErrors', () => {
  it('accepts today, refuses tomorrow and checks the slip number length', () => {
    const baseForm = { deposit_date: '2026-12-04', slip_reference: 'SLIP-1', remarks: '' }
    expect(findDepositHeaderErrors(baseForm, '2026-12-04')).toEqual({})
    expect(findDepositHeaderErrors({ ...baseForm, deposit_date: '2026-12-05' }, '2026-12-04')).toHaveProperty('deposit_date')
    expect(findDepositHeaderErrors({ ...baseForm, slip_reference: ' ' }, '2026-12-04').slip_reference).toEqual([
      'Enter the validated slip number.',
    ])
    expect(findDepositHeaderErrors({ ...baseForm, slip_reference: 'x'.repeat(50) }, '2026-12-04')).toEqual({})
    expect(findDepositHeaderErrors({ ...baseForm, slip_reference: 'x'.repeat(51) }, '2026-12-04')).toHaveProperty('slip_reference')
    expect(findDepositHeaderErrors({ ...baseForm, remarks: 'x'.repeat(501) }, '2026-12-04')).toHaveProperty('remarks')
  })
})

describe('buildBankDepositPayload and totals', () => {
  it('sends numeric ids, 2-decimal amounts and omits a blank bank account', () => {
    const depositForm = {
      ...selectRows([11, 12]),
      slip_reference: ' SLIP-9 ',
      remarks: ' ',
      bank_account_id: '12',
    }
    const selectedLines = listSelectedLines(depositForm, ROWS)
    expect(buildBankDepositPayload(depositForm, selectedLines)).toEqual({
      deposit_date: '2026-12-04',
      bank_account_id: 12,
      slip_reference: 'SLIP-9',
      remarks: null,
      closeouts: [
        { cashier_closeout_id: 11, cash_amount: '1000.00', check_amount: '500.00' },
        { cashier_closeout_id: 12, cash_amount: '300.00', check_amount: '0.00' },
      ],
    })
    expect(buildBankDepositPayload({ ...depositForm, bank_account_id: '' }, selectedLines)).not.toHaveProperty(
      'bank_account_id',
    )
    expect(computeDepositTotals(selectedLines)).toEqual({ cashCents: 130000, checkCents: 50000, totalCents: 180000 })
  })
})
