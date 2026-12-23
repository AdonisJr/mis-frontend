import { describe, it, expect } from 'vitest'
import {
  EMPLOYEE_PAYSLIP_COLUMNS,
  MAIL_LOG_NOTE,
  PAYSLIP_DOWNLOAD_NOTE,
  RUN_PAYSLIP_COLUMNS,
  buildEmailPayslipsMessage,
  buildEmailQueuedMessage,
  buildEmployeePayslipRows,
  buildMissingPayslipNote,
  buildPayslipFileName,
  buildResendFailedMessage,
  buildRunPayslipRows,
  buildRunPayslipsFileName,
  countPayslipStatuses,
  getPayslipStatusChip,
  readEmailConfirmTitle,
  readPayslipPanelActions,
} from '@/utils/payslipDisplay.js'

const RUN = { id: 5, run_number: 'PR-000001' }

function buildPayslip(overrides = {}) {
  return {
    line_id: 1,
    payslip_id: 11,
    employee: { id: 3, employee_no: 'E-0003', last_name: 'Cruz', first_name: 'Ana', department: { id: 1, name: 'Science' } },
    net_pay: '12000.50',
    is_generated: true,
    generation_error: null,
    file_name: 'payslip-cruz.pdf',
    delivery_status: 'not_sent',
    delivery_reason: null,
    sent_at: null,
    attempt_count: 0,
    can_download: true,
    can_resend: false,
    ...overrides,
  }
}

describe('getPayslipStatusChip', () => {
  it('mirrors the five delivery statuses and shows a neutral dash for an unknown one', () => {
    expect(['not_sent', 'queued', 'sent', 'failed', 'skipped'].map((status) => getPayslipStatusChip(status).label)).toEqual([
      'Not sent',
      'Queued',
      'Sent',
      'Failed',
      'Skipped',
    ])
    expect(getPayslipStatusChip('queued').colorClass).toBe('bg-warning-soft text-warning')
    expect(getPayslipStatusChip('weird')).toEqual({ label: '—', colorClass: 'bg-neutral-soft text-neutral' })
    expect(RUN_PAYSLIP_COLUMNS.map((column) => column.key)).toEqual(['employee', 'net', 'file', 'status', 'sent'])
    expect(EMPLOYEE_PAYSLIP_COLUMNS.map((column) => column.key)).toEqual(['run', 'period', 'pay_date', 'net', 'status'])
  })
})

describe('buildRunPayslipRows', () => {
  it('builds sent, not generated, failed and skipped rows', () => {
    const rows = buildRunPayslipRows([
      buildPayslip({ delivery_status: 'sent', sent_at: '2031-03-15T01:30:00Z', can_resend: true }),
      buildPayslip({ line_id: 2, payslip_id: null, is_generated: false, file_name: null, can_download: false }),
      buildPayslip({ line_id: 3, is_generated: false, generation_error: 'Disk full' }),
      buildPayslip({ line_id: 4, delivery_status: 'skipped', delivery_reason: 'No email address' }),
    ])
    expect(rows[0]).toMatchObject({
      key: 'line-1',
      employeeName: 'Cruz, Ana',
      employeeNo: 'E-0003',
      departmentText: 'Science',
      netText: '₱12,000.50',
      fileText: 'Ready',
      sentText: 'Mar 15, 2031 9:30 AM',
      fileName: 'payslip-cruz.pdf',
      canDownload: true,
      canResend: true,
    })
    expect(rows[1]).toMatchObject({ payslipId: null, fileText: 'Not generated', sentText: '—', fileName: '', canDownload: false })
    expect(rows[2].fileText).toBe('Failed')
    expect(rows[3]).toMatchObject({ statusReasonText: 'No email address' })
    expect(rows[3].statusChip.label).toBe('Skipped')
    expect(buildRunPayslipRows(null)).toEqual([])
  })
})

describe('buildEmployeePayslipRows', () => {
  it('builds a regular and an off-cycle row, and an empty list', () => {
    const rows = buildEmployeePayslipRows([
      {
        id: 9,
        line_id: 4,
        payroll_run: { id: 5, run_number: 'PR-000001', pay_date: '2031-03-15', pay_period: { start_date: '2031-03-01', end_date: '2031-03-15' } },
        net_pay: '100.00',
        delivery_status: 'sent',
        file_name: 'a.pdf',
        can_download: true,
      },
      { id: 10, line_id: 5, payroll_run: { id: 6, run_number: 'PR-000002', pay_date: '2031-04-01', pay_period: null }, net_pay: '5.00', delivery_status: 'nope', can_download: false },
    ])
    expect(rows[0]).toMatchObject({ key: 'line-4', payslipId: 9, runText: 'PR-000001', payDateText: 'Mar 15, 2031', netText: '₱100.00', canDownload: true, fileName: 'a.pdf' })
    expect(rows[0].periodText).not.toBe('Off-cycle')
    expect(rows[1]).toMatchObject({ periodText: 'Off-cycle', fileName: '', canDownload: false })
    expect(rows[1].statusChip.label).toBe('—')
    expect(buildEmployeePayslipRows(undefined)).toEqual([])
    expect(buildEmployeePayslipRows([])).toEqual([])
  })
})

