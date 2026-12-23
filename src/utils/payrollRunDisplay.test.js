import { describe, it, expect } from 'vitest'
import {
  PAYROLL_PAYMENT_COLUMNS,
  PAYROLL_RUN_COLUMNS,
  PAYROLL_RUN_STATUS_OPTIONS,
  PAYROLL_RUN_TYPE_OPTIONS,
  buildApproveRunMessage,
  buildAsOfNote,
  buildBankFileName,
  buildPaymentRows,
  buildPayrollRunRows,
  buildPostingNotice,
  buildRunAuditItems,
  buildRunInfoItems,
  formatRunNumber,
  formatRunTypeText,
  formatRunPeriod,
  getRunStatusChip,
  readRunActions,
} from '@/utils/payrollRunDisplay.js'

const PERIOD = {
  id: 12,
  start_date: '2031-03-01',
  end_date: '2031-03-15',
  pay_date: '2031-03-15',
  status: 'in_payroll',
  cutoff_index: 1,
  pay_schedule_name: 'Teachers',
  pay_frequency: 'semi_monthly',
}
const TOTALS = { employee_count: 2, net_pay: '1000.00' }

function buildRun(overrides) {
  return {
    id: 12,
    run_number: null,
    type: 'regular',
    status: 'computed',
    pay_period: PERIOD,
    pay_date: '2031-03-15',
    as_of: '2031-03-15',
    totals: TOTALS,
    prepared_by: { id: 1, name: 'Ana Cruz' },
    computed_at: '2031-03-14T02:00:00Z',
    created_at: '2031-03-14T01:00:00Z',
    ...overrides,
  }
}

describe('catalogs and chips', () => {
  it('lists the types, statuses and columns and shows unknown statuses as a neutral dash', () => {
    expect(PAYROLL_RUN_TYPE_OPTIONS.map((option) => option.label)).toEqual(['Regular', 'Off-cycle'])
    expect(PAYROLL_RUN_STATUS_OPTIONS.map((option) => option.value)).toEqual([
      'draft',
      'computed',
      'approved',
      'posted',
      'paid',
      'cancelled',
    ])
    expect(PAYROLL_RUN_COLUMNS).toHaveLength(8)
    expect(getRunStatusChip('draft').colorClass).toContain('neutral')
    expect(getRunStatusChip('computed').colorClass).toContain('warning')
    expect(getRunStatusChip('approved').colorClass).toContain('success')
    expect(getRunStatusChip('cancelled').colorClass).toContain('danger')
    expect(getRunStatusChip('posted')).toEqual({ label: 'Posted', colorClass: 'bg-success-soft text-success' })
    expect(getRunStatusChip('paid')).toEqual({ label: 'Paid', colorClass: 'bg-success-soft text-success' })
    expect(getRunStatusChip('reversed')).toEqual({ label: '—', colorClass: 'bg-neutral-soft text-neutral' })
  })
})

describe('run number and period', () => {
  it('uses the PR number once approved and Run # before', () => {
    expect(formatRunNumber(buildRun({ run_number: 'PR-000001' }))).toBe('PR-000001')
    expect(formatRunNumber(buildRun())).toBe('Run #12')
    expect(formatRunPeriod(buildRun())).toBe('Mar 1, 2031 – Mar 15, 2031')
    expect(formatRunPeriod(buildRun({ pay_period: null, type: 'off_cycle' }))).toBe('Off-cycle')
  })
})

describe('buildPayrollRunRows', () => {
  it('builds a regular computed row', () => {
    expect(buildPayrollRunRows([buildRun()])[0]).toEqual({
      key: 'run-12',
      id: 12,
      numberText: 'Run #12',
      typeText: 'Regular',
      periodText: 'Mar 1, 2031 – Mar 15, 2031',
      payDateText: 'Mar 15, 2031',
      employeeCountText: '2',
      netPayText: '₱1,000.00',
      preparedByName: 'Ana Cruz',
      statusChip: getRunStatusChip('computed'),
    })
    expect(buildPayrollRunRows(null)).toEqual([])
  })

  it('shows dashes for an off-cycle draft before the first compute', () => {
    const draft = buildRun({ type: 'off_cycle', pay_period: null, status: 'draft', computed_at: null })
    expect(buildPayrollRunRows([draft])[0]).toMatchObject({
      typeText: 'Off-cycle',
      periodText: 'Off-cycle',
      employeeCountText: '—',
      netPayText: '—',
    })
  })
})

