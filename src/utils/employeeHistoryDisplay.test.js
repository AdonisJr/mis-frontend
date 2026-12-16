import { describe, it, expect } from 'vitest'
import { AUDIT_ACTION_LABELS, formatAuditLine, formatRateChangeLine } from '@/utils/employeeHistoryDisplay.js'

describe('AUDIT_ACTION_LABELS', () => {
  it('mirrors the seven backend actions', () => {
    expect(Object.keys(AUDIT_ACTION_LABELS)).toEqual([
      'view_sensitive',
      'reveal',
      'create',
      'update',
      'rate_change',
      'document_download',
      'payroll_view',
    ])
    expect(AUDIT_ACTION_LABELS).not.toHaveProperty('bank_file_export')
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
  })
})

describe('formatRateChangeLine', () => {
  it('shows the date, the rate with its unit and the reason', () => {
    const rateChange = { rate: '25000.00', pay_basis: 'monthly', effective_date: '2026-06-01', reason: 'Raise' }
    expect(formatRateChangeLine(rateChange)).toBe('Jun 1, 2026: ₱25,000.00 / month, Raise')
  })
})
