import { describe, expect, it } from 'vitest'
import {
  buildAccountingCards,
  buildAttendanceCards,
  buildCollectionsCards,
  buildEnrollmentCards,
  buildRecentScanRows,
  isCollectionsOwnScope,
  readAttendanceScopeLabel,
} from '@/utils/dashboardCards.js'

function buildScan(scanId) {
  return {
    id: scanId,
    scanned_at: '2026-12-10T23:05:00Z',
    direction: 'in',
    student: { id: scanId, lrn: '123456789012', first_name: 'Ana', middle_name: 'Cruz', last_name: 'Reyes' },
    grade_level: { id: 1, name: 'Grade 7' },
    section: { id: 2, name: 'Rizal' },
  }
}

const MAPPED_CASH = { is_mapped: true, account: { id: 12, code: '1010', name: 'Cash on Hand' }, balance: '1500.00' }
const UNMAPPED_CASH = { is_mapped: false, account: null, balance: null }
const VOUCHER_SUMMARY = { count: 3, gross_total: '1200.00', net_total: '1100.00' }

function buildAccounting(overrides) {
  return {
    cash_on_hand: MAPPED_CASH,
    cash_in_bank: UNMAPPED_CASH,
    vouchers_awaiting_approval: VOUCHER_SUMMARY,
    vouchers_awaiting_release: { count: 1, gross_total: '50.00', net_total: '45.00' },
    unposted_event_count: 4,
    undeposited_closeouts: { count: 2, total: '900.00' },
    draft_journal_entry_count: 5,
    ...overrides,
  }
}

function findCard(cards, cardKey) {
  return cards.find((card) => card.key === cardKey)
}

describe('attendance cards', () => {
  it('builds the attendance cards from the summary with the late detail', () => {
    const cards = buildAttendanceCards({ summary: { enrolled: 40, present: 25, late: 3, not_yet_scanned: 15 } })
    expect(cards.map((card) => [card.key, card.label, card.valueText, card.detailText])).toEqual([
      ['present', 'Present', '25', 'Late: 3'],
      ['not-yet-scanned', 'Not yet scanned', '15', ''],
      ['enrolled', 'Enrolled', '40', ''],
    ])
    expect(cards.every((card) => card.to === null)).toBe(true)
  })

  it('keeps the first 10 latest scans keyed `scan-<id>`, with name, grade · section, direction and Manila time (`\'2026-12-10T23:05:00Z\'` → `7:05 AM`)', () => {
    const latestScans = Array.from({ length: 12 }, (_, index) => buildScan(index + 1))
    const scanRows = buildRecentScanRows({ latest_scans: latestScans })
    expect(scanRows).toHaveLength(10)
    expect(scanRows[0]).toEqual({
      key: 'scan-1',
      studentName: 'Reyes, Ana C.',
      gradeSection: 'Grade 7 · Rizal',
      direction: 'in',
      timeText: '7:05 AM',
    })
    expect(scanRows[9].key).toBe('scan-10')
    expect(buildRecentScanRows({})).toEqual([])
  })

  it('reads the attendance scope label (`own_classes` → `Your classes`; `all` and missing → `\'\'`)', () => {
    expect(readAttendanceScopeLabel({ scope: 'own_classes' })).toBe('Your classes')
    expect(readAttendanceScopeLabel({ scope: 'all' })).toBe('')
    expect(readAttendanceScopeLabel(null)).toBe('')
  })
})

describe('enrollment cards', () => {
  it('builds the enrollment cards from `students_on_hold`, including no active school year', () => {
    const cards = buildEnrollmentCards({
      school_year: { id: 1, name: '2026-2027' },
      enrolled_count: 200,
      recent_enrollment_count: 7,
      students_on_hold: 9,
    })
    expect(cards.map((card) => [card.label, card.valueText, card.detailText])).toEqual([
      ['Enrolled', '200', 'SY 2026-2027'],
      ['Enrolled in the last 7 days', '7', ''],
      ['Students on payment hold', '9', ''],
    ])
    expect(buildEnrollmentCards({ school_year: null, enrolled_count: 0 })[0].detailText).toBe('No active school year')
  })
})

