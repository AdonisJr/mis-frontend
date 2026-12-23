import { describe, it, expect } from 'vitest'
import {
  UNPOSTED_EVENT_COLUMNS,
  buildPostPendingSummary,
  buildPostPendingToastText,
  buildUnpostedRows,
  formatUnpostedReason,
  formatUnpostedType,
  pickPostPendingToastKind,
} from '@/utils/unpostedEventsDisplay.js'

const STUDENT = { id: 1, lrn: '123', first_name: 'Ana', middle_name: 'Lopez', last_name: 'Cruz' }
const EVENT = {
  type: 'payment',
  source_id: 7,
  date: '2026-11-20',
  student: STUDENT,
  amount: '1500.00',
  reason: 'mapping_missing',
  reason_message: 'No account is mapped.',
}

describe('columns and labels', () => {
  it('lists the column keys', () => {
    expect(UNPOSTED_EVENT_COLUMNS.map((column) => column.key)).toEqual(['type', 'date', 'student', 'amount', 'reason'])
  })

  it('labels the fifteen event types and falls back to the raw value', () => {
    expect(formatUnpostedType('assessment')).toBe('Assessment')
    expect(formatUnpostedType('assessment_reversal')).toBe('Re-assessment reversal')
    expect(formatUnpostedType('payment')).toBe('Payment')
    expect(formatUnpostedType('payment_void')).toBe('Payment void')
    expect(formatUnpostedType('closeout_over_short')).toBe('Day-end over/short')
    expect(formatUnpostedType('bank_deposit')).toBe('Bank deposit')
    expect(formatUnpostedType('bank_deposit_void')).toBe('Bank deposit void')
    expect(formatUnpostedType('government_collection')).toBe('Government collection')
    expect(formatUnpostedType('government_collection_void')).toBe('Government collection void')
    expect(formatUnpostedType('government_disallowance')).toBe('Government disallowance')
    expect(formatUnpostedType('government_disallowance_undo')).toBe('Government disallowance undo')
    expect(formatUnpostedType('disbursement_voucher')).toBe('Disbursement voucher')
    expect(formatUnpostedType('disbursement_voucher_void')).toBe('Disbursement voucher void')
    expect(formatUnpostedType('payroll_run')).toBe('Payroll run')
    expect(formatUnpostedType('payroll_payment')).toBe('Payroll payment')
    expect(formatUnpostedType('refund')).toBe('refund')
  })

  it('labels reasons, then reason_message, then the code', () => {
    expect(formatUnpostedReason({ reason: 'mapping_missing' })).toBe('Account mapping missing')
    expect(formatUnpostedReason({ reason: 'account_inactive' })).toBe('Mapped account inactive')
    expect(formatUnpostedReason({ reason: 'not_posted' })).toBe('Not posted yet')
    expect(formatUnpostedReason({ reason: 'amount_over_limit' })).toBe('Amount above limit')
    expect(formatUnpostedReason({ reason: 'posting_refused' })).toBe('Refused by the journal')
    expect(formatUnpostedReason({ reason: 'unexpected_error' })).toBe('Unexpected error')
    expect(formatUnpostedReason({ reason: 'loan_refused' })).toBe('Loan no longer covers the deduction')
    expect(formatUnpostedReason({ reason: 'new_code', reason_message: 'Something new.' })).toBe('Something new.')
    expect(formatUnpostedReason({ reason: 'new_code' })).toBe('new_code')
  })
})

describe('buildUnpostedRows', () => {
  it('builds display rows and tolerates a non-array and a missing student', () => {
    expect(buildUnpostedRows([EVENT])).toEqual([
      {
        key: 'payment-7',
        type: 'Payment',
        date: 'Nov 20, 2026',
        student: 'Cruz, Ana L.',
        amount: '₱1,500.00',
        reason: 'Account mapping missing',
      },
    ])
    expect(buildUnpostedRows([{ ...EVENT, student: null }])[0].student).toBe('—')
    expect(buildUnpostedRows(null)).toEqual([])
  })
})

