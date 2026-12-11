import { describe, it, expect } from 'vitest'
import {
  buildLoanCancelMessage,
  buildLoanPaymentRows,
  buildLoanScheduleRows,
  buildLoanTermsPreview,
  formatRemainingPayments,
  getLoanProgressPercent,
  getLoanStatusChip,
  isActiveLoan,
} from '@/utils/loanAmortizationDisplay.js'

describe('status', () => {
  it('chips each status, unknown to a dash', () => {
    expect(getLoanStatusChip('active').label).toBe('Active')
    expect(getLoanStatusChip('paid').label).toBe('Paid')
    expect(getLoanStatusChip('cancelled').label).toBe('Cancelled')
    expect(getLoanStatusChip('x').label).toBe('—')
    expect(isActiveLoan({ status: 'active' })).toBe(true)
    expect(isActiveLoan({ status: 'paid' })).toBe(false)
  })

  it('shows remaining payments only for active loans', () => {
    expect(formatRemainingPayments({ status: 'active', remaining_payments: 3, number_of_payments: 12 })).toBe('3 of 12 payments left')
    expect(formatRemainingPayments({ status: 'paid', remaining_payments: 0, number_of_payments: 12 })).toBe('—')
  })
})

describe('getLoanProgressPercent', () => {
  it('floors the paid share', () => {
    expect(getLoanProgressPercent({ principal: '10000.00', balance: '2500.00' })).toBe(75)
    expect(getLoanProgressPercent({ principal: '10000.00', balance: '0.00' })).toBe(100)
    expect(getLoanProgressPercent({ principal: '3.00', balance: '2.00' })).toBe(33)
    expect(getLoanProgressPercent({ principal: 'x', balance: '2.00' })).toBe(0)
    expect(getLoanProgressPercent(null)).toBe(0)
  })
})

describe('buildLoanScheduleRows', () => {
  it('marks only a short last row as capped', () => {
    const rows = buildLoanScheduleRows({
      amortization: '3000.00',
      schedule: [
        { sequence: 1, amount: '3000.00', balance_after: '7000.00' },
        { sequence: 2, amount: '3000.00', balance_after: '4000.00' },
        { sequence: 3, amount: '3000.00', balance_after: '1000.00' },
        { sequence: 4, amount: '1000.00', balance_after: '0.00' },
      ],
    })
    expect(rows.map((row) => row.isCapped)).toEqual([false, false, false, true])
    expect(rows[3]).toMatchObject({ key: 'schedule-4', amountText: '₱1,000.00', balanceAfterText: '₱0.00' })
  })

  it('caps nothing when the last payment is exact, and handles a missing list', () => {
    const rows = buildLoanScheduleRows({
      amortization: '3000.00',
      schedule: [{ sequence: 1, amount: '3000.00', balance_after: '0.00' }],
    })
    expect(rows[0].isCapped).toBe(false)
    expect(buildLoanScheduleRows({ schedule: 'x' })).toEqual([])
  })
})

describe('buildLoanPaymentRows', () => {
  it('shows the newest first with readable labels', () => {
    const rows = buildLoanPaymentRows({
      payments: [
        { id: 1, amount: '3000.00', source: 'payroll', reason: null, paid_on: '2027-02-01', recorded_by: null },
        { id: 2, amount: '2500.00', source: 'manual_adjustment', reason: 'Cash payment', paid_on: '2027-02-10', recorded_by: { id: 1, name: 'Hana HR' } },
      ],
    })
    expect(rows.map((row) => row.key)).toEqual(['payment-2', 'payment-1'])
    expect(rows[0]).toMatchObject({ dateText: 'Feb 10, 2027', sourceText: 'Manual adjustment', reasonText: 'Cash payment', recordedByText: 'Hana HR' })
    expect(rows[1]).toMatchObject({ dateText: 'Feb 1, 2027', sourceText: 'Payroll', reasonText: '—', recordedByText: '—' })
    expect(buildLoanPaymentRows(null)).toEqual([])
  })
})

describe('buildLoanTermsPreview', () => {
  it('counts the payments and the last amount', () => {
    expect(buildLoanTermsPreview('10000', '3000')).toEqual({ paymentCount: 4, finalAmountText: '₱1,000.00' })
    expect(buildLoanTermsPreview('9000', '3000')).toEqual({ paymentCount: 3, finalAmountText: '₱3,000.00' })
    expect(buildLoanTermsPreview('0.01', '0.01').paymentCount).toBe(1)
  })

  it('returns null for unusable terms', () => {
    expect(buildLoanTermsPreview('1000', '2000')).toBeNull()
    expect(buildLoanTermsPreview('abc', '100')).toBeNull()
    expect(buildLoanTermsPreview('1000', '0')).toBeNull()
    expect(buildLoanTermsPreview('', '')).toBeNull()
  })

  it('words the cancel message', () => {
    expect(buildLoanCancelMessage({ pay_item_type: { name: 'SSS loan' } })).toContain('SSS loan')
  })
})
