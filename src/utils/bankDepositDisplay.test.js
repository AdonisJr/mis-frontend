import { describe, it, expect } from 'vitest'
import {
  BANK_DEPOSIT_COLUMNS,
  UNDEPOSITED_COLUMNS,
  buildDepositSlipRows,
  buildDepositVoidPromptText,
  buildUndepositedRows,
  findDefaultBankAccountId,
  readUndepositedTotalText,
} from '@/utils/bankDepositDisplay.js'

describe('columns', () => {
  it('lists the deposit and undeposited column keys', () => {
    expect(BANK_DEPOSIT_COLUMNS.map((column) => column.key)).toEqual([
      'deposit_number',
      'deposit_date',
      'bank_account',
      'slip_reference',
      'amount',
      'recorded_by',
      'status',
    ])
    expect(UNDEPOSITED_COLUMNS.map((column) => column.key)).toEqual([
      'business_date',
      'cashier',
      'counted_total',
      'deposited_total',
      'remaining_amount',
    ])
  })
})

describe('undeposited panel', () => {
  it('builds rows and the total text and tolerates non-arrays', () => {
    const rows = buildUndepositedRows([
      {
        id: 11,
        business_date: '2026-12-03',
        cashier: { id: 2, name: 'Cora Cash' },
        counted_total: '1500.00',
        deposited_total: '500.00',
        remaining_amount: '1000.00',
      },
    ])
    expect(rows).toEqual([
      {
        key: 11,
        closeoutId: 11,
        businessDateText: 'Dec 3, 2026',
        cashierName: 'Cora Cash',
        countedText: '₱1,500.00',
        depositedText: '₱500.00',
        remainingText: '₱1,000.00',
      },
    ])
    expect(readUndepositedTotalText({ undeposited_total: '2500.5' })).toBe('₱2,500.50')
    expect(buildUndepositedRows(null)).toEqual([])
  })
})

describe('findDefaultBankAccountId', () => {
  it('reads the account on the cash_in_bank row and returns null when unmapped', () => {
    const postingMappings = [
      { purpose: 'cash_on_hand', account: { id: 3 } },
      { purpose: 'cash_in_bank', account: { id: 12 } },
    ]
    expect(findDefaultBankAccountId(postingMappings)).toBe(12)
    expect(findDefaultBankAccountId([{ purpose: 'cash_in_bank', account: null }])).toBeNull()
    expect(findDefaultBankAccountId([])).toBeNull()
    expect(findDefaultBankAccountId(undefined)).toBeNull()
  })
})

describe('deposit slip', () => {
  it('builds per-closeout cash, check and amount with the deposit totals', () => {
    const slip = buildDepositSlipRows({
      cash_amount: '1300.00',
      check_amount: '500.00',
      amount: '1800.00',
      closeouts: [
        {
          id: 11,
          cashier: { id: 2, name: 'Cora Cash' },
          business_date: '2026-12-03',
          cash_amount: '1000.00',
          check_amount: '500.00',
          amount: '1500.00',
        },
      ],
    })
    expect(slip.rows[0]).toMatchObject({ cashierName: 'Cora Cash', cashText: '₱1,000.00', checkText: '₱500.00', amountText: '₱1,500.00' })
    expect(slip.totals).toEqual({ cashText: '₱1,300.00', checkText: '₱500.00', amountText: '₱1,800.00' })
    expect(buildDepositSlipRows(null).rows).toEqual([])
  })

  it('writes the void prompt', () => {
    expect(buildDepositVoidPromptText({ deposit_number: 'DS-000001', amount: '1800.00' })).toContain('Void DS-000001 for ₱1,800.00?')
    expect(buildDepositVoidPromptText(null)).toBe('')
  })
})