describe('buildPostPendingSummary', () => {
  it('words the posted count in singular and plural', () => {
    expect(buildPostPendingSummary({ posted_count: 1, failed_count: 0, failures: [] })).toEqual({
      postedText: 'Posted 1 event.',
      failedText: '',
      skippedText: '',
      failedLines: [],
    })
    expect(buildPostPendingSummary({ posted_count: 3, failed_count: 0, failures: [] }).postedText).toBe('Posted 3 events.')
  })

  it('lists the failures with their reasons', () => {
    const failures = [EVENT, { ...EVENT, type: 'assessment', source_id: 9, reason: 'account_inactive' }]
    const summary = buildPostPendingSummary({ posted_count: 2, failed_count: 2, failures })
    expect(summary.postedText).toBe('Posted 2 events.')
    expect(summary.failedText).toBe('2 could not be posted:')
    expect(summary.failedLines).toEqual([
      { key: 'payment-7', text: 'Payment · Nov 20, 2026 · Cruz, Ana L. — Account mapping missing' },
      { key: 'assessment-9', text: 'Assessment · Nov 20, 2026 · Cruz, Ana L. — Mapped account inactive' },
    ])
  })

  it('says nothing to post for zero, empty and non-object responses', () => {
    const empty = { postedText: 'Nothing to post.', failedText: '', skippedText: '', failedLines: [] }
    expect(buildPostPendingSummary({ posted_count: 0, failed_count: 0, failures: [] })).toEqual(empty)
    expect(buildPostPendingSummary(null)).toEqual(empty)
    expect(buildPostPendingSummary('x')).toEqual(empty)
  })
})

describe('period_closed events', () => {
  it('words the closed-period reason from the event date and falls back on a malformed date', () => {
    const closedEvent = { ...EVENT, reason: 'period_closed', reason_message: 'Its accounting period is closed.' }
    expect(formatUnpostedReason({ ...closedEvent, date: '2030-03-14' })).toBe(
      'Period closed — reopen March 2030 or post a manual adjustment',
    )
    expect(formatUnpostedReason({ ...closedEvent, date: 'soon' })).toBe('Its accounting period is closed.')
  })

  it('words the skipped count in singular and plural and drops the nothing-to-post text', () => {
    const oneSkipped = buildPostPendingSummary({ posted_count: 0, failed_count: 0, skipped_count: 1, failures: [] })
    expect(oneSkipped.skippedText).toBe('Skipped 1 event in a closed period.')
    expect(oneSkipped.postedText).toBe('')
    expect(buildPostPendingSummary({ posted_count: 2, skipped_count: 3 }).skippedText).toBe('Skipped 3 events in closed periods.')
  })

  it('joins the non-empty summary parts into the toast text', () => {
    const toastText = buildPostPendingToastText({ postedText: 'Posted 2 events.', failedText: '1 could not be posted:', skippedText: '' })
    expect(toastText).toBe('Posted 2 events. 1 could not be posted:')
    expect(buildPostPendingToastText({ postedText: '', failedText: '', skippedText: 'Skipped 1 event in a closed period.' })).toBe(
      'Skipped 1 event in a closed period.',
    )
    expect(buildPostPendingToastText({ postedText: 'Nothing to post.', failedText: '', skippedText: '' })).toBe('Nothing to post.')
    expect(buildPostPendingToastText({ postedText: '', failedText: '2 could not be posted:', skippedText: '' })).toBe(
      '2 could not be posted:',
    )
  })
})

describe('pickPostPendingToastKind', () => {
  it('picks success, warning, error and info', () => {
    expect(pickPostPendingToastKind({ posted_count: 2, failed_count: 0, failures: [] })).toBe('success')
    expect(pickPostPendingToastKind({ posted_count: 2, failed_count: 1, failures: [EVENT] })).toBe('warning')
    expect(pickPostPendingToastKind({ posted_count: 0, failed_count: 1, failures: [EVENT] })).toBe('error')
    expect(pickPostPendingToastKind({ posted_count: 0, failed_count: 0, failures: [] })).toBe('info')
    expect(pickPostPendingToastKind(null)).toBe('info')
  })
})
