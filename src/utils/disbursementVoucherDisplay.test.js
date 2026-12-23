import { describe, it, expect } from 'vitest'
import {
  buildApproveConfirmText,
  buildAuditItems,
  buildCancelConfirmText,
  buildPaymentDetailItems,
  buildVoidPromptText,
  buildVoucherLineRows,
  buildVoucherRows,
  buildVoucherSignatures,
  buildVoucherTotalItems,
  formatVoucherNumber,
  getVoucherMethodLabel,
  getVoucherStatusChip,
  readVoucherActions,
} from '@/utils/disbursementVoucherDisplay.js'

const VOUCHER = {
  id: 7,
  voucher_number: 'DV-000001',
  status: 'released',
  voucher_date: '2026-12-01',
  payee: { id: 3, name: 'Meralco' },
  payment_method: 'check',
  source_account: { id: 2, code: '1020', name: 'Cash in Bank' },
  lines: [
    {
      id: 1,
      account: { id: 5, code: '5010', name: 'Utilities' },
      description: 'Nov bill',
      amount: '1500.00',
      remittance_agency: 'sss',
      remittance_month: '2030-09',
    },
    { id: 2, account: { id: 6, code: '5020', name: 'Supplies' }, description: null, amount: '500.00' },
  ],
  gross_amount: '2000.00',
  withholding_tax_amount: '40.00',
  atc_code: 'WC158',
  net_amount: '1960.00',
  check_number: '0042',
  check_date: '2026-12-12',
  bank_reference: null,
  release_date: '2026-12-10',
  prepared_by: { id: 1, name: 'Ana' },
  created_at: '2026-12-01T08:00:00.000000Z',
  approved_by: { id: 2, name: 'Ben' },
  approved_at: '2026-12-02T08:00:00.000000Z',
  released_by: null,
  void_reason: 'Wrong payee',
  can_edit: false,
  can_approve: 'yes',
  can_release: false,
  can_cancel: false,
  can_void: true,
}

describe('status chips, method labels and number', () => {
  it('maps the five statuses and returns null for unknown ones', () => {
    expect(getVoucherStatusChip('draft')).toEqual({ label: 'Draft', colorClass: 'bg-neutral-soft text-neutral' })
    expect(getVoucherStatusChip('approved').colorClass).toBe('bg-warning-soft text-warning')
    expect(getVoucherStatusChip('released').colorClass).toBe('bg-success-soft text-success')
    expect(getVoucherStatusChip('cancelled').label).toBe('Cancelled')
    expect(getVoucherStatusChip('voided').colorClass).toBe('bg-danger-soft text-danger')
    expect(getVoucherStatusChip('toString')).toBeNull()
    expect(getVoucherStatusChip(null)).toBeNull()
  })

  it('labels methods and numbers drafts by id', () => {
    expect(getVoucherMethodLabel('bank_transfer')).toBe('Bank transfer')
    expect(getVoucherMethodLabel('gcash')).toBe('—')
    expect(formatVoucherNumber(VOUCHER)).toBe('DV-000001')
    expect(formatVoucherNumber({ id: 9, voucher_number: null })).toBe('Draft #9')
  })
})

describe('buildVoucherRows', () => {
  it('formats the list row texts', () => {
    const [voucherRow] = buildVoucherRows([VOUCHER])
    expect(voucherRow).toMatchObject({
      key: 7,
      voucherId: 7,
      numberText: 'DV-000001',
      payeeName: 'Meralco',
      methodText: 'Check',
      grossText: '₱2,000.00',
      withholdingText: '₱40.00',
      netText: '₱1,960.00',
      statusChip: { label: 'Released' },
    })
    expect(buildVoucherRows(undefined)).toEqual([])
  })
})

describe('detail items', () => {
  it('builds line rows and total items with the ATC code', () => {
    expect(buildVoucherLineRows(VOUCHER)).toEqual([
      {
        key: 1,
        accountText: '5010 Utilities',
        descriptionText: 'Nov bill',
        amountText: '₱1,500.00',
        remittanceText: 'Remits SSS · September 2030',
      },
      { key: 2, accountText: '5020 Supplies', descriptionText: '—', amountText: '₱500.00', remittanceText: '' },
    ])
    expect(buildVoucherTotalItems(VOUCHER).map((item) => [item.label, item.text])).toEqual([
      ['Gross', '₱2,000.00'],
      ['Withholding (ATC WC158)', '₱40.00'],
      ['Net', '₱1,960.00'],
    ])
  })

  it('builds payment and audit items for the present steps only', () => {
    expect(buildPaymentDetailItems(VOUCHER).map((item) => item.label)).toEqual([
      'Method',
      'Source account',
      'Check no.',
      'Check date',
      'Release date',
    ])
    expect(buildPaymentDetailItems({ ...VOUCHER, payment_method: 'bank_transfer', bank_reference: 'BT-1' })[2]).toEqual({
      key: 'bank_reference',
      label: 'Bank reference',
      text: 'BT-1',
    })
    expect(buildAuditItems(VOUCHER).map((item) => [item.label, item.text])).toEqual([
      ['Prepared by', 'Ana · Dec 1, 2026'],
      ['Approved by', 'Ben · Dec 2, 2026'],
      ['Void reason', 'Wrong payee'],
    ])
  })
})

describe('actions, confirm texts and signatures', () => {
  it('reads each action strictly from true', () => {
    expect(readVoucherActions(VOUCHER)).toEqual({ canEdit: false, canApprove: false, canRelease: false, canCancel: false, canVoid: true })
    expect(readVoucherActions(null).canVoid).toBe(false)
  })

  it('words the approve, cancel and void prompts and the signature names', () => {
    expect(buildApproveConfirmText({ id: 4, net_amount: '1960.00' })).toBe(
      'Approve Draft #4 for ₱1,960.00? A DV number is assigned and the voucher can no longer be edited.',
    )
    expect(buildCancelConfirmText(VOUCHER)).toBe('Cancel DV-000001? A cancelled voucher cannot be reopened.')
    expect(buildVoidPromptText(VOUCHER)).toBe("Void DV-000001? Its journal entry is reversed on today's date.")
    expect(buildVoucherSignatures(VOUCHER)).toEqual({ preparedName: 'Ana', approvedName: 'Ben' })
    expect(buildVoucherSignatures({})).toEqual({ preparedName: '', approvedName: '' })
  })
})
