import { describe, it, expect } from 'vitest'
import {
  CHANGED_AFTER_CLOSE_CHIP,
  CLOSEOUT_COLUMNS,
  MY_CLOSEOUT_COLUMNS,
  buildCloseoutDepositRows,
  buildCloseoutHistoryLines,
  buildCloseoutReportItems,
  buildDayClosedText,
  buildExpectedRows,
  buildNonCashReferenceRows,
  buildSubmitConfirmText,
  buildVerifyConfirmText,
  formatOverShort,
  getCloseoutStatusChip,
  getOverShortChip,
  isCloseoutClosed,
  isDayCloseGated,
  readCountedCents,
  readExpectedDrawerCents,
  readOverShortCents,
} from '@/utils/closeoutDisplay.js'

const EXPECTED = {
  cash: { count: 3, total: '1500.00' },
  e_wallet: { count: 1, total: '200.00' },
  bank_transfer: { count: 0, total: '0.00' },
  check: { count: 2, total: '800.00' },
}

describe('status chips', () => {
  it('maps the three statuses, drops unknown ones and names the changed flag', () => {
    expect(getCloseoutStatusChip('draft')).toEqual({ label: 'Draft', colorClass: 'bg-neutral-soft text-neutral' })
    expect(getCloseoutStatusChip('submitted').label).toBe('Submitted')
    expect(getCloseoutStatusChip('verified').colorClass).toBe('bg-success-soft text-success')
    expect(getCloseoutStatusChip('toString')).toBeNull()
    expect(getCloseoutStatusChip(null)).toBeNull()
    expect(CHANGED_AFTER_CLOSE_CHIP.label).toBe('Changed after close')
  })
})

describe('over/short', () => {
  it('picks the chip and writes the text, with a dash for null', () => {
    expect(getOverShortChip(0).label).toBe('Balanced')
    expect(getOverShortChip(5000).label).toBe('Over')
    expect(getOverShortChip(-1).label).toBe('Short')
    expect(getOverShortChip(null)).toBeNull()
    expect(formatOverShort('0.00')).toBe('Balanced')
    expect(formatOverShort('50.00')).toBe('Over ₱50.00')
    expect(formatOverShort('-50.00')).toBe('Short ₱50.00')
    expect(formatOverShort(null)).toBe('—')
  })
})

describe('expected figures', () => {
  it('reads the drawer cents from the cash and check total', () => {
    expect(readExpectedDrawerCents({ expected_cash_check_total: '2300.00' })).toBe(230000)
    expect(readExpectedDrawerCents({})).toBe(0)
    expect(readCountedCents({ counted_total: '12.50' })).toBe(1250)
    expect(readCountedCents(null)).toBe(0)
    expect(readOverShortCents({ over_short: '-3.00' })).toBe(-300)
    expect(readOverShortCents({ over_short: null })).toBe(0)
  })

  it('builds rows in method order and marks only cash and check as counted', () => {
    const rows = buildExpectedRows({ expected: EXPECTED, live_expected: null })
    expect(rows.map((row) => row.key)).toEqual(['cash', 'e_wallet', 'bank_transfer', 'check'])
    expect(rows.map((row) => row.isCounted)).toEqual([true, false, false, true])
    expect(rows[0]).toMatchObject({ label: 'Cash', count: 3, totalText: '₱1,500.00' })
    expect(rows[0]).not.toHaveProperty('nowTotalText')
  })

  it('adds the Now pair only when live_expected is an object', () => {
    const liveExpected = { ...EXPECTED, cash: { count: 2, total: '1000.00' } }
    const rows = buildExpectedRows({ expected: EXPECTED, live_expected: liveExpected })
    expect(rows[0]).toMatchObject({ nowCount: 2, nowTotalText: '₱1,000.00' })
    expect(buildExpectedRows(null)).toHaveLength(4)
  })
})

