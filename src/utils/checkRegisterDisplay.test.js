import { describe, it, expect } from 'vitest'
import {
  buildCheckRegisterCsv,
  buildCheckRegisterParams,
  buildCheckRegisterPrintItems,
  buildCheckRegisterRows,
  buildCheckRegisterTotalRows,
  buildVoucherDetailLink,
  createCheckRegisterFilters,
} from '@/utils/checkRegisterDisplay.js'

const BANK = { id: 2, code: '1020', name: 'Cash in Bank' }
const REGISTER = {
  rows: [
    {
      id: 7,
      release_date: '2026-12-03',
      voucher_number: 'DV-000001',
      payee: { id: 3, name: 'Meralco' },
      payment_method: 'check',
      check_number: '0042',
      bank_reference: null,
      particulars: 'Power bill',
      gross_amount: '2000.00',
      withholding_tax_amount: '40.00',
      net_amount: '1960.00',
      status: 'released',
    },
    {
      id: 8,
      release_date: '2026-12-04',
      voucher_number: 'DV-000002',
      payee: { id: 4, name: '=HYPERLINK(1)' },
      payment_method: 'cash',
      check_number: null,
      bank_reference: null,
      particulars: 'Petty cash',
      gross_amount: '300.00',
      withholding_tax_amount: '0.00',
      net_amount: '300.00',
      status: 'voided',
    },
  ],
  totals_by_source_account: [
    { source_account: BANK, voucher_count: 1, gross_amount: '2000.00', withholding_tax_amount: '40.00', net_amount: '1960.00' },
  ],
  totals: { voucher_count: 1, gross_amount: '2000.00', withholding_tax_amount: '40.00', net_amount: '1960.00' },
}

describe('filters and params', () => {
  it('defaults to Jan 1 through today and builds params from string ids', () => {
    const filters = createCheckRegisterFilters('2026-12-10')
    expect(filters).toEqual({ from: '2026-01-01', to: '2026-12-10', sourceAccountId: '', paymentMethod: '' })
    expect(buildCheckRegisterParams(filters)).toEqual({ from: '2026-01-01', to: '2026-12-10' })
    expect(buildCheckRegisterParams({ ...filters, sourceAccountId: '3', paymentMethod: 'check' })).toEqual({
      from: '2026-01-01',
      to: '2026-12-10',
      source_account_id: 3,
      payment_method: 'check',
    })
    expect(buildCheckRegisterParams({ ...filters, from: '2026-12-11' })).toBeNull()
  })
})

describe('buildCheckRegisterRows', () => {
  it('shows the check number, or a dash, and strikes through voided rows', () => {
    const [releasedRow, voidedRow] = buildCheckRegisterRows(REGISTER)
    expect(releasedRow).toMatchObject({ voucherId: 7, referenceText: '0042', grossText: '₱2,000.00', statusChip: { label: 'Released' }, textClass: '' })
    expect(voidedRow).toMatchObject({ referenceText: '—', textClass: 'line-through text-ink-muted', statusChip: { label: 'Voided' } })
    expect(buildCheckRegisterRows(null)).toEqual([])
  })

  it('links the DV number to the voucher detail', () => {
    expect(buildVoucherDetailLink({ voucherId: 7 })).toEqual({ name: 'DisbursementVoucherDetail', params: { voucherId: '7' } })
  })
})

describe('buildCheckRegisterTotalRows', () => {
  it('lists the server per-source totals followed by the grand total, and nothing when empty', () => {
    const totalRows = buildCheckRegisterTotalRows(REGISTER)
    expect(totalRows.map((totalRow) => [totalRow.sourceText, totalRow.countText, totalRow.netText])).toEqual([
      ['1020 Cash in Bank', '1', '₱1,960.00'],
      ['Total', '1', '₱1,960.00'],
    ])
    expect(buildCheckRegisterTotalRows({ rows: [], totals_by_source_account: [] })).toEqual([])
  })
})

describe('buildCheckRegisterPrintItems', () => {
  it('prints the range, the source account and the method, falling back to All', () => {
    const filters = { from: '2026-01-01', to: '2026-12-10', sourceAccountId: '2', paymentMethod: '' }
    expect(buildCheckRegisterPrintItems(filters, [BANK]).map((item) => [item.label, item.text])).toEqual([
      ['From', 'Jan 1, 2026'],
      ['To', 'Dec 10, 2026'],
      ['Source account', '1020 Cash in Bank'],
      ['Method', 'All'],
    ])
  })
})

describe('buildCheckRegisterCsv', () => {
  it('writes the rows, one empty line, then the totals table, with formula-safe cells', () => {
    const csvLines = buildCheckRegisterCsv(REGISTER).split('\r\n')
    expect(csvLines[0]).toBe('Released,DV no.,Payee,Check no. / bank ref.,Particulars,Gross,Withholding,Net,Status')
    expect(csvLines[1]).toBe('2026-12-03,DV-000001,Meralco,0042,Power bill,2000.00,40.00,1960.00,Released')
    expect(csvLines[2]).toContain("'=HYPERLINK(1)")
    expect(csvLines[3]).toBe('')
    expect(csvLines[4]).toBe('Source account,Vouchers,Gross,Withholding,Net')
    expect(csvLines[5]).toBe('1020 Cash in Bank,1,2000.00,40.00,1960.00')
    expect(csvLines[6]).toBe('Total,1,2000.00,40.00,1960.00')
  })
})