describe('buildRunInfoItems', () => {
  it('lists the period details for a regular run and only date and employees off-cycle', () => {
    const labels = buildRunInfoItems(buildRun()).map((item) => item.label)
    expect(labels).toEqual(['Pay schedule', 'Period', 'Cut-off', 'Pay date', 'Employees', 'Attendance counted to'])
    expect(buildRunInfoItems(buildRun()).find((item) => item.label === 'Cut-off').text).toBe('1st cut-off')
    const offCycle = buildRunInfoItems(buildRun({ type: 'off_cycle', pay_period: null }))
    expect(offCycle.map((item) => item.label)).toEqual(['Pay date', 'Employees'])
    expect(buildRunInfoItems(null)).toEqual([])
  })
})

describe('buildAsOfNote', () => {
  it('words the note by the day before the end, the end, and null as-of', () => {
    expect(buildAsOfNote(buildRun({ as_of: '2031-03-13' }))).toBe(
      'Attendance is counted to Mar 13, 2031. Later days are paid as scheduled and corrected in the next regular run.',
    )
    expect(buildAsOfNote(buildRun({ as_of: '2031-03-15' }))).toBe('')
    expect(buildAsOfNote(buildRun({ as_of: null }))).toBe(
      'No attendance is counted yet. All days are paid as scheduled and corrected in the next regular run.',
    )
    expect(buildAsOfNote(buildRun({ as_of: null, computed_at: null }))).toBe('')
    expect(buildAsOfNote(buildRun({ pay_period: null }))).toBe('')
  })
})

describe('buildRunAuditItems', () => {
  it('lists only the steps with a user and the cancel reason', () => {
    const auditItems = buildRunAuditItems(
      buildRun({
        computed_by: { id: 2, name: 'Bo Reyes' },
        cancelled_by: { id: 3, name: 'Cy Lim' },
        cancelled_at: '2031-03-14T03:00:00Z',
        cancel_reason: 'Wrong period',
      }),
    )
    expect(auditItems.map((item) => item.label)).toEqual(['Prepared', 'Computed', 'Cancelled', 'Cancel reason'])
    expect(auditItems[0].text).toContain('Ana Cruz · ')
    expect(auditItems[3].text).toBe('Wrong period')
    expect(buildRunAuditItems(null)).toEqual([])
  })

  it('adds Posted and Paid when their stamps are set', () => {
    const auditItems = buildRunAuditItems(buildRun({ posted_at: '2031-03-14T03:00:00Z', paid_at: '2031-03-15T03:00:00Z' }))
    expect(auditItems.map((item) => item.label)).toEqual(['Prepared', 'Posted', 'Paid'])
    expect(buildRunAuditItems(buildRun({ posted_at: null, paid_at: null })).map((item) => item.label)).toEqual(['Prepared'])
  })
})

describe('readRunActions', () => {
  it('is true only for a literal true', () => {
    expect(
      readRunActions({
        can_recompute: true,
        can_edit: 'yes',
        can_approve: 1,
        can_cancel: false,
        can_record_payment: true,
        can_download_bank_file: 'yes',
        can_email_payslips: true,
        can_download_payslips: 'yes',
        can_generate_payslips: true,
        status: 'posted',
      }),
    ).toEqual({
      canRecompute: true,
      canEdit: false,
      canApprove: false,
      canCancel: false,
      canRecordPayment: true,
      canDownloadBankFile: false,
      canEmailPayslips: true,
      canDownloadPayslips: false,
      canGeneratePayslips: true,
      hasPayslips: true,
    })
    expect(readRunActions(null).canApprove).toBe(false)
  })

  it('shows the payslips only from approved on', () => {
    expect(readRunActions({ status: 'computed' }).hasPayslips).toBe(false)
    expect(readRunActions({ status: 'approved' }).hasPayslips).toBe(true)
  })
})

describe('buildApproveRunMessage', () => {
  it('adds the lock sentence for a regular run only', () => {
    const regular = 'Approve Run #12 for ₱1,000.00 net (2 employees)? A PR number is assigned and the run can no longer be changed.'
    expect(buildApproveRunMessage(buildRun())).toBe(regular + ' Attendance and leave for this pay period are locked.')
    expect(buildApproveRunMessage(buildRun({ type: 'off_cycle', pay_period: null }))).toBe(regular)
    expect(buildApproveRunMessage(buildRun({ totals: { employee_count: 1, net_pay: '5.00' } }))).toContain('(1 employee)')
  })
})