describe('report items', () => {
  it('writes the AR range, voided ARs and the signer names', () => {
    const items = buildCloseoutReportItems({
      cashier: { id: 2, name: 'Cora Cash' },
      business_date: '2026-12-04',
      ar_range: { first: 'AR-000010', last: 'AR-000025' },
      voided_ar_numbers: ['AR-000012', 'AR-000013'],
      submitted_by: { id: 2, name: 'Cora Cash' },
      verified_by: null,
    })
    expect(items).toEqual({
      cashierName: 'Cora Cash',
      dateText: 'Dec 4, 2026',
      arRangeText: 'AR-000010 – AR-000025',
      voidedArText: 'AR-000012, AR-000013',
      submittedByText: 'Cora Cash',
      verifiedByText: '',
    })
  })

  it('says No payments and None when there are none', () => {
    const items = buildCloseoutReportItems({ ar_range: null, voided_ar_numbers: [] })
    expect(items.arRangeText).toBe('No payments')
    expect(items.voidedArText).toBe('None')
  })

  it('lists the non-cash references with method and reference text', () => {
    const rows = buildNonCashReferenceRows({
      non_cash_payments: [
        { ar_number: 'AR-000011', method: 'check', reference_no: 'CHK-9', amount: '800.00' },
        { ar_number: 'AR-000014', method: 'e_wallet', reference_no: null, amount: '200.00' },
      ],
    })
    expect(rows[0]).toMatchObject({ methodLabel: 'Check', referenceText: 'CHK-9', amountText: '₱800.00' })
    expect(rows[1].referenceText).toBe('—')
    expect(buildNonCashReferenceRows({})).toEqual([])
  })
})

describe('buildCloseoutDepositRows', () => {
  it('shows this closeout share of each deposit with a Valid or Voided chip', () => {
    const rows = buildCloseoutDepositRows({
      deposits: [
        { id: 1, deposit_number: 'DS-000001', deposit_date: '2026-12-05', cash_amount: '1000.00', check_amount: '500.00', amount: '1500.00', status: 'valid' },
        { id: 2, deposit_number: 'DS-000002', deposit_date: '2026-12-06', cash_amount: '10.00', check_amount: '0.00', amount: '10.00', status: 'voided' },
      ],
    })
    expect(rows[0]).toMatchObject({ numberText: 'DS-000001', amountText: '₱1,500.00', cashText: '₱1,000.00' })
    expect(rows[0].statusChip.label).toBe('Valid')
    expect(rows[1].statusChip.label).toBe('Voided')
    expect(buildCloseoutDepositRows({})).toEqual([])
  })
})

describe('buildCloseoutHistoryLines', () => {
  it('lists submit, verify and reopen stamps with names and the reopen reason', () => {
    const historyLines = buildCloseoutHistoryLines({
      submitted_at: '2026-12-04T10:00:00+08:00',
      submitted_by: { name: 'Cora Cash' },
      verified_at: null,
      reopened_at: '2026-12-05T09:00:00+08:00',
      reopened_by: { name: 'Ada Accountant' },
      reopen_reason: 'Recount',
    })
    expect(historyLines).toHaveLength(2)
    expect(historyLines[0]).toMatch(/^Submitted .* by Cora Cash$/)
    expect(historyLines[1]).toMatch(/^Reopened .* by Ada Accountant. Reason: Recount$/)
    expect(buildCloseoutHistoryLines(null)).toEqual([])
  })
})

describe('day-closed gate', () => {
  it('reads is_closed strictly and gates a cashier who is not an admin', () => {
    expect(isCloseoutClosed({ is_closed: true })).toBe(true)
    expect(isCloseoutClosed({ is_closed: 'true' })).toBe(false)
    expect(isCloseoutClosed(null)).toBe(false)
    expect(isDayCloseGated(['cashier'])).toBe(true)
    expect(isDayCloseGated(['admin', 'cashier'])).toBe(false)
    expect(isDayCloseGated(['accountant'])).toBe(false)
    expect(isDayCloseGated(null)).toBe(false)
  })
})

describe('texts and columns', () => {
  it('writes the day-closed, submit and verify texts', () => {
    expect(buildDayClosedText('2026-12-04')).toBe(
      'Day closed: collections for Dec 4, 2026 are closed. Recording and voiding payments dated that day is locked; ask an admin for corrections.',
    )
    expect(buildSubmitConfirmText(0)).toContain('Submit this day-end?')
    expect(buildSubmitConfirmText(-5000)).toContain('short ₱50.00')
    expect(buildVerifyConfirmText({ business_date: '2026-12-04', over_short: '0.00' })).not.toContain('journal')
    expect(buildVerifyConfirmText({ business_date: '2026-12-04', over_short: '-5.00' })).toContain('journal')
  })

  it('lists the column keys', () => {
    expect(CLOSEOUT_COLUMNS.map((column) => column.key)).toEqual([
      'business_date',
      'cashier',
      'status',
      'counted_total',
      'over_short',
      'submitted_at',
    ])
    expect(MY_CLOSEOUT_COLUMNS.map((column) => column.key)).toEqual(['business_date', 'status', 'over_short', 'submitted_at'])
  })
})