describe('collections cards', () => {
  it('builds the school-scope collections cards from `today`, `month`, `outstanding_ar` and `government_claims_outstanding`', () => {
    const cards = buildCollectionsCards({
      scope: 'school',
      today: { count: 2, total: '300.00' },
      month: { from: '2026-12-01', count: 10, total: '5000.00' },
      outstanding_ar: '12000.50',
      government_claims_outstanding: '800.00',
    })
    expect(cards.map((card) => [card.key, card.valueText, card.detailText])).toEqual([
      ['today', '₱300.00', '2 payments'],
      ['month', '₱5,000.00', '10 payments since Dec 1'],
      ['ar', '₱12,000.50', ''],
      ['government', '₱800.00', ''],
    ])
    expect(isCollectionsOwnScope({ scope: 'school' })).toBe(false)
  })

  it('builds only the two own-scope collections cards', () => {
    const collections = { scope: 'own', today: { count: 1, total: '75.25' }, open_total: '100.00' }
    const cards = buildCollectionsCards(collections)
    expect(cards.map((card) => [card.key, card.valueText, card.detailText])).toEqual([
      ['my-today', '₱75.25', '1 payments'],
      ['my-open', '₱100.00', 'Not yet closed out'],
    ])
    expect(isCollectionsOwnScope(collections)).toBe(true)
  })
})

describe('accounting cards', () => {
  it('links a mapped cash card to the general ledger with `account_id` as a string', () => {
    const cashCard = findCard(buildAccountingCards(buildAccounting()), 'cash-on-hand')
    expect(cashCard.valueText).toBe('₱1,500.00')
    expect(cashCard.detailText).toBe('1010 · Cash on Hand')
    expect(cashCard.to).toEqual({ name: 'GeneralLedger', query: { account_id: '12' } })
  })

  it('shows Not mapped with no link for `is_mapped: false`, and a minus sign for a negative balance', () => {
    const cards = buildAccountingCards(
      buildAccounting({ cash_on_hand: { ...MAPPED_CASH, balance: '-1000.00' } }),
    )
    expect(findCard(cards, 'cash-on-hand').valueText).toBe('-₱1,000.00')
    const bankCard = findCard(cards, 'cash-in-bank')
    expect(bankCard.valueText).toBe('Not mapped')
    expect(bankCard.detailText).toBe('Set it in Posting settings')
    expect(bankCard.to).toBeNull()
  })

  it('shows the voucher net total with the gross detail, and links the voucher, unposted, undeposited and draft cards to their pages', () => {
    const cards = buildAccountingCards(buildAccounting())
    expect(cards).toHaveLength(7)
    const approvalCard = findCard(cards, 'awaiting-approval')
    expect(approvalCard.valueText).toBe('₱1,100.00')
    expect(approvalCard.detailText).toBe('3 vouchers · Gross ₱1,200.00')
    expect(approvalCard.to).toEqual({ name: 'DisbursementVouchers' })
    expect(findCard(cards, 'awaiting-release').to).toEqual({ name: 'DisbursementVouchers' })
    expect(findCard(cards, 'unposted').to).toEqual({ name: 'PostingSettings' })
    expect(findCard(cards, 'undeposited')).toMatchObject({ valueText: '2', detailText: '₱900.00', to: { name: 'BankDeposits' } })
    expect(findCard(cards, 'draft-entries')).toMatchObject({ valueText: '5', to: { name: 'JournalEntries' } })
  })

  it('shows "—" for invalid money and counts, and groups thousands (`1234567` → `1,234,567`)', () => {
    const cards = buildAccountingCards(
      buildAccounting({
        unposted_event_count: 1234567,
        vouchers_awaiting_approval: { count: 'x', gross_total: 'bad', net_total: null },
        draft_journal_entry_count: -1,
      }),
    )
    expect(findCard(cards, 'unposted').valueText).toBe('1,234,567')
    expect(findCard(cards, 'awaiting-approval')).toMatchObject({ valueText: '—', detailText: '— vouchers · Gross —' })
    expect(findCard(cards, 'draft-entries').valueText).toBe('—')
  })
})