describe('buildPostingNotice', () => {
  it('explains a pending post by its reason', () => {
    const suffix = '. Accounting posts it with Post pending on Posting settings once this is fixed.'
    const missing = buildRun({ posting: { state: 'pending', reason: 'mapping_missing', reason_message: 'x' } })
    expect(buildPostingNotice(missing)).toBe('Not posted to the journal yet: Account mapping missing' + suffix)
    const closed = buildRun({ posting: { state: 'pending', reason: 'period_closed', reason_message: 'x' } })
    expect(buildPostingNotice(closed)).toBe('Not posted to the journal yet: Period closed — reopen March 2031 or post a manual adjustment' + suffix)
    const unknown = buildRun({ posting: { state: 'pending', reason: 'new_reason', reason_message: 'Something else' } })
    expect(buildPostingNotice(unknown)).toContain('Something else')
  })

  it('shows nothing for a posted run or a missing posting', () => {
    expect(buildPostingNotice(buildRun({ posting: { state: 'posted', reason: null, reason_message: null } }))).toBe('')
    expect(buildPostingNotice(buildRun({ posting: null }))).toBe('')
    expect(buildPostingNotice(null)).toBe('')
  })
})

describe('payments', () => {
  it('builds payment rows for a whole run and one employee', () => {
    expect(PAYROLL_PAYMENT_COLUMNS.map((column) => column.key)).toEqual(['date', 'scope', 'account', 'reference', 'amount', 'recorded_by'])
    const paymentRows = buildPaymentRows([
      {
        id: 3,
        scope: 'run',
        payment_date: '2031-03-15',
        bank_account: { id: 7, code: '1010', name: 'Cash in Bank' },
        bank_reference: null,
        line_count: 3,
        amount: '3000.00',
        recorded_by: { id: 1, name: 'Ana Cruz' },
        created_at: '2031-03-15T01:00:00Z',
      },
      { id: 4, scope: 'lines', payment_date: '2031-03-15', bank_account: { id: 7, code: '1010', name: 'Cash in Bank' }, bank_reference: 'REF', line_count: 1, amount: '10.00', recorded_by: null },
    ])
    expect(paymentRows[0]).toEqual({
      key: 'payment-3',
      dateText: 'Mar 15, 2031',
      scopeText: 'Whole run · 3 employees',
      accountText: '1010 Cash in Bank',
      referenceText: '—',
      amountText: '₱3,000.00',
      recordedByName: 'Ana Cruz',
    })
    expect(paymentRows[1]).toMatchObject({ scopeText: '1 employee', referenceText: 'REF', recordedByName: '—' })
    expect(buildPaymentRows(undefined)).toEqual([])
  })

  it('adds the purpose and the 13th-month percent to the type text', () => {
    expect(formatRunTypeText({ type: 'off_cycle', purpose: null })).toBe('Off-cycle')
    expect(formatRunTypeText({ type: 'off_cycle', purpose: 'thirteenth_month', thirteenth_month_percent: 50 })).toBe('Off-cycle · 13th month (50%)')
    expect(formatRunTypeText({ type: 'off_cycle', purpose: 'thirteenth_month', thirteenth_month_percent: null })).toBe('Off-cycle · 13th month')
    expect(formatRunTypeText({ type: 'off_cycle', purpose: 'final_pay' })).toBe('Off-cycle · Final pay')
    expect(formatRunTypeText({ type: 'off_cycle', purpose: 'annualization' })).toBe('Off-cycle · Annualization')
  })

  it('shows an unknown purpose as raw text and carries it into the run row', () => {
    expect(formatRunTypeText({ type: 'off_cycle', purpose: 'severance' })).toBe('Off-cycle · severance')
    const [runRow] = buildPayrollRunRows([buildRun({ type: 'off_cycle', pay_period: null, purpose: 'final_pay' })])
    expect(runRow.typeText).toBe('Off-cycle · Final pay')
  })

  it('names the bank file after the run number', () => {
    expect(buildBankFileName(buildRun({ run_number: 'PR-000001' }))).toBe('PR-000001-bank-file.csv')
  })
})
