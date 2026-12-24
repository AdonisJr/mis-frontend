import { describe, it, expect } from 'vitest'
import { AUDIT_ACTION_LABELS, formatAuditLine, formatRateChangeLine } from '@/utils/employeeHistoryDisplay.js'

describe('AUDIT_ACTION_LABELS', () => {
  it('mirrors the fifteen backend actions', () => {
    expect(Object.keys(AUDIT_ACTION_LABELS)).toEqual([
      'view_sensitive',
      'reveal',
      'create',
      'update',
      'rate_change',
      'document_download',
      'payroll_view',
      'bank_file_export',
      'payslip_download',
      'payslip_email',
      'government_report',
      'change_request_filed',
      'change_request_approved',
      'change_request_rejected',
      'change_request_cancelled',
    ])
  })
})

describe('formatAuditLine', () => {
  it('joins the action, the changed field names and the actor', () => {
    const auditLog = { action: 'reveal', changed_fields: ['tin'], actor: { id: 1, name: 'Ana Cruz' } }
    expect(formatAuditLine(auditLog)).toBe('Revealed tin by Ana Cruz')
    expect(formatAuditLine({ action: 'update', changed_fields: ['contact', 'address'], actor: { name: 'Bo' } })).toBe(
      'Updated contact, address by Bo',
    )
    expect(formatAuditLine({ action: 'create', changed_fields: [], actor: { name: 'Bo' } })).toBe('Created by Bo')
    expect(formatAuditLine({ action: 'bank_file_export', changed_fields: ['bank_account_no'], actor: { name: 'Ana Cruz' } })).toBe(
      'Bank file export bank_account_no by Ana Cruz',
    )
    expect(formatAuditLine({ action: 'payslip_download', changed_fields: ['payroll_run_line:12'], actor: { name: 'Ana Cruz' } })).toBe(
      'Downloaded payslip payroll_run_line:12 by Ana Cruz',
    )
  })
})

describe('formatRateChangeLine', () => {
  it('shows the date, the rate with its unit and the reason', () => {
    const rateChange = { rate: '25000.00', pay_basis: 'monthly', effective_date: '2026-06-01', reason: 'Raise' }
    expect(formatRateChangeLine(rateChange)).toBe('Jun 1, 2026: ₱25,000.00 / month, Raise')
  })
})

describe('change request audit labels', () => {
  it('labels the four change request actions', () => {
    expect(AUDIT_ACTION_LABELS.change_request_filed).toBe('Change request filed')
    expect(AUDIT_ACTION_LABELS.change_request_approved).toBe('Change request approved')
    expect(AUDIT_ACTION_LABELS.change_request_rejected).toBe('Change request rejected')
    expect(AUDIT_ACTION_LABELS.change_request_cancelled).toBe('Change request cancelled')
  })
})