describe('countPayslipStatuses', () => {
  it('counts generated waiting rows, missing, queued and skipped', () => {
    const counts = countPayslipStatuses([
      buildPayslip(),
      buildPayslip({ line_id: 2, delivery_status: 'failed' }),
      buildPayslip({ line_id: 3, is_generated: false }),
      buildPayslip({ line_id: 4, delivery_status: 'queued' }),
      buildPayslip({ line_id: 5, delivery_status: 'skipped' }),
    ])
    expect(counts).toEqual({ notSentCount: 1, failedCount: 1, waitingCount: 2, missingCount: 1, queuedCount: 1, skippedCount: 1 })
    expect(countPayslipStatuses(null).waitingCount).toBe(0)
  })
})

describe('readPayslipPanelActions', () => {
  it('follows the be flags and the waiting rows', () => {
    const draftFlags = readPayslipPanelActions({ status: 'draft' }, countPayslipStatuses([]))
    expect(draftFlags).toEqual({ canDownloadAll: false, canGenerate: false, canEmail: false, canResendFailed: false })
    const approved = readPayslipPanelActions(
      { can_generate_payslips: true, can_download_payslips: true },
      countPayslipStatuses([buildPayslip({ is_generated: false })]),
    )
    expect(approved).toEqual({ canDownloadAll: true, canGenerate: true, canEmail: false, canResendFailed: false })
    const posted = readPayslipPanelActions({ can_email_payslips: true }, countPayslipStatuses([buildPayslip()]))
    expect(posted).toMatchObject({ canEmail: true, canResendFailed: false })
    const onlyFailed = readPayslipPanelActions({ can_email_payslips: true }, countPayslipStatuses([buildPayslip({ delivery_status: 'failed' })]))
    expect(onlyFailed).toMatchObject({ canEmail: true, canResendFailed: true })
  })
})

describe('email messages', () => {
  it('builds the confirm for both scopes, singular and without a zero part', () => {
    const mixed = countPayslipStatuses([
      ...Array.from({ length: 10 }, (_, index) => buildPayslip({ line_id: index + 1 })),
      buildPayslip({ line_id: 20, delivery_status: 'failed' }),
      buildPayslip({ line_id: 21, delivery_status: 'failed' }),
    ])
    const protection =
      'Each gets a PDF protected with their employee no. and birth date (MMDD). Employees with no email address or no birth date are skipped.'
    expect(buildEmailPayslipsMessage(RUN, mixed)).toBe(`Email payslips of PR-000001 to 12 employees (10 not sent, 2 failed)? ${protection}`)
    expect(buildResendFailedMessage(RUN, mixed)).toBe(`Resend payslips of PR-000001 to 2 employees whose email failed? ${protection}`)
    const onlyFailed = countPayslipStatuses([buildPayslip({ delivery_status: 'failed' })])
    expect(buildEmailPayslipsMessage(RUN, onlyFailed)).toBe(`Email payslips of PR-000001 to 1 employee (1 failed)? ${protection}`)
    expect(readEmailConfirmTitle('all')).toBe('Email payslips')
    expect(readEmailConfirmTitle('failed')).toBe('Resend failed')

    // queued toast: attempt counts are diffed against the rows before the call
    const previous = [
      buildPayslip({ line_id: 1 }),
      buildPayslip({ line_id: 2, delivery_status: 'skipped' }),
      buildPayslip({ line_id: 3 }),
    ]
    const response = [
      buildPayslip({ line_id: 1, delivery_status: 'queued', attempt_count: 1 }),
      buildPayslip({ line_id: 2, delivery_status: 'skipped' }),
      buildPayslip({ line_id: 3, delivery_status: 'skipped' }),
    ]
    expect(buildEmailQueuedMessage(previous, response)).toBe('1 payslip email queued. 1 skipped.')
    const fastWorker = [buildPayslip({ line_id: 1, delivery_status: 'sent', attempt_count: 1 }), buildPayslip({ line_id: 3, delivery_status: 'queued', attempt_count: 1 })]
    expect(buildEmailQueuedMessage(previous, fastWorker)).toBe('2 payslip emails queued.')
    expect(buildEmailQueuedMessage(null, null)).toBe('0 payslip emails queued.')
  })
})

describe('notes and file names', () => {
  it('builds the missing note and keeps the static notes', () => {
    expect(buildMissingPayslipNote({ missingCount: 0 })).toBe('')
    expect(buildMissingPayslipNote({ missingCount: 1 })).toMatch(/^1 payslip is not generated yet\./)
    expect(buildMissingPayslipNote({ missingCount: 3 })).toBe(
      '3 payslips are not generated yet. They are built in the background after approval; use Generate missing if they stay missing.',
    )
    expect(PAYSLIP_DOWNLOAD_NOTE).toBe('Each download is logged in the history of every employee in the file.')
    expect(MAIL_LOG_NOTE).toMatch(/^Mail is set to log only/)
  })

  it('names one payslip by be name, a blank one by id, and the batch by run number', () => {
    expect(buildPayslipFileName({ fileName: 'payslip-cruz.pdf', payslipId: 11 })).toBe('payslip-cruz.pdf')
    expect(buildPayslipFileName({ fileName: '  ', payslipId: 11 })).toBe('payslip-11.pdf')
    expect(buildRunPayslipsFileName(RUN)).toBe('payslips-PR-000001.pdf')
  })
})
